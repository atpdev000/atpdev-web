import { NextResponse } from 'next/server';
import { runFullJobScraper } from '@atpdev/database';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function isLoopbackDirectRequest(request: Request): boolean {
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

function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  if (isLoopbackDirectRequest(request)) {
    return true;
  }
  return !cronSecret && process.env.NODE_ENV !== 'production';
}

async function handleScrape() {
  console.log('⚡ API Cron: Ejecutando scraper de empleos y purga automática en vivo...');
  const result = await runFullJobScraper({ forceRefresh: true });
  return NextResponse.json({
    success: result.success,
    source: result.source,
    engineUsed: result.engineUsed,
    count: result.count,
    activeCount: result.activeCount ?? result.count,
    prunedCount: result.prunedCount ?? 0,
    submissionsPruned: result.submissionsPruned ?? 0,
    supabasePruned: result.supabasePruned ?? 0,
    cdCount: result.cdCount ?? 0,
    servirCount: result.servirCount ?? 0,
    servirStatus: result.servirStatus ?? 'cached',
    scrapedAt: result.scrapedAt,
    error: result.error,
  });
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: 'Unauthorized. Valid Bearer CRON_SECRET or local loopback required.' },
      { status: 401 }
    );
  }
  return handleScrape();
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: 'Unauthorized. Valid Bearer CRON_SECRET or local loopback required.' },
      { status: 401 }
    );
  }
  return handleScrape();
}
