import { NextRequest } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { syncRealSorteosUser } from '@atpdev/database';
import { db, uid, UserRecord } from '@/lib/server/store';
import { audit, fail, logEvent, ok } from '@/lib/server/http';
import { cleanStr } from '@/lib/server/validators';
import { inferPlanFromPolarPayload, verifyPolarWebhookSignature } from '@/lib/server/polar';
import { sendEmail } from '@/lib/server/email';

function findUserForPolarEvent(obj: Record<string, any>): UserRecord | undefined {
  const meta = (obj?.metadata || {}) as Record<string, unknown>;
  const userId = String(
    meta.userId || obj?.customer?.external_id || obj?.external_customer_id || ''
  ).trim();
  if (userId) {
    const byId = db.users.get(userId);
    if (byId) return byId;
  }
  const email = String(obj?.customer?.email || obj?.customer_email || '')
    .trim()
    .toLowerCase();
  if (email) {
    const id = db.usersByEmail.get(email);
    if (id) return db.users.get(id);
  }
  return undefined;
}

async function notifyTelegramPolarOrder(params: {
  userEmail: string;
  planId: string;
  billingCycle: string;
  amountUsd: number;
  polarOrderId: string;
}) {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  if (!tgToken || !tgChat) return;

  const text = [
    `💳 Pago automático Polar confirmado en Sorteos Pro`,
    `Usuario: ${params.userEmail}`,
    `Plan activado: ${params.planId.toUpperCase()} (${params.billingCycle})`,
    `Monto: $${params.amountUsd.toFixed(2)} USD`,
    `Polar Order: ${params.polarOrderId}`,
  ].join('\n');

  await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: tgChat, text }),
  }).catch(() => {});
}

/**
 * POST /api/v1/billing/webhook
 * Soporta Webhooks oficiales firmados de Polar.sh (Standard Webhooks) y Stripe (HMAC).
 */
