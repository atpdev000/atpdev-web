/**
 * Cliente REST + Standard Webhooks para Polar.sh (Checkout API + Webhooks sin dependencias externas).
 * Permite cobrar con tarjeta internacional desde Perú (USD) con activación automática al instante.
 */
import crypto from 'node:crypto';

export interface PolarProductSummary {
  id: string;
  name: string;
  isArchived?: boolean;
  isRecurring?: boolean;
  recurringInterval?: string | null;
  prices?: Array<{
    id: string;
    priceAmount?: number;
    amountType?: string;
    priceCurrency?: string;
  }>;
}

export interface PolarCheckoutObject {
  id: string;
  url: string;
  status: string;
  customer_email?: string | null;
  external_customer_id?: string | null;
  product_id?: string | null;
  amount?: number | null;
  currency?: string | null;
  metadata?: Record<string, unknown>;
}

const PRODUCT_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedProducts: { expiresAt: number; items: PolarProductSummary[] } | null = null;

export function getPolarApiBase(): string {
  const server = (process.env.POLAR_SERVER || '').trim().toLowerCase();
  if (server === 'sandbox' || process.env.POLAR_SANDBOX === 'true') {
    return 'https://sandbox-api.polar.sh/v1';
  }
  return 'https://api.polar.sh/v1';
}

export function getPolarAccessToken(): string {
  const token = (process.env.POLAR_ACCESS_TOKEN || '').trim();
  if (!token || /pendiente|example|todo|xxx/i.test(token)) return '';
  return token;
}

export function isPolarApiConfigured(): boolean {
  return getPolarAccessToken().length >= 16;
}

function getExplicitPolarProductId(planId: string, billingCycle: string): string {
  const p = planId.toUpperCase();
  const c = billingCycle.toUpperCase();
  const candidates = [
    process.env[`POLAR_PRODUCT_${p}_${c}`],
    process.env[`POLAR_PRODUCT_SORTEOS_${p}_${c}`],
  ];
  for (const val of candidates) {
    const clean = (val || '').trim();
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean)) {
      return clean;
    }
  }
  return '';
}

export async function listPolarProducts(): Promise<PolarProductSummary[]> {
  const token = getPolarAccessToken();
  if (!token) return [];
  if (cachedProducts && cachedProducts.expiresAt > Date.now()) {
    return cachedProducts.items;
  }

  try {
    const base = getPolarApiBase();
    const res = await fetch(`${base}/products/?is_archived=false&limit=50`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => ({}))) as { items?: any[] };
    const items: PolarProductSummary[] = Array.isArray(data.items)
      ? data.items.map((item) => ({
          id: String(item.id || ''),
          name: String(item.name || ''),
          isArchived: Boolean(item.is_archived),
          isRecurring: Boolean(item.is_recurring),
          recurringInterval: item.recurring_interval ?? null,
          prices: Array.isArray(item.prices)
            ? item.prices.map((pr: any) => ({
                id: String(pr.id || ''),
                priceAmount: typeof pr.price_amount === 'number' ? pr.price_amount : undefined,
                amountType: pr.amount_type,
                priceCurrency: pr.price_currency,
              }))
            : [],
        }))
      : [];

    cachedProducts = { expiresAt: Date.now() + PRODUCT_CACHE_TTL_MS, items };
    return items;
  } catch {
    return [];
  }
}

/**
 * Busca el Product ID de Polar primero por env explícita (POLAR_PRODUCT_<PLAN>_<CYCLE>)
 * y como respaldo inteligente por nombre/ciclo dentro de los productos activos de Polar.
 */
export async function resolvePolarProductId(
  planId: 'pro' | 'business',
  billingCycle: 'monthly' | 'annual'
): Promise<string | null> {
  const explicit = getExplicitPolarProductId(planId, billingCycle);
  if (explicit) return explicit;

  const products = await listPolarProducts();
  if (products.length === 0) return null;

  const wantedInterval = billingCycle === 'annual' ? 'year' : 'month';
  const scored = products
    .filter((p) => !p.isArchived && p.id)
    .map((p) => {
      const lower = p.name.toLowerCase();
      let score = 0;

      // Debe pertenecer a Sorteos (excluir explícitamente Colorear / Descargador)
      if (/colorear|descargador|kdp|editorial/.test(lower)) score -= 100;
      if (/sorteo/.test(lower)) score += 30;

      if (planId === 'business') {
        if (/business|agencia|equipo/.test(lower)) score += 25;
        if (/\bpro\b|creador/.test(lower) && !/business/.test(lower)) score -= 15;
      } else {
        if (/\bpro\b|creador/.test(lower)) score += 25;
        if (/business/.test(lower)) score -= 20;
      }

      if (billingCycle === 'annual') {
        if (/anual|annual|year/.test(lower) || p.recurringInterval === 'year') score += 15;
        if (/mensual|monthly/.test(lower) || p.recurringInterval === 'month') score -= 10;
      } else {
        if (/mensual|monthly/.test(lower) || p.recurringInterval === wantedInterval) score += 15;
        if (/anual|annual|year/.test(lower) || p.recurringInterval === 'year') score -= 10;
      }

      return { id: p.id, name: p.name, score };
    })
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0 && scored[0].score >= 40) {
    return scored[0].id;
  }
  return null;
}

