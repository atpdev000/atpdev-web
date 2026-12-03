import { NextResponse } from 'next/server';
import { runUnifiedBroadcastDigest } from '@/lib/broadcastEngine';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  return !cronSecret && process.env.NODE_ENV !== 'production';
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

  const result = await runUnifiedBroadcastDigest({
    channel: 'telegram',
    dryRun,
    limit,
  });

  return NextResponse.json({
    ok: result.ok,
    dryRun: result.dryRun,
    totalActive: result.totalActive,
    selectedCount: result.selectedCount,
    selectedSlugs: result.selectedSlugs,
    ...result.telegram,
  });
}

export async function GET(request: Request) {
  return handleDigest(request);
}

export async function POST(request: Request) {
  return handleDigest(request);
}
