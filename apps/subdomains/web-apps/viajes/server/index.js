/**
 * MapaVivo (viajes.atpdev.dev) — Lightweight Production API Server
 * Zero external dependencies (pure Node.js http + crypto + fs):
 *  - Real Google OAuth 2.0 Login + Email/Password Auth + Signed HttpOnly JWT cookies
 *  - Freemium vs Viajero Pro plan enforcement & limits
 *  - Yape/Plin QR order registration + Telegram 1-click signed approval link + Resend emails
 *  - License code redemption
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');

// Load .env.local if present
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(APP_ROOT, '.env.local'));
loadEnvFile(path.join(APP_ROOT, '.env'));

const PORT = Number(process.env.PORT || 3013);
const HOST = process.env.HOST || '127.0.0.1';
const SITE_URL = (process.env.SITE_URL || 'https://viajes.atpdev.dev').replace(/\/+$/, '');
const IS_PROD = SITE_URL.startsWith('https://');
const JWT_SECRET =
  process.env.VIAJES_JWT_SECRET?.trim() ||
  crypto.createHash('sha256').update(`viajes-fallback-${APP_ROOT}`).digest('hex');
const ADMIN_SECRET = process.env.VIAJES_ADMIN_SECRET?.trim() || JWT_SECRET;
const DATA_PATH =
  process.env.VIAJES_DATA_PATH?.trim() ||
  (fs.existsSync('/opt/atpdev-web/data')
    ? '/opt/atpdev-web/data/viajes-db.json'
    : path.join(APP_ROOT, '.data', 'viajes-db.json'));

const SESSION_COOKIE = 'viajes_session';
const OAUTH_STATE_COOKIE = 'viajes_oauth_state';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

// Canonical Freemium vs Pro plan limits & pricing
export const PLAN_LIMITS = {
  free: {
    plan: 'free',
    maxRegionsWithPhotos: 5,
    maxPhotosPerRegion: 3,
    adsEnabled: true,
    watermarkOnExport: true,
  },
  pro: {
    plan: 'pro',
    maxRegionsWithPhotos: null,
    maxPhotosPerRegion: null,
    adsEnabled: false,
    watermarkOnExport: false,
  },
};

export const BILLING_PLANS = {
  lifetime: {
    id: 'lifetime',
    name: 'Pase Viajero De Por Vida',
    badge: 'Más popular · Pago único',
    pricePen: 69,
    priceUsd: 18.99,
    billingLabel: 'Un solo pago · Acceso para siempre',
  },
  monthly: {
    id: 'monthly',
    name: 'Viajero Pro Mensual',
    badge: 'Flexible',
    pricePen: 14.9,
    priceUsd: 3.99,
    billingLabel: 'Renovación mensual · Cancela cuando quieras',
  },
  annual: {
    id: 'annual',
    name: 'Viajero Pro Anual',
    badge: 'Ahorra 45%',
    pricePen: 99,
    priceUsd: 24.99,
    billingLabel: '12 meses completos de acceso ilimitado',
  },
};

// ---------------- Atomic JSON Store ----------------
function readDb() {
  try {
    if (!fs.existsSync(DATA_PATH)) {
      return { users: [], orders: [], redeemedLicenses: [] };
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      redeemedLicenses: Array.isArray(parsed.redeemedLicenses) ? parsed.redeemedLicenses : [],
    };
  } catch {
    return { users: [], orders: [], redeemedLicenses: [] };
  }
}

function writeDb(db) {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${DATA_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_PATH);
}

// ---------------- Crypto / JWT / Cookies ----------------
function b64urlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function b64urlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signToken(payload, expiresInSec = SESSION_MAX_AGE_SEC) {
  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64urlEncode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSec }));
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(body));
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password, hash, salt) {
  if (!hash || !salt) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(derived, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const pair of raw.split(';')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function buildCookieHeader(name, value, maxAgeSec = SESSION_MAX_AGE_SEC) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (IS_PROD) parts.push('Secure');
  return parts.join('; ');
}

function sanitizeUser(user) {
  if (!user) return null;
  // Check subscription expiry if set (lifetime has planExpiresAt: null)
  let effectivePlan = user.plan === 'pro' ? 'pro' : 'free';
  if (effectivePlan === 'pro' && user.planExpiresAt) {
    if (new Date(user.planExpiresAt).getTime() < Date.now()) {
      effectivePlan = 'free';
    }
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || null,
    plan: effectivePlan,
    planCycle: user.planCycle || null,
    planExpiresAt: user.planExpiresAt || null,
    authProviders: user.authProviders || ['email'],
    createdAt: user.createdAt,
  };
}

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const claims = verifyToken(cookies[SESSION_COOKIE]);
  if (!claims?.sub) return null;
  const db = readDb();
  const user = db.users.find((u) => u.id === claims.sub);
  return user || null;
}

function signApproveOrder(orderCode) {
  return crypto
    .createHmac('sha256', ADMIN_SECRET)
    .update(`approve:${orderCode}`)
    .digest('hex')
    .slice(0, 32);
}

// ---------------- Notifications (Telegram + Resend) ----------------
async function sendTelegramAlert(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    console.warn('Telegram alert failed:', err.message);
  }
}

async function sendResendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || !to) return;
  const fromPrimary = process.env.RESEND_FROM?.trim() || 'MapaVivo <onboarding@resend.dev>';
  const sendWith = async (from) =>
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
      signal: AbortSignal.timeout(10000),
    });
  try {
    const res = await sendWith(fromPrimary);
    if (res.status === 403 && !fromPrimary.includes('onboarding@resend.dev')) {
      await sendWith('MapaVivo <onboarding@resend.dev>');
    }
  } catch (err) {
    console.warn('Resend email failed:', err.message);
  }
}

// ---------------- HTTP Helpers ----------------
function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

const ALLOWED_CORS_ORIGINS = new Set([
  SITE_URL,
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'http://localhost:3014',
]);

function corsHeadersFor(req) {
  const origin = req?.headers?.origin;
  if (!origin || !ALLOWED_CORS_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, x-admin-secret',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  };
}

function sendJson(res, status, data, extraHeaders = {}, req = null) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...corsHeadersFor(req),
    ...extraHeaders,
  });
  res.end(body);
}

function redirect(res, location, extraHeaders = {}) {
  res.writeHead(302, { Location: location, 'Cache-Control': 'no-store', ...extraHeaders });
  res.end();
}

function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

function computePlanExpiry(cycle) {
  const now = Date.now();
  if (cycle === 'lifetime') return null;
  if (cycle === 'annual') return new Date(now + 365 * 24 * 60 * 60 * 1000).toISOString();
  return new Date(now + 31 * 24 * 60 * 60 * 1000).toISOString();
}

function approveOrderInternal(orderCode) {
  const db = readDb();
  const order = db.orders.find((o) => o.orderCode.toUpperCase() === orderCode.toUpperCase());
  if (!order) return null;
  const user = db.users.find((u) => u.id === order.userId);
  if (!user) return null;

  const alreadyPaid = order.status === 'paid';
  if (!alreadyPaid) {
    order.status = 'paid';
    order.paidAt = new Date().toISOString();
    user.plan = 'pro';
    user.planCycle = order.planCycle;
    user.planExpiresAt = computePlanExpiry(order.planCycle);
    user.updatedAt = new Date().toISOString();
    writeDb(db);
  }
  return { order, user, alreadyPaid };
}

// ---------------- Request Router ----------------
const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // CORS headers for Capacitor native Android WebView origins
    const cors = corsHeadersFor(req);
    for (const [k, v] of Object.entries(cors)) {
      res.setHeader(k, v);
    }
    if (method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    // Health check
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        service: 'viajes-api',
        googleOAuthConfigured: isGoogleConfigured(),
        telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
      });
    }

    // Current session + active limits
    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getAuthenticatedUser(req);
      const safe = sanitizeUser(user);
      const limits = safe?.plan === 'pro' ? PLAN_LIMITS.pro : PLAN_LIMITS.free;
      return sendJson(res, 200, {
        authenticated: Boolean(safe),
        user: safe,
        limits,
        googleOAuthEnabled: isGoogleConfigured(),
      });
    }

    // Email Register
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim().slice(0, 80);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { error: 'Ingresa un correo electrónico válido.' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' });
      }

      const db = readDb();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return sendJson(res, 409, { error: 'Ya existe una cuenta con ese correo. Inicia sesión.' });
      }

      const { hash, salt } = hashPassword(password);
      const now = new Date().toISOString();
      const user = {
        id: `usr_${crypto.randomBytes(8).toString('hex')}`,
        name: name || email.split('@')[0],
        email,
        passwordHash: hash,
        salt,
        plan: 'free',
        planCycle: null,
        planExpiresAt: null,
        authProviders: ['email'],
        createdAt: now,
        updatedAt: now,
      };
      db.users.push(user);
      writeDb(db);

      const token = signToken({ sub: user.id, email: user.email });
      const safe = sanitizeUser(user);
      sendResendEmail({
        to: user.email,
        subject: 'Bienvenido a MapaVivo — Tu Álbum de Recuerdos del Perú y el Mundo',
        html: `<p>Hola <strong>${safe.name}</strong>,</p><p>Tu cuenta en <a href="${SITE_URL}">MapaVivo</a> ya está activa. Empieza armando tu cuadro fotográfico del Perú y el mapa mundial.</p>`,
      });

      return sendJson(
        res,
        201,
        { ok: true, user: safe, limits: PLAN_LIMITS.free },
        { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE, token) }
      );
    }

    // Email Login
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const db = readDb();
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash, user.salt)) {
        return sendJson(res, 401, { error: 'Correo o contraseña incorrectos.' });
      }
      const token = signToken({ sub: user.id, email: user.email });
      const safe = sanitizeUser(user);
      return sendJson(
        res,
        200,
        { ok: true, user: safe, limits: safe.plan === 'pro' ? PLAN_LIMITS.pro : PLAN_LIMITS.free },
        { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE, token) }
      );
    }

    // Logout
    if (pathname === '/api/auth/logout' && method === 'POST') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE, '', 0) }
      );
    }

    // Google OAuth Start
    if (pathname === '/api/auth/oauth/google' && method === 'GET') {
      if (!isGoogleConfigured()) {
        return redirect(res, `${SITE_URL}/?oauth_error=not_configured`);
      }
      const state = crypto.randomBytes(24).toString('hex');
      const redirectUri = `${SITE_URL}/api/auth/oauth/callback/google`;
      const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID.trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        prompt: 'select_account',
      });
      return redirect(res, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, {
        'Set-Cookie': buildCookieHeader(OAUTH_STATE_COOKIE, state, 600),
      });
    }

    // Google OAuth Callback
    if (pathname === '/api/auth/oauth/callback/google' && method === 'GET') {
      const errParam = urlObj.searchParams.get('error');
      if (errParam) {
        return redirect(res, `${SITE_URL}/?oauth_error=${encodeURIComponent(errParam)}`);
      }
      const code = urlObj.searchParams.get('code');
      const state = urlObj.searchParams.get('state');
      const cookies = parseCookies(req);
      if (!code || !state || cookies[OAUTH_STATE_COOKIE] !== state) {
        return redirect(res, `${SITE_URL}/?oauth_error=invalid_state`);
      }

      const redirectUri = `${SITE_URL}/api/auth/oauth/callback/google`;
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID.trim(),
          client_secret: process.env.GOOGLE_CLIENT_SECRET.trim(),
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
        signal: AbortSignal.timeout(12000),
      });

      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok || !tokenData.access_token) {
        console.error('Google OAuth token exchange failed:', tokenRes.status, tokenData?.error);
        return redirect(res, `${SITE_URL}/?oauth_error=token_exchange_failed`);
      }

      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(10000),
      });
      const profile = await profileRes.json().catch(() => ({}));
      if (!profileRes.ok || !profile.email) {
        return redirect(res, `${SITE_URL}/?oauth_error=profile_failed`);
      }

      const email = String(profile.email).trim().toLowerCase();
      const db = readDb();
      const now = new Date().toISOString();
      let user = db.users.find((u) => u.email.toLowerCase() === email);
      let isNew = false;

      if (!user) {
        isNew = true;
        user = {
          id: `usr_${crypto.randomBytes(8).toString('hex')}`,
          name: String(profile.name || email.split('@')[0]).slice(0, 80),
          email,
          avatarUrl: profile.picture || null,
          googleSub: profile.sub || null,
          plan: 'free',
          planCycle: null,
          planExpiresAt: null,
          authProviders: ['google'],
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(user);
      } else {
        const providers = new Set(user.authProviders || []);
        providers.add('google');
        user.authProviders = Array.from(providers);
        user.googleSub = profile.sub || user.googleSub;
        if (profile.picture) user.avatarUrl = profile.picture;
        if (profile.name && !user.name) user.name = String(profile.name).slice(0, 80);
        user.updatedAt = now;
      }
      writeDb(db);

      const sessionJwt = signToken({ sub: user.id, email: user.email });
      return redirect(res, `${SITE_URL}/?oauth=google${isNew ? '&welcome=1' : ''}`, {
        'Set-Cookie': [
          buildCookieHeader(SESSION_COOKIE, sessionJwt),
          buildCookieHeader(OAUTH_STATE_COOKIE, '', 0),
        ],
      });
    }

    // Billing Config
    if (pathname === '/api/billing/config' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        plans: BILLING_PLANS,
        limits: PLAN_LIMITS,
        yapePhoneDisplay: '987 006 572',
        yapeHolder: 'Percy Acha Taipe (ATP Dev Perú)',
        yapeQrUrl: '/yape-qr.jpg',
        whatsappNumber: '51987006572',
        mercadopagoMonthlyUrl: process.env.VIAJES_MP_MONTHLY_URL || '',
        mercadopagoLifetimeUrl: process.env.VIAJES_MP_LIFETIME_URL || '',
        cardPaymentUrl: process.env.VIAJES_CARD_LINK || '',
        adsenseClientId: 'ca-pub-5414009811868137',
      });
    }

    // List user's own orders
    if (pathname === '/api/billing/orders' && method === 'GET') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Inicia sesión para ver tus pedidos.' });
      const db = readDb();
      const orders = db.orders.filter((o) => o.userId === user.id).slice(0, 20);
      return sendJson(res, 200, { ok: true, orders });
    }

    // Submit Yape / Plin Order (Authenticated)
    if (pathname === '/api/billing/yape-order' && method === 'POST') {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return sendJson(res, 401, { error: 'Inicia sesión con Google o correo antes de registrar tu pago.' });
      }
      const body = await readJsonBody(req);
      const planCycle = BILLING_PLANS[body.planCycle] ? body.planCycle : 'lifetime';
      const plan = BILLING_PLANS[planCycle];
      const methodUsed = body.method === 'plin' ? 'plin' : 'yape';
      const operationCode = String(body.operationCode || '').trim().slice(0, 40);
      const payerPhone = String(body.payerPhone || '').trim().slice(0, 24);

      if (operationCode.length < 4) {
        return sendJson(res, 400, { error: 'Ingresa el número de operación del comprobante Yape/Plin.' });
      }

      const orderCode = `MV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const order = {
        id: `ord_${crypto.randomBytes(6).toString('hex')}`,
        orderCode,
        userId: user.id,
        userEmail: user.email,
        userName: user.name,
        planCycle,
        planName: plan.name,
        amountPen: plan.pricePen,
        amountUsd: plan.priceUsd,
        method: methodUsed,
        operationCode,
        payerPhone,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      const db = readDb();
      db.orders.unshift(order);
      writeDb(db);

      const sig = signApproveOrder(orderCode);
      const approveUrl = `${SITE_URL}/api/billing/admin/approve-link?orderCode=${encodeURIComponent(orderCode)}&sig=${sig}`;

      await sendTelegramAlert(
        `🌍 <b>Nuevo pago Yape/Plin en MapaVivo</b>\n` +
          `• Orden: <code>${orderCode}</code>\n` +
          `• Plan: <b>${plan.name}</b> (S/ ${plan.pricePen})\n` +
          `• Usuario: ${user.name} (${user.email})\n` +
          `• Método: ${methodUsed.toUpperCase()} | Op: <code>${operationCode}</code>${payerPhone ? ` | Tel: ${payerPhone}` : ''}\n\n` +
          `✅ Aprobar en 1 clic tras verificar tu Yape:\n${approveUrl}`
      );

      sendResendEmail({
        to: user.email,
        subject: `Recibimos tu pedido ${orderCode} — MapaVivo Pro`,
        html: `<p>Hola <strong>${user.name}</strong>,</p><p>Registramos tu comprobante ${methodUsed.toUpperCase()} (código <strong>${operationCode}</strong>) por <strong>S/ ${plan.pricePen}</strong> para <strong>${plan.name}</strong>.</p><p>En pocos minutos verificaremos el abono y tu cuenta quedará activada como <strong>Viajero Pro</strong>.</p>`,
      });

      return sendJson(res, 201, {
        ok: true,
        order,
        message: '¡Comprobante registrado! Activaremos tu Plan Viajero Pro en breve tras verificar tu Yape/Plin.',
      });
    }

    // Redeem License Code (Authenticated)
    if (pathname === '/api/billing/redeem-license' && method === 'POST') {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return sendJson(res, 401, { error: 'Inicia sesión antes de canjear una licencia.' });
      }
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      if (!code) return sendJson(res, 400, { error: 'Ingresa un código de licencia.' });

      const allowed = (process.env.VIAJES_LICENSE_KEYS || '')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      if (!allowed.includes(code)) {
        return sendJson(res, 400, { error: 'Código de licencia inválido o expirado.' });
      }

      const db = readDb();
      const storedUser = db.users.find((u) => u.id === user.id);
      if (!storedUser) return sendJson(res, 404, { error: 'Usuario no encontrado.' });
      storedUser.plan = 'pro';
      storedUser.planCycle = 'lifetime';
      storedUser.planExpiresAt = null;
      storedUser.updatedAt = new Date().toISOString();
      db.redeemedLicenses.push({ code, userId: storedUser.id, email: storedUser.email, at: storedUser.updatedAt });
      writeDb(db);

      const safe = sanitizeUser(storedUser);
      return sendJson(res, 200, {
        ok: true,
        user: safe,
        limits: PLAN_LIMITS.pro,
        message: '¡Licencia Viajero Pro activada para siempre!',
      });
    }

    // Admin 1-Click Signed Approval Link (from Telegram alert)
    if (pathname === '/api/billing/admin/approve-link' && method === 'GET') {
      const orderCode = String(urlObj.searchParams.get('orderCode') || '').trim();
      const sig = String(urlObj.searchParams.get('sig') || '').trim();
      if (!orderCode || !sig || sig !== signApproveOrder(orderCode)) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end('<h1>Enlace inválido o no autorizado</h1>');
      }
      const result = approveOrderInternal(orderCode);
      if (!result) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end('<h1>Orden no encontrada</h1>');
      }
      if (!result.alreadyPaid) {
        sendResendEmail({
          to: result.user.email,
          subject: '¡Tu cuenta MapaVivo Viajero Pro ya está activa!',
          html: `<p>Hola <strong>${result.user.name}</strong>,</p><p>Confirmamos tu pago (${result.order.orderCode}). Ya tienes <strong>Viajero Pro</strong> activo: fotos ilimitadas en las 25 regiones del Perú y todo el mundo, cero anuncios y cuadros HD sin marca de agua.</p><p><a href="${SITE_URL}">Abrir mi mapa de viajes</a></p>`,
        });
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(
        `<!doctype html><html lang="es"><body style="font-family:system-ui;padding:40px;background:#0b0e14;color:#fff;text-align:center">` +
          `<h1 style="color:#34d399">✅ Plan Viajero Pro Activado</h1>` +
          `<p>Orden <strong>${result.order.orderCode}</strong> (${result.order.planName})</p>` +
          `<p>Usuario: <strong>${result.user.email}</strong></p>` +
          `<p style="color:#94a3b8">${result.alreadyPaid ? 'Esta orden ya había sido aprobada previamente.' : 'Correo de confirmación enviado al cliente.'}</p>` +
          `</body></html>`
      );
    }

    // Admin programmatic approval
    if (pathname === '/api/billing/admin/approve' && method === 'POST') {
      const secret = req.headers['x-admin-secret'] || '';
      if (!secret || secret !== ADMIN_SECRET) {
        return sendJson(res, 403, { error: 'No autorizado.' });
      }
      const body = await readJsonBody(req);
      const orderCode = String(body.orderCode || '').trim();
      const result = approveOrderInternal(orderCode);
      if (!result) return sendJson(res, 404, { error: 'Orden no encontrada.' });
      return sendJson(res, 200, { ok: true, alreadyPaid: result.alreadyPaid, user: sanitizeUser(result.user) });
    }

    return sendJson(res, 404, { error: 'Endpoint no encontrado.' });
  } catch (err) {
    console.error('API Error:', err);
    return sendJson(res, 500, { error: 'Error interno del servidor.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`MapaVivo API listening on http://${HOST}:${PORT} (site=${SITE_URL})`);
});

