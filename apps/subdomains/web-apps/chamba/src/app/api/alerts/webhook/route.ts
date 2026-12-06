import { NextResponse } from 'next/server';
import { getJobPostings } from '@atpdev/database';
import { SITE_URL } from '@/lib/siteConfig';
import {
  formatWhatsAppPlainDigest,
  getActiveJobsList,
  pickTopDailyJobs,
  removeAlertSubscriberByPhone,
  sendWhatsAppCloudMessage,
} from '@/lib/broadcastEngine';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Verificación oficial del Webhook de Meta WhatsApp Cloud API
 * URL a registrar en Meta Developers: https://convocatoriaspe.com/api/alerts/webhook
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');

  const expectedToken = (process.env.WHATSAPP_VERIFY_TOKEN || process.env.CRON_SECRET || '').trim();

  if (mode === 'subscribe' && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  return NextResponse.json({ ok: false, error: 'Webhook verification failed' }, { status: 403 });
}

/**
 * Recepción de mensajes entrantes desde WhatsApp Cloud API:
 * - "BAJA" / "STOP" / "CANCELAR": da de baja automáticamente al suscriptor (cumplimiento Meta).
 * - "EMPLEOS" / "CONVOCATORIAS" / "HOLA": responde al instante con el Top 4 de convocatorias vigentes del día.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const entry = body?.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const message = change?.messages?.[0];

    if (!message || message.type !== 'text') {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const fromPhone = String(message.from || '').replace(/[^0-9]/g, '');
    const textBody = String(message.text?.body || '').trim();
    const upper = textBody.toUpperCase();

    if (!fromPhone) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (/^(BAJA|STOP|CANCELAR|SALIR|UNSUBSCRIBE)\b/.test(upper)) {
      removeAlertSubscriberByPhone(fromPhone);
      await sendWhatsAppCloudMessage({
        toPhone: fromPhone,
        textBody:
          `✅ Hemos pausado tus alertas automáticas de Convocatorias Perú. Cuando desees volver a activarlas, puedes hacerlo gratis en ${SITE_URL}/empleos`,
      });
      return NextResponse.json({ ok: true, action: 'unsubscribed' });
    }

    if (/(EMPLEO|CONVOCATORIA|PLAZA|CAS|HOLA|HOY|INFO|TRABAJO)/.test(upper)) {
      const allJobs = await getJobPostings();
      const activeJobs = getActiveJobsList(allJobs);
      const top = pickTopDailyJobs(activeJobs, new Set(), 4);
      const reply = formatWhatsAppPlainDigest(
        top,
        activeJobs.length,
        'Aquí tienes las *4 convocatorias más destacadas de hoy* con bases oficiales:'
      );
      await sendWhatsAppCloudMessage({
        toPhone: fromPhone,
        textBody: reply,
      });
      return NextResponse.json({ ok: true, action: 'replied_digest' });
    }

    return NextResponse.json({ ok: true, action: 'received' });
  } catch (err: any) {
    console.error('Error in /api/alerts/webhook:', err);
    return NextResponse.json({ ok: false, error: err?.message || 'Webhook error' }, { status: 500 });
  }
}

