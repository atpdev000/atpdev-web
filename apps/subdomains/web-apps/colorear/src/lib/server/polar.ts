/**
 * Cliente REST + Standard Webhooks para Polar.sh en Colorear Pro (sin dependencias externas).
 * Permite cobrar con tarjeta internacional en USD (pago único KDP y suscripción Editorial)
 * con acreditación automática de créditos IA.
 */
import crypto from 'node:crypto';
import type { ColorearPlanId } from '../plans';

export interface PolarProductSummary {
  id: string;
  name: string;
  isArchived?: boolean;
  isRecurring?: boolean;
  recurringInterval?: string | null;
  metadata?: Record<string, unknown>;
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
    process.env[`POLAR_PRODUCT_COLOREAR_${p}_${c}`],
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
    const res = await fetch(`${base}/products/?is_archived=false&limit=100`, {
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
          recurringInterval: item.recurring_interval ? String(item.recurring_interval) : null,
          metadata: item.metadata && typeof item.metadata === 'object' ? item.metadata : {},
        }))
      : [];
    cachedProducts = { expiresAt: Date.now() + PRODUCT_CACHE_TTL_MS, items };
    return items;
  } catch {
    return [];
  }
}

export async function resolveColorearPolarProductId(
  planId: 'creador' | 'editorial',
  billingCycle: 'one_time' | 'monthly' | 'annual'
): Promise<string | null> {
  const explicit = getExplicitPolarProductId(planId, billingCycle);
  if (explicit) return explicit;

  const products = await listPolarProducts();
  const active = products.filter((p) => p.id && !p.isArchived);
  if (active.length === 0) return null;

  // Coincidencia exacta por metadata primero
  const metaMatch = active.find((p) => {
    const m = p.metadata || {};
    return (
      String(m.app || '').toLowerCase() === 'colorear' &&
      String(m.planId || '').toLowerCase() === planId &&
      String(m.billingCycle || '').toLowerCase() === billingCycle
    );
  });
  if (metaMatch) return metaMatch.id;

  const scored = active
    .map((p) => {
      const name = p.name.toLowerCase();
      let score = 0;

      if (/sorteo|descargador/.test(name)) score -= 100;
      if (/colorear/.test(name)) score += 30;

      if (planId === 'creador') {
        if (/creador|kdp/.test(name)) score += 25;
        if (!p.recurringInterval) score += 15;
      } else {
        if (/editorial/.test(name)) score += 25;
        if (billingCycle === 'annual') {
          if (/anual|annual|year/.test(name) || p.recurringInterval === 'year') score += 15;
          if (/mensual|monthly/.test(name) || p.recurringInterval === 'month') score -= 10;
        } else {
          if (/mensual|monthly/.test(name) || p.recurringInterval === 'month') score += 15;
          if (/anual|annual|year/.test(name) || p.recurringInterval === 'year') score -= 10;
        }
      }

      return { id: p.id, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0] && scored[0].score >= 40 ? scored[0].id : null;
}

export async function createPolarCheckoutSession(params: {
  productId: string;
  successUrl: string;
  returnUrl?: string;
  customerEmail?: string;
  customerName?: string;
  externalCustomerId?: string;
  metadata?: Record<string, string>;
}): Promise<{ ok: true; checkout: PolarCheckoutObject } | { ok: false; error: string; status: number }> {
  const token = getPolarAccessToken();
  if (!token) {
    return { ok: false, error: 'POLAR_ACCESS_TOKEN no configurado en el servidor.', status: 503 };
  }

  const base = getPolarApiBase();
  const payload: Record<string, unknown> = {
    products: [params.productId],
    success_url: params.successUrl,
  };
  if (params.returnUrl) payload.return_url = params.returnUrl;
  if (params.customerEmail) payload.customer_email = params.customerEmail;
  if (params.customerName) payload.customer_name = params.customerName;
  if (params.externalCustomerId) payload.external_customer_id = params.externalCustomerId;
  if (params.metadata && Object.keys(params.metadata).length > 0) {
    payload.metadata = params.metadata;
  }

  try {
    const res = await fetch(`${base}/checkouts/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });

    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || !data?.id || !data?.url) {
      const detail =
        typeof data?.detail === 'string'
          ? data.detail
          : Array.isArray(data?.detail)
            ? data.detail.map((d: any) => d?.msg || JSON.stringify(d)).join('; ')
            : data?.error_description || data?.error || `HTTP ${res.status}`;
      return { ok: false, error: `Polar rechazó la sesión: ${detail}`, status: res.status || 502 };
    }

    return {
      ok: true,
      checkout: {
        id: String(data.id),
        url: String(data.url),
        status: String(data.status || 'open'),
        customer_email: data.customer_email ?? null,
        external_customer_id: data.external_customer_id ?? null,
        product_id: data.product_id ?? params.productId,
        amount: typeof data.amount === 'number' ? data.amount : null,
        currency: data.currency ? String(data.currency) : 'usd',
        metadata: data.metadata && typeof data.metadata === 'object' ? data.metadata : {},
      },
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Error conectando con Polar API.', status: 502 };
  }
}

export async function getPolarCheckoutSession(
  checkoutId: string
): Promise<{ ok: true; checkout: PolarCheckoutObject } | { ok: false; error: string; status: number }> {
  const token = getPolarAccessToken();
  if (!token) {
    return { ok: false, error: 'POLAR_ACCESS_TOKEN no configurado.', status: 503 };
  }

  const base = getPolarApiBase();
  try {
    const res = await fetch(`${base}/checkouts/${encodeURIComponent(checkoutId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || !data?.id) {
      return {
        ok: false,
        error: data?.detail || `No se pudo verificar el checkout (${res.status}).`,
        status: res.status || 400,
      };
    }

    return {
      ok: true,
      checkout: {
        id: String(data.id),
        url: String(data.url || ''),
        status: String(data.status || ''),
        customer_email: data.customer_email ?? data.customer?.email ?? null,
        external_customer_id: data.external_customer_id ?? data.customer?.external_id ?? null,
        product_id: data.product_id ?? data.product?.id ?? null,
        amount: typeof data.amount === 'number' ? data.amount : null,
        currency: data.currency ? String(data.currency) : 'usd',
        metadata: data.metadata && typeof data.metadata === 'object' ? data.metadata : {},
      },
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Error consultando Polar.', status: 502 };
  }
}

function decodeWebhookSecretCandidates(secret: string): Buffer[] {
  const trimmed = secret.trim();
  const candidates: Buffer[] = [];
  if (trimmed.startsWith('whsec_')) {
    const raw = trimmed.slice('whsec_'.length);
    candidates.push(Buffer.from(raw, 'base64'));
    candidates.push(Buffer.from(raw, 'utf8'));
  }
  if (trimmed.startsWith('polar_whs_')) {
    const raw = trimmed.slice('polar_whs_'.length);
    candidates.push(Buffer.from(raw, 'base64'));
    candidates.push(Buffer.from(raw, 'utf8'));
  }
  candidates.push(Buffer.from(trimmed, 'utf8'));
  try {
    const b64 = Buffer.from(trimmed, 'base64');
    if (b64.length >= 16) candidates.push(b64);
  } catch {}
  return candidates;
}

export function verifyPolarWebhookSignature(
  rawBody: string,
  headers: {
    webhookId: string | null;
    webhookTimestamp: string | null;
    webhookSignature: string | null;
  },
  secret: string,
  toleranceSeconds = 300
): boolean {
  const id = (headers.webhookId || '').trim();
  const ts = (headers.webhookTimestamp || '').trim();
  const sigHeader = (headers.webhookSignature || '').trim();
  if (!id || !ts || !sigHeader || !secret.trim()) return false;

  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > toleranceSeconds) return false;

  const signedContent = `${id}.${ts}.${rawBody}`;
  const providedSigs = sigHeader
    .split(/\s+/)
    .map((part) => {
      const idx = part.indexOf(',');
      if (idx === -1) return null;
      return { version: part.slice(0, idx), signature: part.slice(idx + 1) };
    })
    .filter((entry): entry is { version: string; signature: string } => Boolean(entry && entry.version === 'v1'));

  if (providedSigs.length === 0) return false;

  const secretBuffers = decodeWebhookSecretCandidates(secret);
  for (const keyBuf of secretBuffers) {
    const expected = crypto.createHmac('sha256', keyBuf).update(signedContent, 'utf8').digest('base64');
    const expectedBuf = Buffer.from(expected, 'utf8');
    for (const item of providedSigs) {
      const providedBuf = Buffer.from(item.signature, 'utf8');
      if (
        expectedBuf.length === providedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, providedBuf)
      ) {
        return true;
      }
    }
  }
  return false;
}

export function inferColorearPlanFromPolarPayload(data: any): {
  isColorear: boolean;
  planId: Exclude<ColorearPlanId, 'free'>;
  billingCycle: 'one_time' | 'monthly' | 'annual';
} {
  const meta = data?.metadata || data?.product?.metadata || {};
  const metaApp = String(meta.app || '').toLowerCase();
  const productName = String(data?.product?.name || data?.product_name || '').toLowerCase();
  const productId = String(data?.product_id || data?.product?.id || '').trim();

  const knownIds = new Set(
    [
      process.env.POLAR_PRODUCT_CREADOR_ONE_TIME,
      process.env.POLAR_PRODUCT_EDITORIAL_MONTHLY,
      process.env.POLAR_PRODUCT_EDITORIAL_ANNUAL,
    ]
      .map((s) => (s || '').trim())
      .filter(Boolean)
  );

  let isColorear = true;
  if (metaApp && metaApp !== 'colorear') {
    isColorear = false;
  } else if (!metaApp && !knownIds.has(productId) && /sorteo|descargador/.test(productName)) {
    isColorear = false;
  } else if (!metaApp && !knownIds.has(productId) && productName && !/colorear|kdp|editorial/.test(productName)) {
    isColorear = false;
  }

  const metaPlan = String(meta.planId || '').toLowerCase();
  const metaCycle = String(meta.billingCycle || '').toLowerCase();

  if (productId && productId === (process.env.POLAR_PRODUCT_EDITORIAL_ANNUAL || '').trim()) {
    return { isColorear, planId: 'editorial', billingCycle: 'annual' };
  }
  if (productId && productId === (process.env.POLAR_PRODUCT_EDITORIAL_MONTHLY || '').trim()) {
    return { isColorear, planId: 'editorial', billingCycle: 'monthly' };
  }
  if (productId && productId === (process.env.POLAR_PRODUCT_CREADOR_ONE_TIME || '').trim()) {
    return { isColorear, planId: 'creador', billingCycle: 'one_time' };
  }

  if (metaPlan === 'editorial' || /editorial/.test(productName)) {
    const interval = String(data?.product?.recurring_interval || data?.recurring_interval || '').toLowerCase();
    const billingCycle: 'monthly' | 'annual' =
      metaCycle === 'annual' || interval === 'year' || /anual|annual/.test(productName)
        ? 'annual'
        : 'monthly';
    return { isColorear, planId: 'editorial', billingCycle };
  }

  return { isColorear, planId: 'creador', billingCycle: 'one_time' };
}
