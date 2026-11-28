import { NextRequest } from 'next/server';
import { PRICING_PLANS } from '@/lib/types';
import { db } from '@/lib/server/store';
import { audit, fail, getAuth, logEvent, ok } from '@/lib/server/http';
import { cleanStr } from '@/lib/server/validators';
import {
  createPolarCheckoutSession,
  isPolarApiConfigured,
  resolvePolarProductId,
} from '@/lib/server/polar';

/**
 * POST /api/v1/billing/checkout-session { planId, billingCycle }
 * Crea una Checkout Session real en Polar.sh (prioritario) o Stripe API si está configurado.
 * Nunca devuelve un éxito simulado que active planes de pago gratis.
 */
export async function POST(req: NextRequest) {
  const auth = getAuth(req);
  const user = auth ? db.users.get(auth.userId) : undefined;
  if (!user) {
    return fail('Inicia sesión con tu cuenta antes de continuar al pago.', 401);
  }

  const body = await req.json().catch(() => ({} as Record<string, unknown>));
  const planId = cleanStr(body.planId, 20).toLowerCase();
  const billingCycleRaw = cleanStr(body.billingCycle, 20).toLowerCase();
  const billingCycle: 'monthly' | 'annual' = billingCycleRaw === 'annual' ? 'annual' : 'monthly';
  const plan = PRICING_PLANS.find((p) => p.id === planId);
  if (!plan) return fail('Plan no encontrado.', 404);

  if (plan.id === 'free') {
    user.plan = 'free';
    db.users.set(user);
    audit(user.id, 'billing.downgrade', 'subscription', user.id, { plan: 'free' });
    return ok({ message: 'Plan Free activado.', url: '/dashboard' });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://sorteos.atpdev.dev';
  const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;

  // 1. Motor API Polar.sh (ideal para Perú + tarjetas internacionales con activación automática por Webhook)
  if (isPolarApiConfigured() && (plan.id === 'pro' || plan.id === 'business')) {
    const productId = await resolvePolarProductId(plan.id, billingCycle);
    if (!productId) {
      return fail(
        `No encontramos el producto "${plan.name} (${billingCycle})" activo en Polar. Verifica el nombre o POLAR_PRODUCT_${plan.id.toUpperCase()}_${billingCycle.toUpperCase()}.`,
        400
      );
    }

    const { checkout, error } = await createPolarCheckoutSession({
      productId,
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      planId: plan.id,
      billingCycle,
      appUrl,
    });

    if (!checkout?.url) {
      logEvent('billing.polar_checkout_failed', { userId: user.id, plan: plan.id, error });
      return fail(error || 'Polar rechazó la creación del checkout.', 502);
    }

    audit(user.id, 'billing.checkout', 'subscription', user.id, {
      plan: plan.id,
      billingCycle,
      provider: 'polar',
      checkoutId: checkout.id,
    });
    logEvent('billing.checkout', { userId: user.id, plan: plan.id, provider: 'polar', amount: price });

    return ok({
      sessionId: checkout.id,
      url: checkout.url,
      plan: plan.name,
      planId: plan.id,
      amount: price,
      currency: 'USD',
      billingCycle,
      provider: 'polar',
      mode: 'live',
    });
  }

  // 2. Respaldo Stripe API directo (si existiera STRIPE_SECRET_KEY + price_id)
  const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  const hasRealStripeKey =
    (stripeKey.startsWith('sk_live_') || stripeKey.startsWith('sk_test_')) &&
    stripeKey.length > 24 &&
    !/placeholder|dummy|xxx/i.test(stripeKey);
  const priceId = (process.env[`STRIPE_PRICE_${plan.id.toUpperCase()}_${billingCycle.toUpperCase()}`] || '').trim();

  if (!hasRealStripeKey || !priceId.startsWith('price_')) {
    return fail(
      'Checkout directo por API aún pendiente de activar; usa Yape/Plin QR, MercadoPago o enlace directo.',
      400
    );
  }

  try {
    const params = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      customer_email: user.email,
      success_url: `${appUrl}/dashboard?payment=success&provider=stripe&session_id={CHECKOUT_SESSION_ID}&plan=${plan.id}`,
      cancel_url: `${appUrl}/planes?payment=cancelled`,
      'metadata[userId]': user.id,
      'metadata[planId]': plan.id,
      client_reference_id: user.id,
    });
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(15000),
    });
    const session = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
    if (!res.ok || !session.url) {
      logEvent('billing.checkout_failed', { userId: user.id, plan: plan.id, status: res.status });
      return fail(`Stripe rechazó la sesión: ${session.error?.message || res.status}.`, 502);
    }
    audit(user.id, 'billing.checkout', 'subscription', user.id, { plan: plan.id, session: session.id, provider: 'stripe' });
    logEvent('billing.checkout', { userId: user.id, plan: plan.id, amount: price, mode: 'live' });
    return ok({
      sessionId: session.id,
      url: session.url,
      plan: plan.name,
      planId: plan.id,
      amount: price,
      currency: 'USD',
      billingCycle,
      provider: 'stripe',
      mode: 'live',
    });
  } catch (e) {
    logEvent('billing.checkout_error', { userId: user.id, plan: plan.id, error: String(e) });
    return fail('Error contactando a Stripe.', 502);
  }
}
