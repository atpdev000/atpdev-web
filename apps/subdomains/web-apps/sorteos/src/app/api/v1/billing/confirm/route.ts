import { NextRequest } from 'next/server';
import { syncRealSorteosUser } from '@atpdev/database';
import { db } from '@/lib/server/store';
import { audit, fail, getAuth, logEvent, ok } from '@/lib/server/http';
import { cleanStr } from '@/lib/server/validators';
import {
  getPolarCheckoutSession,
  inferPlanFromPolarPayload,
  isPolarApiConfigured,
} from '@/lib/server/polar';

/**
 * POST /api/v1/billing/confirm { planId, sessionId, checkoutId }
 * Seguridad estricta:
 * - Solo permite bajar a 'free' sin comprobación externa.
 * - Para 'pro' / 'business' / 'enterprise' exige verificación real contra Polar API o Stripe API.
 */
export async function POST(req: NextRequest) {
  const auth = getAuth(req);
  const user = auth ? db.users.get(auth.userId) : undefined;
  if (!user) return fail('Inicia sesión para confirmar tu plan.', 401);

  const body = await req.json().catch(() => ({} as Record<string, unknown>));
  const planId = cleanStr(body.planId || body.plan, 20).toLowerCase();
  const sessionId = cleanStr(body.sessionId || body.checkoutId, 120);

  if (!['free', 'pro', 'business', 'enterprise'].includes(planId)) {
    return fail('Plan inválido.', 400);
  }

  if (planId === 'free') {
    user.plan = 'free';
    user.updatedAt = new Date().toISOString();
    db.users.set(user);
    return ok({ message: 'Plan Free activo.', plan: 'free' });
  }

  // 1. Verificación real con Polar.sh Checkout API
  if (sessionId && !sessionId.startsWith('cs_') && isPolarApiConfigured()) {
    const checkout = await getPolarCheckoutSession(sessionId);
    if (!checkout) {
      return fail('No se pudo verificar este checkout en Polar.', 402);
    }

    const meta = (checkout.metadata || {}) as Record<string, unknown>;
    const metaUserId = String(meta.userId || checkout.external_customer_id || '');
    const emailMatch =
      Boolean(checkout.customer_email) &&
      checkout.customer_email!.trim().toLowerCase() === user.email.trim().toLowerCase();
    const ownerMatch = metaUserId === user.id || emailMatch;
    const isPaid = checkout.status === 'succeeded' || checkout.status === 'confirmed';

    if (!ownerMatch || !isPaid) {
      return fail('El pago en Polar aún no figura confirmado o no pertenece a tu cuenta.', 402);
    }

    const inferred = inferPlanFromPolarPayload(checkout as any);
    const verifiedPlan = inferred.planId;
    user.plan = verifiedPlan;
    user.updatedAt = new Date().toISOString();
    db.users.set(user);

    try {
      await syncRealSorteosUser({
        id: user.id,
        name: user.name,
        email: user.email,
        plan: verifiedPlan as any,
        status: user.status as any,
      });
    } catch {}

    audit(user.id, 'billing.confirm_polar', 'subscription', user.id, {
      plan: verifiedPlan,
      checkoutId: checkout.id,
    });
    logEvent('billing.confirm', { userId: user.id, plan: verifiedPlan, provider: 'polar' });

    return ok({
      message: `¡Pago verificado en Polar! Plan ${verifiedPlan.toUpperCase()} activo.`,
      plan: verifiedPlan,
      provider: 'polar',
    });
  }

  // 2. Verificación real con Stripe Checkout Sessions API
  const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  const hasRealStripeKey =
    (stripeKey.startsWith('sk_live_') || stripeKey.startsWith('sk_test_')) &&
    stripeKey.length > 24 &&
    !/placeholder|dummy|xxx/i.test(stripeKey);

  if (!hasRealStripeKey || !sessionId.startsWith('cs_')) {
    return fail(
      'No se puede activar un plan pago sin verificación real de pago. Usa Yape/Plin QR, tarjeta o tu clave privada de licencia.',
      402
    );
  }

  try {
    const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
      signal: AbortSignal.timeout(15000),
    });
    const session = (await res.json().catch(() => ({}))) as {
      payment_status?: string;
      status?: string;
      client_reference_id?: string;
      metadata?: { userId?: string; planId?: string };
    };

    const ownerMatch =
      session.client_reference_id === user.id || session.metadata?.userId === user.id;
    const isPaid = session.payment_status === 'paid' || session.status === 'complete';
    if (!res.ok || !ownerMatch || !isPaid) {
      return fail('La sesión de Stripe aún no está pagada o no corresponde a tu cuenta.', 402);
    }

    const verifiedPlan = (session.metadata?.planId || planId) as 'pro' | 'business' | 'enterprise';
    user.plan = verifiedPlan;
    user.updatedAt = new Date().toISOString();
    db.users.set(user);
    try {
      await syncRealSorteosUser({
        id: user.id,
        name: user.name,
        email: user.email,
        plan: verifiedPlan as any,
        status: user.status as any,
      });
    } catch {}

    audit(user.id, 'billing.confirm_stripe', 'subscription', user.id, { plan: verifiedPlan, session: sessionId });
    logEvent('billing.confirm', { userId: user.id, plan: verifiedPlan, provider: 'stripe' });
    return ok({ message: `Plan ${verifiedPlan.toUpperCase()} verificado y activado.`, plan: verifiedPlan });
  } catch {
    return fail('Error verificando el pago con Stripe.', 502);
  }
}
