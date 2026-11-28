/**
 * Servicio de correo transaccional de Sorteos Pro (RF-003, RF-030).
 * Usa Resend (RESEND_API_KEY) con formato HTML + texto plano y fallback automático
 * a `onboarding@resend.dev` si el dominio configurado en `RESEND_FROM` aún está pendiente de verificación.
 */
import { uid } from './store';
import { logEvent } from './http';

export interface OutboxEmail {
  id: string;
  to: string;
  subject: string;
  body: string;
  type: 'password-recover' | 'quota-warning' | 'plan-blocked';
  createdAt: string;
}

const g = globalThis as unknown as { __sorteosOutbox?: OutboxEmail[] };
if (!g.__sorteosOutbox) g.__sorteosOutbox = [];
export const outbox: OutboxEmail[] = g.__sorteosOutbox;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlEmail(subject: string, body: string): string {
  const htmlBody = escapeHtml(body)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#d91a7a;font-weight:700;word-break:break-all;">$1</a>')
    .replace(/\n/g, '<br/>');

  return `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
      <div style="font-size:18px;font-weight:900;margin-bottom:14px;color:#0f172a;">
        🎁 sorteos <span style="color:#d91a7a;">pro</span>
      </div>
      <h2 style="font-size:18px;margin:0 0 12px 0;color:#0f172a;">${escapeHtml(subject)}</h2>
      <div style="font-size:14px;line-height:1.65;color:#334155;">${htmlBody}</div>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0 14px 0;" />
      <p style="font-size:11px;color:#64748b;margin:0;">
        Enviado por Sorteos Pro · <a href="https://sorteos.atpdev.dev" style="color:#d91a7a;text-decoration:none;">sorteos.atpdev.dev</a>
      </p>
    </div>
  </div>`;
}

async function postToResend(apiKey: string, from: string, to: string, subject: string, body: string) {
  return fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text: body,
      html: buildHtmlEmail(subject, body),
    }),
  });
}

export async function sendEmail(to: string, subject: string, body: string, type: OutboxEmail['type']) {
  const email: OutboxEmail = { id: uid('mail'), to, subject, body, type, createdAt: new Date().toISOString() };
  outbox.push(email);

  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const primaryFrom = (process.env.RESEND_FROM || 'Sorteos Pro <noreply@atpdev.dev>').trim();

  if (apiKey) {
    try {
      let res = await postToResend(apiKey, primaryFrom, to, subject, body);

      // Si el dominio propio aún no está verificado en Resend (HTTP 403), reintentar con onboarding@resend.dev
      if (res.status === 403 && !primaryFrom.includes('onboarding@resend.dev')) {
        res = await postToResend(apiKey, 'Sorteos Pro <onboarding@resend.dev>', to, subject, body);
      }

      if (!res.ok) {
        logEvent('email.resend_failed', { to, subject, type, status: res.status });
      } else {
        logEvent('email.send', { to, subject, type, mode: 'live-resend' });
      }
    } catch (e) {
      logEvent('email.resend_error', { to, subject, type, error: String(e) });
    }
    return email;
  }

  logEvent('email.send', { to, subject, type, mode: 'mock-outbox' });
  return email;
}
