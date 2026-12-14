import { NextResponse } from 'next/server';
import { getJobPostings } from '@atpdev/database';
import { getPeruTodayIso } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const startedAt = Date.now();
  try {
    const jobs = await getJobPostings();
    const todayIso = getPeruTodayIso();
    const activeJobs = jobs.filter(
      (j) => j.status === 'Vigente' && (!j.end_date || j.end_date.trim() >= todayIso)
    );
    const withRealDocs = activeJobs.filter(
      (j) =>
        Array.isArray(j.official_documents) &&
        j.official_documents.some((d) => d?.url && !d.url.toLowerCase().includes('gob.pe/busquedas'))
    ).length;

    const mem = process.memoryUsage();
    return NextResponse.json(
      {
        status: 'ok',
        service: 'chamba-pro',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
        responseMs: Date.now() - startedAt,
        catalog: {
          totalLoaded: jobs.length,
          activeJobs: activeJobs.length,
          withRealOfficialDocs: withRealDocs,
        },
        memoryMb: {
          rss: Math.round(mem.rss / 1024 / 1024),
          heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'chamba-pro',
        timestamp: new Date().toISOString(),
        error: err?.message || 'Health check error',
      },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }
}