export async function POST(req: NextRequest) {
  const raw = await req.text().catch(() => '');

  // 1. Webhooks oficiales de Polar.sh (Standard Webhooks: webhook-id, webhook-timestamp, webhook-signature)
  const polarSigHeader = req.headers.get('webhook-signature') || '';
  const polarSecret = (process.env.POLAR_WEBHOOK_SECRET || '').trim();
  if (polarSigHeader || req.headers.has('webhook-id')) {
    if (!polarSecret) {
      return fail('POLAR_WEBHOOK_SECRET no configurado en el servidor.', 503);
    }

    const valid = verifyPolarWebhookSignature(
      raw,
      {
        webhookId: req.headers.get('webhook-id') || '',
        webhookTimestamp: req.headers.get('webhook-timestamp') || '',
        webhookSignature: polarSigHeader,
      },
      polarSecret
    );
    if (!valid) {
      return fail('Firma de webhook Polar inválida o expirada.', 400);
    }

    let event: { type?: string; data?: Record<string, any> } = {};
    try {
      event = JSON.parse(raw);
    } catch {
      return fail('Cuerpo JSON de Polar inválido.', 400);
    }

    const eventType = String(event.type || '');
    const obj = (event.data || {}) as Record<string, any>;
    const meta = (obj.metadata || {}) as Record<string, unknown>;

    // Si la organización de Polar comparte webhooks o productos con Colorear/Descargador, ignorar con 200 OK si pertenece a otra app
    const targetApp = String(meta.app || '').toLowerCase();
    const productName = String(obj?.product?.name || '').toLowerCase();
    if ((targetApp && targetApp !== 'sorteos') || (!targetApp && /colorear|descargador/.test(productName))) {
      logEvent('billing.polar_ignored_other_app', { eventType, targetApp, productName });
      return ok({ received: true, ignored: true, reason: 'other_app' });
    }

    if (eventType === 'order.paid' || eventType === 'subscription.active' || eventType === 'checkout.updated') {
      if (eventType === 'checkout.updated' && obj.status !== 'succeeded' && obj.status !== 'confirmed') {
        return ok({ received: true, ignored: `checkout_status_${obj.status || 'open'}` });
      }

      const user = findUserForPolarEvent(obj);
      if (!user) {
        logEvent('billing.polar_user_not_found', { eventType, orderId: obj.id, email: obj?.customer?.email });
        return ok({ received: true, warning: 'user_not_found' });
      }

      const referenceCode = `POL-${String(obj.id || '').slice(0, 12).toUpperCase()}`;
      const existingPaid = db.orders
        .list()
        .find((o) => o.operationCode === String(obj.id) && o.status === 'paid');

      const { planId, billingCycle } = inferPlanFromPolarPayload(obj);
      user.plan = planId;
      user.updatedAt = new Date().toISOString();
      db.users.set(user);

      try {
        await syncRealSorteosUser({
          id: user.id,
          name: user.name,
          email: user.email,
          plan: planId as any,
          status: user.status as any,
        });
      } catch {}

      if (!existingPaid && eventType === 'order.paid') {
        const rawAmountCents = Number(obj.net_amount ?? obj.total_amount ?? obj.amount ?? 0);
        const amountUsd = Number.isFinite(rawAmountCents) && rawAmountCents > 0 ? rawAmountCents / 100 : 0;

        db.orders.set({
          id: uid('ord'),
          orderCode: referenceCode,
          userId: user.id,
          userEmail: user.email,
          planId: planId === 'business' ? 'business' : 'pro',
          billingCycle,
          amountUsd,
          amountPen: 0,
          method: 'polar',
          status: 'paid',
          operationCode: String(obj.id || referenceCode),
          createdAt: new Date().toISOString(),
          paidAt: new Date().toISOString(),
        });

        await notifyTelegramPolarOrder({
          userEmail: user.email,
          planId,
          billingCycle,
          amountUsd,
          polarOrderId: String(obj.id || referenceCode),
        });

        await sendEmail(
          user.email,
          `✅ Plan ${planId.toUpperCase()} activado en Sorteos Pro`,
          `¡Hola ${user.name}!\n\nTu pago con tarjeta fue confirmado automáticamente por Polar.\n\nPlan activo: ${planId.toUpperCase()} (${billingCycle})\nReferencia: ${obj.id}\n\nYa puedes usar todos tus sorteos sin límites en https://sorteos.atpdev.dev/dashboard`,
          'plan-blocked'
        ).catch(() => {});
      }

      audit(user.id, 'billing.polar_webhook', 'subscription', user.id, {
        plan: planId,
        billingCycle,
        event: eventType,
        polarId: obj.id,
      });
      logEvent('billing.webhook', { userId: user.id, plan: planId, provider: 'polar', eventType });
      return ok({ received: true, provider: 'polar', applied: { userId: user.id, plan: planId } });
    }

    if (eventType === 'subscription.revoked') {
      const user = findUserForPolarEvent(obj);
      if (user) {
        user.plan = 'free';
        user.updatedAt = new Date().toISOString();
        db.users.set(user);
        try {
          await syncRealSorteosUser({
            id: user.id,
            name: user.name,
            email: user.email,
            plan: 'free',
            status: user.status as any,
          });
        } catch {}
        audit(user.id, 'billing.polar_revoked', 'subscription', user.id, { polarId: obj.id });
      }
      return ok({ received: true, provider: 'polar', revoked: true });
    }

    logEvent('billing.polar_ignored', { eventType });
    return ok({ received: true, provider: 'polar', ignored: eventType });
  }

  // 2. Webhooks de Stripe (HMAC stripe-signature)
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  let body: Record<string, unknown> = {};
  if (webhookSecret) {
    const sig = req.headers.get('stripe-signature') || '';
    const m = sig.match(/t=(\d+),.*v1=([a-f0-9]+)/);
    if (!m) return fail('Firma Stripe inválida.', 400);
    const [, ts, v1] = m;
    if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return fail('Firma Stripe expirada.', 400);
    const expected = createHmac('sha256', webhookSecret).update(`${ts}.${raw}`).digest('hex');
    const a = Buffer.from(v1);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return fail('Firma Stripe inválida.', 400);
    try {
      body = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return fail('Cuerpo JSON inválido.', 400);
    }
    const type = String((body as { type?: unknown }).type || '');
    if (type === 'checkout.session.completed') {
      const obj = ((body as { data?: { object?: Record<string, unknown> } }).data?.object || {}) as Record<string, unknown>;
      const meta = (obj.metadata || {}) as Record<string, unknown>;
      const userId = String(meta.userId || obj.client_reference_id || '');
      const planId = String(meta.planId || '').toLowerCase();
      const user = db.users.get(userId);
      if (!user) return fail('Usuario del evento no existe.', 404);
      if (!['free', 'pro', 'business', 'enterprise'].includes(planId)) return fail('Plan inválido.', 400);
      user.plan = planId as 'free' | 'pro' | 'business' | 'enterprise';
      user.updatedAt = new Date().toISOString();
      db.users.set(user);
      audit(userId, 'billing.subscription', 'subscription', userId, { plan: planId, event: type, live: true });
      logEvent('billing.webhook', { userId, plan: planId, type, mode: 'live' });
      return ok({ received: true, applied: { userId, plan: planId } });
    }
    logEvent('billing.webhook_ignored', { type });
    return ok({ received: true, ignored: type });
  }

  // En producción, jamás permitir webhooks sin firma criptográfica
  if (process.env.NODE_ENV === 'production') {
    return fail('Firma de webhook requerida en producción.', 401);
  }

  try {
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return fail('Cuerpo JSON inválido.', 400);
  }
  const type = cleanStr(body.type, 60);
  const data = (body.data || {}) as Record<string, unknown>;

  if (type === 'checkout.session.completed') {
    const userId = cleanStr(data.userId, 60);
    const planId = cleanStr(data.planId, 20).toLowerCase();
    const user = db.users.get(userId);
    if (!user) return fail('Usuario del evento no existe.', 404);
    if (!['free', 'pro', 'business', 'enterprise'].includes(planId)) return fail('Plan inválido.', 400);
    user.plan = planId as 'free' | 'pro' | 'business' | 'enterprise';
    user.updatedAt = new Date().toISOString();
    db.users.set(user);
    audit(userId, 'billing.subscription', 'subscription', userId, { plan: planId, event: type });
    logEvent('billing.webhook', { userId, plan: planId, type });
    return ok({ received: true, applied: { userId, plan: planId } });
  }
  logEvent('billing.webhook_ignored', { type });
  return ok({ received: true, ignored: type });
}
