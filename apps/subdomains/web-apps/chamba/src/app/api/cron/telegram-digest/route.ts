import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { getJobPostings, getSubdomainConfig, type JobPosting } from '@atpdev/database';
import { SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface SentSlugRecord {
  slug: string;
  sentAt: string;
}

function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  return !cronSecret && process.env.NODE_ENV !== 'production';
}

function getSentLogFilePath(): string {
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, 'packages/database/src/telegram_sent_slugs.json'),
    path.resolve(cwd, '../packages/database/src/telegram_sent_slugs.json'),
    path.resolve(cwd, '../../packages/database/src/telegram_sent_slugs.json'),
    path.resolve(cwd, '../../../packages/database/src/telegram_sent_slugs.json'),
    path.resolve(cwd, '../../../../packages/database/src/telegram_sent_slugs.json'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  for (const c of candidates) {
    if (fs.existsSync(path.dirname(c))) return c;
  }
  return path.resolve(cwd, 'telegram_sent_slugs.json');
}

function loadSentRecords(filePath: string): SentSlugRecord[] {
  try {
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

function saveSentRecords(filePath: string, records: SentSlugRecord[]): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseSalaryValue(job: JobPosting): number {
  if (job.salary_max && job.salary_max > 0) return job.salary_max;
  if (job.salary_min && job.salary_min > 0) return job.salary_min;
  const match = (job.salary_text || '').replace(/,/g, '').match(/\d{3,5}/);
  return match ? parseInt(match[0], 10) : 0;
}

function pickTopDailyJobs(allJobs: JobPosting[], alreadySent: Set<string>, limit = 6): JobPosting[] {
  const todayIso = new Date().toISOString().split('T')[0];

  const active = allJobs.filter((j) => {
    if (!j || !j.slug || !j.title || !j.entity_name) return false;
    if (j.status !== 'Vigente') return false;
    const end = (j.end_date || '').trim().slice(0, 10);
    if (end && /^\d{4}-\d{2}-\d{2}$/.test(end) && end < todayIso) return false;
    return true;
  });

  const freshCandidates = active.filter((j) => !alreadySent.has(j.slug));
  const pool = freshCandidates.length >= 3 ? freshCandidates : active;

  return [...pool]
    .sort((a, b) => {
      const scoreA =
        (a.featured ? 40 : 0) +
        (a.entity_verified ? 15 : 0) +
        Math.min(40, Math.round(parseSalaryValue(a) / 250)) +
        Math.min(25, (a.vacancies_count || 1) * 2);
      const scoreB =
        (b.featured ? 40 : 0) +
        (b.entity_verified ? 15 : 0) +
        Math.min(40, Math.round(parseSalaryValue(b) / 250)) +
        Math.min(25, (b.vacancies_count || 1) * 2);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (b.created_at || b.start_date || '').localeCompare(a.created_at || a.start_date || '');
    })
    .slice(0, limit);
}

function formatTelegramDigestHtml(jobs: JobPosting[], totalActive: number): string {
  const todayFormatted = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Lima',
  });

  const lines: string[] = [
    `📢 <b>CHAMBA PRO — TOP CONVOCATORIAS VIGENTES (${escapeHtml(todayFormatted)})</b>`,
    `🇵🇪 Hay <b>${totalActive} convocatorias activas</b> hoy en el Estado y sector privado.`,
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
    `🔎 <b>Explora las ${totalActive} convocatorias y evalúa tu CV gratis:</b>`,
    `${SITE_URL}/empleos`
  );

  return lines.join('\n');
}

async function handleDigest(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: 'Unauthorized. Valid Bearer CRON_SECRET required.' },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const dryRun = url.searchParams.get('dryRun') === '1' || url.searchParams.get('dryRun') === 'true';
  const limitParam = Number(url.searchParams.get('limit') || 6);
  const limit = Number.isFinite(limitParam) ? Math.min(10, Math.max(1, limitParam)) : 6;

  const allJobs = await getJobPostings();
  const todayIso = new Date().toISOString().split('T')[0];
  const totalActive = allJobs.filter(
    (j) => j.status === 'Vigente' && (!j.end_date || j.end_date >= todayIso)
  ).length;

  const logPath = getSentLogFilePath();
  const sentRecords = loadSentRecords(logPath);
  const sentSet = new Set(sentRecords.map((r) => r.slug));

  const selected = pickTopDailyJobs(allJobs, sentSet, limit);
  if (selected.length === 0) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: 'No hay convocatorias vigentes disponibles para difundir.',
      totalActive,
    });
  }

  const digestHtml = formatTelegramDigestHtml(selected, totalActive);

  const cfg = getSubdomainConfig('chamba') as any;
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || cfg?.modules?.telegram_bot_token || '').trim();
  const rawChannel = (
    process.env.TELEGRAM_CHANNEL_ID ||
    cfg?.modules?.telegram_channel_id ||
    cfg?.modules?.telegram_url ||
    ''
  ).trim();
  const channelId = rawChannel.startsWith('https://t.me/')
    ? `@${rawChannel.replace(/^https:\/\/t\.me\//, '').split('/')[0]}`
    : rawChannel;

  if (dryRun || !botToken || !channelId) {
    return NextResponse.json({
      ok: true,
      dryRun: true,
      sent: false,
      configured: Boolean(botToken && channelId),
      reason: !botToken
        ? 'Configura TELEGRAM_BOT_TOKEN y TELEGRAM_CHANNEL_ID en .env.local para activar el envío automático.'
        : 'Modo vista previa (dryRun=1).',
      channelId: channelId || '@chambapro_peru',
      totalActive,
      selectedCount: selected.length,
      selectedSlugs: selected.map((j) => j.slug),
      previewHtml: digestHtml,
    });
  }

  const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: channelId,
      text: digestHtml,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(15000),
  });

  const tgData = await tgRes.json().catch(() => ({}));
  if (!tgRes.ok || !tgData.ok) {
    return NextResponse.json(
      {
        ok: false,
        sent: false,
        error: tgData.description || `Telegram API HTTP ${tgRes.status}`,
        channelId,
      },
      { status: 502 }
    );
  }

  const nowIso = new Date().toISOString();
  const updatedRecords: SentSlugRecord[] = [
    ...selected.map((j) => ({ slug: j.slug, sentAt: nowIso })),
    ...sentRecords,
  ].slice(0, 300);
  saveSentRecords(logPath, updatedRecords);

  return NextResponse.json({
    ok: true,
    sent: true,
    channelId,
    messageId: tgData.result?.message_id,
    totalActive,
    selectedCount: selected.length,
    selectedSlugs: selected.map((j) => j.slug),
  });
}

export async function GET(request: Request) {
  return handleDigest(request);
}

export async function POST(request: Request) {
  return handleDigest(request);
}

