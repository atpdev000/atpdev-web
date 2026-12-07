import fs from 'fs';
import path from 'path';
import { getJobPostings, getSubdomainConfig, type JobPosting } from '@atpdev/database';
import { SITE_URL } from '@/lib/siteConfig';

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

interface SentSlugRecord {
  slug: string;
  sentAt: string;
}

interface WhatsAppSentLog {
  [contactDateKey: string]: string;
}

function resolveDbDataFile(filename: string): string {
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, `packages/database/src/${filename}`),
    path.resolve(cwd, `../packages/database/src/${filename}`),
    path.resolve(cwd, `../../packages/database/src/${filename}`),
    path.resolve(cwd, `../../../packages/database/src/${filename}`),
    path.resolve(cwd, `../../../../packages/database/src/${filename}`),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  for (const c of candidates) {
    if (fs.existsSync(path.dirname(c))) return c;
  }
  return path.resolve(cwd, filename);
}

function atomicWriteJson(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

export function loadAlertSubscribers(): ChambaAlertSubscriber[] {
  try {
    const filePath = resolveDbDataFile('chamba_alert_subscribers.json');
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function removeAlertSubscriberByPhone(phoneDigits: string): boolean {
  const cleanDigits = (phoneDigits || '').replace(/[^0-9]/g, '');
  if (!cleanDigits) return false;
  const filePath = resolveDbDataFile('chamba_alert_subscribers.json');
  const list = loadAlertSubscribers();
  const next = list.filter((s) => s.contact.replace(/[^0-9]/g, '') !== cleanDigits);
  if (next.length === list.length) return false;
  atomicWriteJson(filePath, next);
  return true;
}

function loadSentRecords(filename: string): SentSlugRecord[] {
  try {
    const filePath = resolveDbDataFile(filename);
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoffMs = Date.now() - 14 * 86400000;
    return parsed.filter(
      (r: SentSlugRecord) => r?.slug && new Date(r.sentAt || 0).getTime() >= cutoffMs
    );
  } catch {
    return [];
  }
}

function saveSentRecords(filename: string, records: SentSlugRecord[]): void {
  const filePath = resolveDbDataFile(filename);
  atomicWriteJson(filePath, records.slice(0, 300));
}

function loadWhatsAppSentLog(): WhatsAppSentLog {
  try {
    const filePath = resolveDbDataFile('whatsapp_sent_log.json');
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const cutoffMs = Date.now() - 10 * 86400000;
    const cleaned: WhatsAppSentLog = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && new Date(v).getTime() >= cutoffMs) {
        cleaned[k] = v;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function saveWhatsAppSentLog(log: WhatsAppSentLog): void {
  const filePath = resolveDbDataFile('whatsapp_sent_log.json');
  atomicWriteJson(filePath, log);
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizeStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function parseSalaryValue(job: JobPosting): number {
  if (job.salary_max && job.salary_max > 0) return job.salary_max;
  if (job.salary_min && job.salary_min > 0) return job.salary_min;
  const match = (job.salary_text || '').replace(/,/g, '').match(/\d{3,5}/);
  return match ? parseInt(match[0], 10) : 0;
}

export type BroadcastSlot = 'morning' | 'midday' | 'evening';

function getPeruNowParts(): { isoDate: string; hour: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return {
    isoDate: `${map.year}-${map.month}-${map.day}`,
    hour: Number(map.hour || 0),
  };
}

export function resolveBroadcastSlot(raw?: string | null): BroadcastSlot {
  const v = (raw || '').toLowerCase().trim();
  if (v === 'morning' || v === 'midday' || v === 'evening') return v;
  const { hour } = getPeruNowParts();
  if (hour < 11) return 'morning';
  if (hour < 16) return 'midday';
  return 'evening';
}

export function getActiveJobsList(allJobs: JobPosting[]): JobPosting[] {
  const { isoDate: todayIso } = getPeruNowParts();
  return allJobs.filter((j) => {
    if (!j || !j.slug || !j.title || !j.entity_name) return false;
    if (j.status !== 'Vigente') return false;
    const end = (j.end_date || '').trim().slice(0, 10);
    if (end && /^\d{4}-\d{2}-\d{2}$/.test(end) && end < todayIso) return false;
    return true;
  });
}

export function pickJobsForSlot(
  activeJobs: JobPosting[],
  alreadySent: Set<string>,
  slot: BroadcastSlot,
  limit = 6
): JobPosting[] {
  if (slot === 'morning') {
    return pickTopDailyJobs(activeJobs, alreadySent, limit);
  }

  const fresh = activeJobs.filter((j) => !alreadySent.has(j.slug));
  const pool = fresh.length >= limit ? fresh : activeJobs;

  if (slot === 'midday') {
    return [...pool]
      .sort((a, b) => {
        const dateA = (a.created_at || a.start_date || '').slice(0, 19);
        const dateB = (b.created_at || b.start_date || '').slice(0, 19);
        if (dateB !== dateA) return dateB.localeCompare(dateA);
        return parseSalaryValue(b) - parseSalaryValue(a);
      })
      .slice(0, limit);
  }

  // evening: prioritize jobs closing today or tomorrow (Peru time)
  const { isoDate: todayIso } = getPeruNowParts();
  const tomorrow = new Date(`${todayIso}T12:00:00-05:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowIso = tomorrow.toISOString().slice(0, 10);

  const urgent = pool
    .filter((j) => {
      const end = (j.end_date || '').trim().slice(0, 10);
      return Boolean(end && end >= todayIso && end <= tomorrowIso);
    })
    .sort((a, b) => {
      const endA = (a.end_date || '').slice(0, 10);
      const endB = (b.end_date || '').slice(0, 10);
      if (endA !== endB) return endA.localeCompare(endB);
      return parseSalaryValue(b) - parseSalaryValue(a);
    });

  if (urgent.length >= limit) {
    return urgent.slice(0, limit);
  }

  const pickedSlugs = new Set(urgent.map((j) => j.slug));
  const remainder = pickTopDailyJobs(
    pool.filter((j) => !pickedSlugs.has(j.slug)),
    new Set(),
    limit - urgent.length
  );
  return [...urgent, ...remainder].slice(0, limit);
}

export function pickTopDailyJobs(
  activeJobs: JobPosting[],
  alreadySent: Set<string>,
  limit = 6
): JobPosting[] {
  const freshCandidates = activeJobs.filter((j) => !alreadySent.has(j.slug));
  const pool = freshCandidates.length >= 3 ? freshCandidates : activeJobs;

  return [...pool]
    .sort((a, b) => {
      const hasRealDocsA = Array.isArray(a.official_documents) && a.official_documents.length > 0 ? 12 : 0;
      const hasRealDocsB = Array.isArray(b.official_documents) && b.official_documents.length > 0 ? 12 : 0;
      const scoreA =
        (a.featured ? 40 : 0) +
        (a.entity_verified ? 15 : 0) +
        hasRealDocsA +
        Math.min(40, Math.round(parseSalaryValue(a) / 250)) +
        Math.min(25, (a.vacancies_count || 1) * 2);
      const scoreB =
        (b.featured ? 40 : 0) +
        (b.entity_verified ? 15 : 0) +
        hasRealDocsB +
        Math.min(40, Math.round(parseSalaryValue(b) / 250)) +
        Math.min(25, (b.vacancies_count || 1) * 2);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (b.created_at || b.start_date || '').localeCompare(a.created_at || a.start_date || '');
    })
    .slice(0, limit);
}

export function matchJobsForSubscriber(
  activeJobs: JobPosting[],
  subscriber: Pick<ChambaAlertSubscriber, 'region' | 'career'>,
  limit = 3
): JobPosting[] {
  const regNorm = normalizeStr(subscriber.region || 'Nacional');
  const carNorm = normalizeStr(subscriber.career || 'Todas las Carreras');
  const wantsAllRegions = !regNorm || regNorm === 'nacional' || regNorm.includes('todas');
  const wantsAllCareers = !carNorm || carNorm.includes('todas');

  const careerTokens = wantsAllCareers
    ? []
    : carNorm
        .split(/[\s/,&-]+/)
        .filter((w) => w.length >= 4 && !['para', 'como', 'todo', 'todas'].includes(w));

  const matched = activeJobs.filter((job) => {
    const jobReg = normalizeStr(job.region || '');
    const regOk =
      wantsAllRegions ||
      jobReg.includes(regNorm) ||
      regNorm.includes(jobReg) ||
      jobReg.includes('nacional') ||
      (regNorm === 'lima' && jobReg.includes('callao'));
    if (!regOk) return false;

    if (wantsAllCareers) return true;
    const hay = normalizeStr(`${job.title} ${job.category} ${job.description || ''} ${job.sector_type}`);
    return careerTokens.some((tok) => hay.includes(tok));
  });

  const pool = matched.length > 0 ? matched : activeJobs;
  return pickTopDailyJobs(pool, new Set(), limit);
}

export function formatTelegramDigestHtml(
  jobs: JobPosting[],
  totalActive: number,
  slot: BroadcastSlot = 'morning'
): string {
  const todayFormatted = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Lima',
  });

  const slotTitle =
    slot === 'midday'
      ? `🕛 <b>CONVOCATORIAS PERÚ — NUEVAS DEL MEDIODÍA (${escapeHtml(todayFormatted)})</b>`
      : slot === 'evening'
        ? `🔥 <b>CONVOCATORIAS PERÚ — CIERRES URGENTES Y ÚLTIMAS (${escapeHtml(todayFormatted)})</b>`
        : `☀️ <b>CONVOCATORIAS PERÚ — TOP CONVOCATORIAS VIGENTES (${escapeHtml(todayFormatted)})</b>`;

  const slotSubtitle =
    slot === 'midday'
      ? `🆕 Recién publicadas hoy. Hay <b>${totalActive} convocatorias activas</b> con bases oficiales.`
      : slot === 'evening'
        ? `⏳ Últimas horas para postular + destacadas de hoy (<b>${totalActive} activas</b>).`
        : `🇵🇪 Hay <b>${totalActive} convocatorias activas</b> hoy con bases oficiales verificadas.`;

  const lines: string[] = [
    slotTitle,
    slotSubtitle,
    '',
  ];

  jobs.forEach((job, index) => {
    const entity = escapeHtml(job.entity_name.slice(0, 75));
    const title = escapeHtml(job.title.slice(0, 110));
    const salary = escapeHtml(job.salary_text || 'Según bases');
    const region = escapeHtml(job.region || 'Perú');
    const endDate = escapeHtml(job.end_date || 'Vigente');
    const url = `${SITE_URL}/empleos/${encodeURIComponent(job.slug)}`;

    lines.push(
      `<b>${index + 1}. ${entity}</b>`,
      `💼 ${title}`,
      `💰 ${salary} | 📍 ${region} | ⏳ Cierra: ${endDate}`,
      `🔗 <a href="${url}">Ver bases oficiales y postular →</a>`,
      ''
    );
  });

  lines.push(
    `🔎 <b>Explora las ${totalActive} plazas y evalúa tu CV gratis:</b>`,
    `${SITE_URL}/empleos`
  );

  return lines.join('\n');
}

export function formatWhatsAppPlainDigest(
  jobs: JobPosting[],
  totalActive: number,
  subtitle?: string,
  options?: { slot?: BroadcastSlot; forChannelForward?: boolean }
): string {
  const todayFormatted = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Lima',
  });

  const slot = options?.slot || 'morning';
  const header =
    slot === 'midday'
      ? `🕛 *CONVOCATORIAS PERÚ — Nuevas del Mediodía (${todayFormatted})*`
      : slot === 'evening'
        ? `🔥 *CONVOCATORIAS PERÚ — Cierres Urgentes y Últimas (${todayFormatted})*`
        : `☀️ *CONVOCATORIAS PERÚ — Top Convocatorias Vigentes (${todayFormatted})*`;

  const defaultSub =
    slot === 'midday'
      ? `🆕 Recién publicadas hoy · *${totalActive} convocatorias activas* con bases oficiales.`
      : slot === 'evening'
        ? `⏳ Últimas horas para postular y destacadas de hoy (*${totalActive} plazas activas*).`
        : `🇵🇪 Hay *${totalActive} convocatorias activas* hoy con bases oficiales directas.`;

  const lines: string[] = [
    header,
    subtitle || defaultSub,
    '',
  ];

  jobs.forEach((job, idx) => {
    const url = `${SITE_URL}/empleos/${encodeURIComponent(job.slug)}`;
    lines.push(
      `*${idx + 1}. ${job.entity_name.slice(0, 65)}*`,
      `${job.title.slice(0, 95)}`,
      `💰 ${job.salary_text || 'Según bases'} · 📍 ${job.region || 'Perú'} · ⏳ ${job.end_date || 'Vigente'}`,
      `👉 ${url}`,
      ''
    );
  });

  if (options?.forChannelForward) {
    lines.push(
      `🔎 Explora las *${totalActive} plazas vigentes* y evalúa tu CV gratis:`,
      `${SITE_URL}/empleos`
    );
  } else {
    lines.push(
      `🔎 Ver todas las plazas: ${SITE_URL}/empleos`,
      `_Responde BAJA si deseas pausar estas alertas gratuitas._`
    );
  }

  return lines.join('\n');
}

export function getTelegramConfig() {
  const cfg = getSubdomainConfig('chamba') as any;
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || cfg?.modules?.telegram_bot_token || '').trim();
  const rawChannel = (
    process.env.TELEGRAM_CHAT_ID ||
    process.env.TELEGRAM_CHANNEL_ID ||
    cfg?.modules?.telegram_channel_id ||
    cfg?.contact?.telegram_channel_url ||
    cfg?.modules?.telegram_url ||
    ''
  ).trim();
  const channelId = rawChannel.startsWith('https://t.me/')
    ? `@${rawChannel.replace(/^https:\/\/t\.me\//, '').split('/')[0]}`
    : rawChannel;
  const adminChatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || channelId).trim();
  return { botToken, channelId, adminChatId, configured: Boolean(botToken && channelId) };
}

export function getWhatsAppCloudConfig() {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const templateName = (process.env.WHATSAPP_TEMPLATE_NAME || '').trim();
  const templateLang = (process.env.WHATSAPP_TEMPLATE_LANG || 'es').trim();
  const welcomeTemplateName = (process.env.WHATSAPP_WELCOME_TEMPLATE_NAME || '').trim();
  const adminPhone = (process.env.WHATSAPP_ADMIN_PHONE || '').replace(/[^0-9]/g, '');
  return {
    accessToken,
    phoneNumberId,
    apiVersion,
    templateName,
    templateLang,
    welcomeTemplateName,
    adminPhone,
    configured: Boolean(accessToken && phoneNumberId),
  };
}

export async function sendTelegramHtmlMessage(
  chatId: string,
  htmlText: string
): Promise<{ ok: boolean; messageId?: number; error?: string }> {
  const { botToken } = getTelegramConfig();
  if (!botToken || !chatId) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID no configurado.' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || `Telegram HTTP ${res.status}` };
    }
    return { ok: true, messageId: data.result?.message_id };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Telegram network error' };
  }
}

export async function sendWhatsAppCloudMessage(params: {
  toPhone: string;
  textBody?: string;
  templateName?: string;
  templateLang?: string;
  templateBodyParams?: string[];
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const wa = getWhatsAppCloudConfig();
  if (!wa.configured) {
    return { ok: false, error: 'WHATSAPP_ACCESS_TOKEN o WHATSAPP_PHONE_NUMBER_ID no configurado.' };
  }

  const toDigits = (params.toPhone || '').replace(/[^0-9]/g, '');
  if (toDigits.length < 10) {
    return { ok: false, error: 'Número WhatsApp inválido (debe incluir código de país, ej. 51987654321).' };
  }

  const endpoint = `https://graph.facebook.com/${wa.apiVersion}/${wa.phoneNumberId}/messages`;
  const payload = params.templateName
    ? {
        messaging_product: 'whatsapp',
        to: toDigits,
        type: 'template',
        template: {
          name: params.templateName,
          language: { code: params.templateLang || wa.templateLang || 'es' },
          ...(params.templateBodyParams && params.templateBodyParams.length > 0
            ? {
                components: [
                  {
                    type: 'body',
                    parameters: params.templateBodyParams.map((text) => ({
                      type: 'text',
                      text: text.slice(0, 900),
                    })),
                  },
                ],
              }
            : {}),
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toDigits,
        type: 'text',
        text: {
          preview_url: false,
          body: (params.textBody || '').slice(0, 4000),
        },
      };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${wa.accessToken}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      return {
        ok: false,
        error: data?.error?.message || `WhatsApp Cloud API HTTP ${res.status}`,
      };
    }
    return { ok: true, messageId: data.messages?.[0]?.id };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'WhatsApp Cloud API network error' };
  }
}

export async function sendWhatsAppWelcome(subscriber: ChambaAlertSubscriber): Promise<void> {
  if (subscriber.channel !== 'whatsapp') return;
  const wa = getWhatsAppCloudConfig();
  if (!wa.configured) return;

  const textBody = [
    `✅ *¡Alerta activada en Convocatorias Perú!*`,
    `📍 Región: *${subscriber.region}*`,
    `💼 Especialidad: *${subscriber.career}*`,
    '',
    `Recibirás diariamente las mejores convocatorias vigentes (CAS, 728, 276) con enlaces directos a sus bases oficiales.`,
    `🔎 Explora ahora: ${SITE_URL}/empleos`,
    `_Responde EMPLEOS para ver las ofertas de hoy o BAJA para cancelar._`,
  ].join('\n');

  await sendWhatsAppCloudMessage({
    toPhone: subscriber.contact,
    templateName: wa.welcomeTemplateName || undefined,
    templateLang: wa.templateLang,
    templateBodyParams: wa.welcomeTemplateName
      ? [subscriber.region, subscriber.career, `${SITE_URL}/empleos`]
      : undefined,
    textBody,
  }).catch(() => null);
}

export async function notifyAdminNewSubmission(job: {
  entity_name: string;
  title: string;
  region: string;
  sector_type: string;
  vacancies_count: number;
  end_date: string;
}): Promise<void> {
  const tg = getTelegramConfig();
  if (tg.botToken && tg.adminChatId) {
    const html = [
      `🆕 <b>Nueva Convocatoria Gratuita en Moderación</b>`,
      `🏛️ <b>${escapeHtml(job.entity_name)}</b>`,
      `📌 ${escapeHtml(job.title)}`,
      `📍 ${escapeHtml(job.region)} · ${escapeHtml(job.sector_type)} · ${job.vacancies_count} vacante(s)`,
      `📅 Cierre: ${escapeHtml(job.end_date)}`,
      `✅ Revisar y aprobar: https://admin.atpdev.dev/dashboard/chamba`,
    ].join('\n');
    await sendTelegramHtmlMessage(tg.adminChatId, html).catch(() => null);
  }

  const wa = getWhatsAppCloudConfig();
  if (wa.configured && wa.adminPhone) {
    const text = [
      `🆕 *Nueva Convocatoria Gratuita en Convocatorias Perú*`,
      `🏛️ ${job.entity_name}`,
      `📌 ${job.title}`,
      `📍 ${job.region} · ${job.sector_type} · ${job.vacancies_count} vacante(s)`,
      `✅ Aprobar: https://admin.atpdev.dev/dashboard/chamba`,
    ].join('\n');
    await sendWhatsAppCloudMessage({
      toPhone: wa.adminPhone,
      textBody: text,
    }).catch(() => null);
  }
}

export async function runUnifiedBroadcastDigest(options: {
  channel: 'all' | 'telegram' | 'whatsapp';
  dryRun?: boolean;
  limit?: number;
  slot?: BroadcastSlot;
}) {
  const dryRun = Boolean(options.dryRun);
  const limit = Math.min(10, Math.max(1, options.limit || 6));
  const slot: BroadcastSlot = resolveBroadcastSlot(options.slot);

  const allJobs = await getJobPostings();
  const activeJobs = getActiveJobsList(allJobs);
  const totalActive = activeJobs.length;

  const tgSentRecords = loadSentRecords('telegram_sent_slugs.json');
  const waSentRecords = loadSentRecords('whatsapp_channel_sent_slugs.json');
  const combinedSentSet = new Set([
    ...tgSentRecords.map((r) => r.slug),
    ...waSentRecords.map((r) => r.slug),
  ]);
  const selectedTop = pickJobsForSlot(activeJobs, combinedSentSet, slot, limit);

  const response: Record<string, any> = {
    ok: true,
    dryRun,
    slot,
    channel: options.channel,
    totalActive,
    selectedCount: selectedTop.length,
    selectedSlugs: selectedTop.map((j) => j.slug),
  };

  // 1. Telegram Channel Broadcast
  if (options.channel === 'all' || options.channel === 'telegram') {
    const tg = getTelegramConfig();
    const digestHtml = formatTelegramDigestHtml(selectedTop, totalActive, slot);

    if (dryRun || !tg.configured || selectedTop.length === 0) {
      response.telegram = {
        configured: tg.configured,
        sent: false,
        channelId: tg.channelId || '@convocatoriaspe',
        reason: !tg.configured
          ? 'Configura TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID en .env.local.'
          : selectedTop.length === 0
            ? 'Sin convocatorias vigentes.'
            : 'Modo vista previa (dryRun=1).',
        previewHtml: digestHtml,
      };
    } else {
      const sendRes = await sendTelegramHtmlMessage(tg.channelId, digestHtml);
      if (sendRes.ok) {
        const nowIso = new Date().toISOString();
        saveSentRecords('telegram_sent_slugs.json', [
          ...selectedTop.map((j) => ({ slug: j.slug, sentAt: nowIso })),
          ...tgSentRecords,
        ]);
      }
      response.telegram = {
        configured: true,
        sent: sendRes.ok,
        channelId: tg.channelId,
        messageId: sendRes.messageId,
        error: sendRes.error,
      };
    }
  }

  // 2. WhatsApp Cloud API (Suscriptores personalizados + copia al admin lista para reenviar al Canal)
  if (options.channel === 'all' || options.channel === 'whatsapp') {
    const wa = getWhatsAppCloudConfig();
    const allSubscribers = loadAlertSubscribers();
    const waSubscribers = allSubscribers.filter((s) => s.channel === 'whatsapp');
    const previewText = formatWhatsAppPlainDigest(selectedTop.slice(0, 5), totalActive, undefined, {
      slot,
      forChannelForward: true,
    });

    if (dryRun || !wa.configured) {
      response.whatsapp = {
        configured: wa.configured,
        sent: 0,
        failed: 0,
        subscribersTotal: waSubscribers.length,
        adminPhoneConfigured: Boolean(wa.adminPhone),
        templateMode: Boolean(wa.templateName),
        reason: !wa.configured
          ? 'Configura WHATSAPP_ACCESS_TOKEN y WHATSAPP_PHONE_NUMBER_ID (Meta Cloud API) en .env.local.'
          : 'Modo vista previa (dryRun=1).',
        previewText,
      };
    } else {
      const { isoDate: todayIso } = getPeruNowParts();
      const sentLog = loadWhatsAppSentLog();
      let sent = 0;
      let skipped = 0;
      let failed = 0;
      const errors: string[] = [];

      // Enviar copia resumen al admin por turno (7 AM, 1 PM, 6 PM) lista para reenviar en 1 toque al Canal de WhatsApp
      if (wa.adminPhone) {
        const adminKey = `admin:${wa.adminPhone}:${todayIso}:${slot}`;
        if (!sentLog[adminKey]) {
          const adminMsg = formatWhatsAppPlainDigest(selectedTop, totalActive, undefined, {
            slot,
            forChannelForward: true,
          });
          const resAdmin = await sendWhatsAppCloudMessage({
            toPhone: wa.adminPhone,
            templateName: wa.templateName || undefined,
            templateLang: wa.templateLang,
            templateBodyParams: wa.templateName
              ? [
                  `${totalActive} plazas vigentes hoy`,
                  selectedTop
                    .slice(0, 3)
                    .map((j, i) => `${i + 1}. ${j.entity_name.slice(0, 40)}: ${j.title.slice(0, 50)}`)
                    .join(' | '),
                  `${SITE_URL}/empleos`,
                ]
              : undefined,
            textBody: adminMsg,
          });
          if (resAdmin.ok) {
            const nowIso = new Date().toISOString();
            sentLog[adminKey] = nowIso;
            saveSentRecords('whatsapp_channel_sent_slugs.json', [
              ...selectedTop.map((j) => ({ slug: j.slug, sentAt: nowIso })),
              ...waSentRecords,
            ]);
            sent++;
          } else {
            failed++;
            if (resAdmin.error) errors.push(`admin: ${resAdmin.error}`);
          }
        }
      }

      // Enviar alertas personalizadas a cada suscriptor WhatsApp (máximo 50 por corrida para respetar rate limits)
      for (const sub of waSubscribers.slice(0, 50)) {
        const phoneKey = `${sub.contact.replace(/[^0-9]/g, '')}:${todayIso}`;
        if (sentLog[phoneKey]) {
          skipped++;
          continue;
        }
        const matched = matchJobsForSubscriber(activeJobs, sub, 3);
        if (matched.length === 0) {
          skipped++;
          continue;
        }

        const msgText = formatWhatsAppPlainDigest(
          matched,
          totalActive,
          `Alertas para *${sub.career}* en *${sub.region}*:`
        );
        const searchUrl = `${SITE_URL}/empleos?${new URLSearchParams({
          ...(sub.region && sub.region !== 'Nacional' ? { region: sub.region } : {}),
        }).toString()}`;

        const sendRes = await sendWhatsAppCloudMessage({
          toPhone: sub.contact,
          templateName: wa.templateName || undefined,
          templateLang: wa.templateLang,
          templateBodyParams: wa.templateName
            ? [
                `${sub.career} (${sub.region})`,
                matched
                  .map((j, i) => `${i + 1}. ${j.entity_name.slice(0, 38)} (${j.salary_text || 'Según bases'})`)
                  .join(' | '),
                searchUrl,
              ]
            : undefined,
          textBody: msgText,
        });

        if (sendRes.ok) {
          sentLog[phoneKey] = new Date().toISOString();
          sent++;
        } else {
          failed++;
          if (sendRes.error && errors.length < 5) errors.push(sendRes.error);
        }

        await new Promise((r) => setTimeout(r, 200));
      }

      saveWhatsAppSentLog(sentLog);

      response.whatsapp = {
        configured: true,
        sent,
        skipped,
        failed,
        subscribersTotal: waSubscribers.length,
        templateMode: Boolean(wa.templateName),
        errors: errors.length > 0 ? errors : undefined,
      };
    }
  }

  return response;
}

