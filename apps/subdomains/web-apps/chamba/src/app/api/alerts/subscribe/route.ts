import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { sendWhatsAppWelcome } from '@/lib/broadcastEngine';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export interface ChambaAlertSubscriber {
  id: string;
  channel: 'email' | 'whatsapp';
  contact: string;
  region: string;
  career: string;
  createdAt: string;
  updatedAt: string;
  source?: string;
}

function getSubscribersFilePath(): string {
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, 'packages/database/src/chamba_alert_subscribers.json'),
    path.resolve(cwd, '../packages/database/src/chamba_alert_subscribers.json'),
    path.resolve(cwd, '../../packages/database/src/chamba_alert_subscribers.json'),
    path.resolve(cwd, '../../../packages/database/src/chamba_alert_subscribers.json'),
    path.resolve(cwd, '../../../../packages/database/src/chamba_alert_subscribers.json'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  for (const c of candidates) {
    if (fs.existsSync(path.dirname(c))) return c;
  }
  return path.resolve(cwd, 'chamba_alert_subscribers.json');
}

function loadSubscribers(filePath: string): ChambaAlertSubscriber[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSubscribers(filePath: string, list: ChambaAlertSubscriber[]): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function isLoopbackDirect(request: Request): boolean {
  if (request.headers.get('x-forwarded-proto') || request.headers.get('x-forwarded-host')) {
    return false;
  }
  const host = (request.headers.get('host') || '').toLowerCase();
  const isLocalHost =
    host.startsWith('127.0.0.1:') ||
    host === '127.0.0.1' ||
    host.startsWith('localhost:') ||
    host === 'localhost';
  if (!isLocalHost) return false;

  const xff = (request.headers.get('x-forwarded-for') || '').trim();
  if (!xff) return true;
  return xff
    .split(',')
    .map((ip) => ip.trim())
    .every((ip) => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1');
}

function normalizeAndValidateContact(rawContact: string): {
  valid: boolean;
  channel?: 'email' | 'whatsapp';
  normalized?: string;
  error?: string;
} {
  const trimmed = (rawContact || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Ingresa tu correo electrónico o número de WhatsApp.' };
  }

  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRe.test(email) || email.length > 160) {
      return { valid: false, error: 'El correo electrónico no tiene un formato válido.' };
    }
    return { valid: true, channel: 'email', normalized: email };
  }

  const digits = trimmed.replace(/[^0-9]/g, '');
  let normalizedPhone = digits;
  if (digits.length === 9 && digits.startsWith('9')) {
    normalizedPhone = `51${digits}`;
  } else if (digits.length === 11 && digits.startsWith('519')) {
    normalizedPhone = digits;
  } else {
    return {
      valid: false,
      error: 'Ingresa un celular de Perú válido (9 dígitos, ej. 987654321) o un correo electrónico.',
    };
  }

  return { valid: true, channel: 'whatsapp', normalized: `+${normalizedPhone}` };
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  const authorized =
    isLoopbackDirect(request) ||
    (Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`);

  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const filePath = getSubscribersFilePath();
  const list = loadSubscribers(filePath);
  const byRegion: Record<string, number> = {};
  const byCareer: Record<string, number> = {};
  for (const s of list) {
    byRegion[s.region] = (byRegion[s.region] || 0) + 1;
    byCareer[s.career] = (byCareer[s.career] || 0) + 1;
  }

  return NextResponse.json({
    ok: true,
    total: list.length,
    byRegion,
    byCareer,
    recent: list.slice(0, 20),
  });
}

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(request, 'alerts-subscribe', 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Demasiados intentos. Espera unos minutos antes de volver a intentar.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Solicitud inválida.' },
        { status: 400 }
      );
    }
    if (body.website && String(body.website).trim().length > 0) {
      return NextResponse.json({ ok: true, message: 'Alerta registrada.' });
    }

    const validation = normalizeAndValidateContact(String(body.contact || ''));
    if (!validation.valid || !validation.normalized || !validation.channel) {
      return NextResponse.json(
        { ok: false, error: validation.error || 'Contacto inválido.' },
        { status: 400 }
      );
    }

    const region = String(body.region || 'Nacional').trim().slice(0, 60) || 'Nacional';
    const career =
      String(body.career || 'Todas las Carreras').trim().slice(0, 80) ||
      'Todas las Carreras';
    const nowIso = new Date().toISOString();

    const filePath = getSubscribersFilePath();
    const subscribers = loadSubscribers(filePath);
    const existingIdx = subscribers.findIndex(
      (s) => s.contact.toLowerCase() === validation.normalized!.toLowerCase()
    );

    let alreadySubscribed = false;
    let savedRecord: ChambaAlertSubscriber;
    if (existingIdx !== -1) {
      alreadySubscribed = true;
      savedRecord = {
        ...subscribers[existingIdx],
        region,
        career,
        updatedAt: nowIso,
      };
      subscribers[existingIdx] = savedRecord;
    } else {
      savedRecord = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        channel: validation.channel,
        contact: validation.normalized,
        region,
        career,
        createdAt: nowIso,
        updatedAt: nowIso,
        source: 'chamba-web-widget',
      };
      subscribers.unshift(savedRecord);
    }

    saveSubscribers(filePath, subscribers);

    if (savedRecord.channel === 'whatsapp') {
      sendWhatsAppWelcome(savedRecord).catch(() => null);
    }

    return NextResponse.json({
      ok: true,
      alreadySubscribed,
      channel: validation.channel,
      region,
      career,
      message: alreadySubscribed
        ? `Preferencias actualizadas para ${career} en ${region}.`
        : `¡Alerta activada! Te avisaremos nuevas convocatorias de ${career} en ${region}.`,
    });
  } catch (err: any) {
    console.error('Error in /api/alerts/subscribe:', err);
    return NextResponse.json(
      { ok: false, error: 'No se pudo guardar tu alerta. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}

