import { NextResponse } from 'next/server';
import { resolveBroadcastSlot, runUnifiedBroadcastDigest } from '@/lib/broadcastEngine';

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

async function handleBroadcast(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: 'Unauthorized. Valid Bearer CRON_SECRET required.' },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const dryRun = url.searchParams.get('dryRun') === '1' || url.searchParams.get('dryRun') === 'true';
  const rawChannel = (url.searchParams.get('channel') || 'all').toLowerCase();
  const channel: 'all' | 'telegram' | 'whatsapp' =
    rawChannel === 'telegram' || rawChannel === 'whatsapp' ? rawChannel : 'all';
  const limitParam = Number(url.searchParams.get('limit') || 6);
  const limit = Number.isFinite(limitParam) ? Math.min(10, Math.max(1, limitParam)) : 6;
  const slot = resolveBroadcastSlot(url.searchParams.get('slot'));

  const result = await runUnifiedBroadcastDigest({ channel, dryRun, limit, slot });
  return NextResponse.json(result);
}

export async function GET(request: Request) {
  return handleBroadcast(request);
}

export async function POST(request: Request) {
  return handleBroadcast(request);
}

