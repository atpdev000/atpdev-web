import { NextRequest, NextResponse } from 'next/server';
import { getDynamicPlanById } from '@/lib/server/ecosystemPayments';
import { verifyStripeWebhookSignature } from '@/lib/server/crypto';
import {
  inferColorearPlanFromPolarPayload,
  verifyPolarWebhookSignature,
} from '@/lib/server/polar';
import { markOrderPaidByMatcher } from '@/lib/server/store';

export async function POST(req: NextRequest) {
  const rawBody = await req.text().catch(() => '');
  const stripeSig = req.headers.get('stripe-signature') || '';
  const polarSig = req.headers.get('webhook-signature') || '';
  const polarSecret = process.env.POLAR_WEBHOOK_SECRET?.trim() || '';
  const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || '';

  // 1) Ruta Polar Standard Webhooks
  if (polarSig || (!stripeSig && polarSecret)) {
    if (!polarSecret) {
      return NextResponse.json(
        { error: 'POLAR_WEBHOOK_SECRET no configurado en el servidor.' },
        { status: 503 }
      );
    }

    const valid = verifyPolarWebhookSignature(
      rawBody,
      {
        webhookId: req.headers.get('webhook-id'),
        webhookTimestamp: req.headers.get('webhook-timestamp'),
        webhookSignature: polarSig,
      },
      polarSecret
    );

    if (!valid) {
      return NextResponse.json({ error: 'Firma Polar inválida o expirada.' }, { status: 401 });
    }

    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
    }

    const type = String(event?.type || '');
    const data = event?.data || {};
    const inferred = inferColorearPlanFromPolarPayload(data);

    if (!inferred.isColorear) {
      return NextResponse.json({ received: true, ignored: 'other_app', type });
    }

    const isPaidEvent =
      type === 'order.paid' ||
      type === 'subscription.active' ||
      (type === 'checkout.updated' &&
        (data?.status === 'succeeded' || data?.status === 'confirmed'));

    if (isPaidEvent) {
      const meta = data?.metadata || {};
      const checkoutId = String(data?.checkout_id || data?.id || '');
      const userId = String(
        meta.userId || data?.external_customer_id || data?.customer?.external_id || ''
      );
      const userEmail = String(
        data?.customer_email || data?.customer?.email || ''
      ).trim().toLowerCase();
      const plan = getDynamicPlanById(inferred.planId);

      if (checkoutId && (userId || userEmail) && plan && plan.id !== 'free') {
        const result = markOrderPaidByMatcher(
          { stripeSessionId: checkoutId },
          {
            userId: userId || undefined,
            userEmail: userEmail || undefined,
            planId: plan.id,
            credits: plan.credits,
            amountUsd:
              inferred.billingCycle === 'annual' ? plan.priceUsdAnnual : plan.priceUsdMonthly,
            amountPen:
              inferred.billingCycle === 'annual' ? plan.pricePenAnnual : plan.pricePenMonthly,
            billingCycle: inferred.billingCycle,
            stripeSessionId: checkoutId,
            method: 'polar',
          }
        );

        if (result) {
          return NextResponse.json({
            received: true,
            provider: 'polar',
            alreadyPaid: result.alreadyPaid,
            orderCode: result.order.orderCode,
            credits: result.user.credits,
          });
        }
      }
    }

    return NextResponse.json({ received: true, provider: 'polar', ignored: type || 'unknown' });
  }

  // 2) Ruta Stripe Webhooks (legacy/opcional)
  if (!stripeSecret) {
    return NextResponse.json(
      { error: 'Webhook secret no configurado en el servidor.' },
      { status: 503 }
    );
  }

  if (!verifyStripeWebhookSignature(rawBody, stripeSig, stripeSecret)) {
    return NextResponse.json({ error: 'Firma Stripe inválida o expirada.' }, { status: 400 });
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  if (event?.type === 'checkout.session.completed') {
    const obj = event?.data?.object || {};
    const sessionId = String(obj.id || '');
    const meta = obj.metadata || {};
    const userId = String(meta.userId || obj.client_reference_id || '');
    const planId = String(meta.planId || 'creador').toLowerCase();
    const billingCycle = (meta.billingCycle || 'one_time') as 'one_time' | 'monthly' | 'annual';
    const plan = getDynamicPlanById(planId);

    if (sessionId && userId && plan && plan.id !== 'free') {
      const result = markOrderPaidByMatcher(
        { stripeSessionId: sessionId },
        {
          userId,
          planId: plan.id,
          credits: plan.credits,
          amountUsd: billingCycle === 'annual' ? plan.priceUsdAnnual : plan.priceUsdMonthly,
          amountPen: billingCycle === 'annual' ? plan.pricePenAnnual : plan.pricePenMonthly,
          billingCycle,
          stripeSessionId: sessionId,
          method: 'stripe',
        }
      );

      if (result) {
        return NextResponse.json({
          received: true,
          alreadyPaid: result.alreadyPaid,
          orderCode: result.order.orderCode,
          credits: result.user.credits,
        });
      }
    }
  }

  return NextResponse.json({ received: true, ignored: event?.type || 'unknown' });
}