export async function createPolarCheckoutSession(params: {
  productId: string;
  userId: string;
  userEmail: string;
  userName?: string;
  planId: 'pro' | 'business';
  billingCycle: 'monthly' | 'annual';
  appUrl: string;
}): Promise<{ checkout?: PolarCheckoutObject; error?: string }> {
  const token = getPolarAccessToken();
  if (!token) return { error: 'POLAR_ACCESS_TOKEN no configurado.' };

  const base = getPolarApiBase();
  const baseUrl = params.appUrl.replace(/\/$/, '');
  const successUrl = `${baseUrl}/dashboard?payment=success&provider=polar&plan=${encodeURIComponent(
    params.planId
  )}&checkout_id={CHECKOUT_ID}`;
  const returnUrl = `${baseUrl}/planes?payment=cancelled`;

  try {
    const res = await fetch(`${base}/checkouts/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        products: [params.productId],
        success_url: successUrl,
        return_url: returnUrl,
        customer_email: params.userEmail,
        customer_name: params.userName || undefined,
        external_customer_id: params.userId,
        metadata: {
          app: 'sorteos',
          userId: params.userId,
          planId: params.planId,
          billingCycle: params.billingCycle,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || !data?.url) {
      const detail =
        typeof data?.detail === 'string'
          ? data.detail
          : Array.isArray(data?.detail)
            ? data.detail.map((d: any) => d?.msg || JSON.stringify(d)).join('; ')
            : data?.error || `HTTP ${res.status}`;
      return { error: String(detail || '').trim().slice(0, 200) };
    }

    return { checkout: data as PolarCheckoutObject };
  } catch (err: any) {
    return { error: err?.message || 'Error conectando con Polar API.' };
  }
}

export async function getPolarCheckoutSession(
  checkoutId: string
): Promise<PolarCheckoutObject | null> {
  const token = getPolarAccessToken();
  if (!token || !checkoutId) return null;

  try {
    const base = getPolarApiBase();
    const res = await fetch(`${base}/checkouts/${encodeURIComponent(checkoutId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as PolarCheckoutObject | null;
  } catch {
    return null;
  }
}

/**
 * Verifica la firma Standard Webhooks enviada por Polar (`webhook-id`, `webhook-timestamp`, `webhook-signature`).
 * Soporta secretos en formato Standard Webhooks (`whsec_...` / `polar_whs_...` base64) y UTF-8 directo.
 */
export function verifyPolarWebhookSignature(
  rawBody: string,
  headers: {
    webhookId: string;
    webhookTimestamp: string;
    webhookSignature: string;
  },
  secret: string,
  toleranceSeconds = 300
): boolean {
  const { webhookId, webhookTimestamp, webhookSignature } = headers;
  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) {
    return false;
  }

  const eventTime = Number.parseInt(webhookTimestamp, 10);
  if (!Number.isFinite(eventTime)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - eventTime) > toleranceSeconds) {
    return false;
  }

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const cleanSecret = secret.trim();

  // Posibles representaciones de clave en Polar / Standard Webhooks
  const keyCandidates: Buffer[] = [Buffer.from(cleanSecret, 'utf8')];
  if (cleanSecret.startsWith('whsec_')) {
    keyCandidates.unshift(Buffer.from(cleanSecret.slice(6), 'base64'));
  } else if (cleanSecret.startsWith('polar_whs_')) {
    keyCandidates.unshift(Buffer.from(cleanSecret.slice(10), 'base64'));
    keyCandidates.push(Buffer.from(cleanSecret.slice(10), 'utf8'));
  }

  const parts = webhookSignature.trim().split(/\s+/);

  for (const keyBytes of keyCandidates) {
    if (keyBytes.length === 0) continue;
    const expectedB64 = crypto
      .createHmac('sha256', keyBytes)
      .update(signedContent, 'utf8')
      .digest('base64');
    const expectedBuf = Buffer.from(expectedB64, 'base64');

    for (const part of parts) {
      const commaIdx = part.indexOf(',');
      if (commaIdx === -1) continue;
      const version = part.slice(0, commaIdx);
      const sigVal = part.slice(commaIdx + 1);
      if (version !== 'v1' || !sigVal) continue;

      const sigBuf = Buffer.from(sigVal, 'base64');
      if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return true;
      }
    }
  }

  return false;
}

export function inferPlanFromPolarPayload(
  obj: Record<string, any> | undefined | null
): { planId: 'pro' | 'business' | 'enterprise'; billingCycle: 'monthly' | 'annual' } {
  const meta = (obj?.metadata || {}) as Record<string, unknown>;
  const rawPlan = String(meta.planId || '').toLowerCase();
  const productName = String(obj?.product?.name || obj?.subscription?.product?.name || '').toLowerCase();

  let planId: 'pro' | 'business' | 'enterprise' = 'pro';
  if (rawPlan === 'business' || rawPlan === 'enterprise' || rawPlan === 'pro') {
    planId = rawPlan;
  } else if (/enterprise/.test(productName)) {
    planId = 'enterprise';
  } else if (/business|agencia|equipo/.test(productName)) {
    planId = 'business';
  }

  const rawCycle = String(meta.billingCycle || '').toLowerCase();
  const interval = String(
    obj?.product?.recurring_interval || obj?.subscription?.recurring_interval || ''
  ).toLowerCase();
  const billingCycle: 'monthly' | 'annual' =
    rawCycle === 'annual' || interval === 'year' || /anual|annual|year/.test(productName)
      ? 'annual'
      : 'monthly';

  return { planId, billingCycle };
}
