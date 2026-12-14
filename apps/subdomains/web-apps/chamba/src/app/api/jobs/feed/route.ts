import { NextRequest, NextResponse } from 'next/server';
import {
  getJobPostings,
  isCompetitorUrl,
  cleanEntityDisplayName,
  decodeHtmlEntities,
  type JobPosting,
} from '@atpdev/database';
import { cleanJobTitle } from '@/lib/entityUtils';
import { resolveEntityLogoCandidates } from '@/lib/logoResolver';
import { getPeruTodayIso } from '@/lib/siteConfig';

export interface FeedJobItem {
  id: string;
  slug: string;
  title: string;
  entity_name: string;
  entity_logo?: string;
  logo_candidates: string[];
  entity_verified?: boolean;
  sector_type: string;
  region: string;
  salary_text: string;
  vacancies_count: number;
  education_level: string;
  end_date: string;
  status: string;
  plan_tier?: string;
  apply_url?: string;
  bases_href: string;
  plazas_count: number;
}

function normalizeSearchText(v: string): string {
  return (v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseSalaryNumber(s: string): number {
  const num = (s || '').replace(/[,.]/g, '').match(/\d+/g);
  return num ? Math.max(...num.map(Number)) : 0;
}

function toSlimFeedItem(job: JobPosting): FeedJobItem {
  const cleanEntity =
    cleanEntityDisplayName(job.entity_name) ||
    decodeHtmlEntities(job.entity_name) ||
    job.entity_name;
  const cleanTitle =
    cleanJobTitle(job.title) || decodeHtmlEntities(job.title) || job.title;

  const rawBases =
    job.bases_pdf_url &&
    job.bases_pdf_url.startsWith('http') &&
    !isCompetitorUrl(job.bases_pdf_url)
      ? job.bases_pdf_url
      : job.plazas?.find(
          (p) =>
            p.bases_url &&
            p.bases_url.startsWith('http') &&
            !isCompetitorUrl(p.bases_url) &&
            (p.bases_url.toLowerCase().includes('.pdf') ||
              p.bases_url.includes('drive.google.com') ||
              p.bases_url.includes('docs.google.com'))
        )?.bases_url;

  const isDirectBases = Boolean(
    rawBases &&
      (rawBases.toLowerCase().includes('.pdf') ||
        rawBases.includes('drive.google.com') ||
        rawBases.includes('docs.google.com'))
  );

  const basesHref =
    isDirectBases && rawBases
      ? rawBases
      : `/api/bases-doc/${encodeURIComponent(job.slug)}`;

  return {
    id: job.id || job.slug,
    slug: job.slug,
    title: cleanTitle,
    entity_name: cleanEntity,
    entity_logo: job.entity_logo,
    logo_candidates: resolveEntityLogoCandidates(cleanEntity, job.entity_logo),
    entity_verified: job.entity_verified,
    sector_type: job.sector_type,
    region: job.region,
    salary_text: job.salary_text,
    vacancies_count: job.vacancies_count || 1,
    education_level: job.education_level,
    end_date: job.end_date || '',
    status: job.status,
    plan_tier: job.plan_tier,
    apply_url: job.apply_url,
    bases_href: basesHref,
    plazas_count: job.plazas?.length || 0,
  };
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const mode = sp.get('mode') === 'search' ? 'search' : 'featured';
    const rawOffset = Number.parseInt(sp.get('offset') || '0', 10);
    const rawLimit = Number.parseInt(sp.get('limit') || '6', 10);
    const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
    const limit = Number.isFinite(rawLimit)
      ? Math.min(24, Math.max(1, rawLimit))
      : 6;

    const allJobs = await getJobPostings();
    const todayIso = getPeruTodayIso();

    let list: JobPosting[];

    if (mode === 'featured') {
      list = allJobs
        .filter(
          (j) => j.status === 'Vigente' && (!j.end_date || j.end_date >= todayIso)
        )
        .sort((a, b) => {
          const isPaidA = a.plan_tier === 'vip' || a.plan_tier === 'destacado';
          const isPaidB = b.plan_tier === 'vip' || b.plan_tier === 'destacado';
          if (isPaidA && !isPaidB) return -1;
          if (!isPaidA && isPaidB) return 1;

          const isCmsA =
            a.id?.startsWith('job-cms-') || a.id?.startsWith('job-admin-');
          const isCmsB =
            b.id?.startsWith('job-cms-') || b.id?.startsWith('job-admin-');
          if (isCmsA && !isCmsB) return -1;
          if (!isCmsA && isCmsB) return 1;

          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;

          const dateA = a.created_at || a.start_date || '';
          const dateB = b.created_at || b.start_date || '';
          return dateB.localeCompare(dateA);
        });
    } else {
      const q = (sp.get('q') || '').trim();
      const region = (sp.get('region') || '').trim();
      const regimen = (sp.get('regimen') || '').trim();
      const categoria = (sp.get('categoria') || '').trim();
      const educacion = (sp.get('educacion') || '').trim();
      const sueldo = (sp.get('sueldo') || '').trim();
      const sort = sp.get('sort') || 'ending_soon';
      const hideExpired = sp.get('hide_expired') !== 'false';

      list = allJobs.filter((job) => {
        if (job.status !== 'Vigente') return false;
        if (hideExpired && job.end_date && job.end_date < todayIso) return false;
        if (q) {
          const qLow = normalizeSearchText(q);
          const matchTitle = normalizeSearchText(job.title).includes(qLow);
          const matchEntity = normalizeSearchText(job.entity_name).includes(qLow);
          const matchDesc = normalizeSearchText(job.description).includes(qLow);
          const matchPlazas = Boolean(
            job.plazas &&
              job.plazas.some(
                (p) =>
                  normalizeSearchText(p.title).includes(qLow) ||
                  (p.education && normalizeSearchText(p.education).includes(qLow)) ||
                  (p.cas_code && normalizeSearchText(p.cas_code).includes(qLow))
              )
          );
          if (!matchTitle && !matchEntity && !matchDesc && !matchPlazas) {
            return false;
          }
        }
        if (region) {
          const rLow = normalizeSearchText(region);
          const jobRLow = normalizeSearchText(job.region);
          if (
            !jobRLow.includes(rLow) &&
            !rLow.includes(jobRLow) &&
            !jobRLow.includes('nacional')
          ) {
            return false;
          }
        }
        if (regimen) {
          const regLow = normalizeSearchText(regimen);
          const jobRegLow = normalizeSearchText(job.sector_type);
          if (!jobRegLow.includes(regLow) && !regLow.includes(jobRegLow)) {
            return false;
          }
        }
        if (categoria && job.category.toLowerCase() !== categoria.toLowerCase()) {
          return false;
        }
        if (
          educacion &&
          job.education_level.toLowerCase() !== educacion.toLowerCase()
        ) {
          return false;
        }
        if (sueldo) {
          const val = job.salary_max || parseSalaryNumber(job.salary_text);
          if (sueldo === '1000-3000' && (val < 1000 || val > 3000)) return false;
          if (sueldo === '3000-6000' && (val < 3000 || val > 6000)) return false;
          if (sueldo === '6000-15000' && val < 6000) return false;
        }
        return true;
      });

      list.sort((a, b) => {
        if (sort === 'ending_soon') {
          const aExpired = a.end_date && a.end_date < todayIso;
          const bExpired = b.end_date && b.end_date < todayIso;
          if (aExpired && !bExpired) return 1;
          if (!aExpired && bExpired) return -1;
          const isCmsA =
            a.id?.startsWith('job-cms-') || a.id?.startsWith('job-admin-');
          const isCmsB =
            b.id?.startsWith('job-cms-') || b.id?.startsWith('job-admin-');
          if (isCmsA && !isCmsB) return -1;
          if (!isCmsA && isCmsB) return 1;
          return (a.end_date || '9999').localeCompare(b.end_date || '9999');
        }
        if (sort === 'recent') {
          const dateA = a.created_at || a.start_date || '';
          const dateB = b.created_at || b.start_date || '';
          return dateB.localeCompare(dateA);
        }
        if (sort === 'vacancies_desc') {
          return (b.vacancies_count || 1) - (a.vacancies_count || 1);
        }
        if (sort === 'salary_desc') {
          return (
            (b.salary_max || parseSalaryNumber(b.salary_text)) -
            (a.salary_max || parseSalaryNumber(a.salary_text))
          );
        }
        return 0;
      });
    }

    const total = list.length;
    const slice = list.slice(offset, offset + limit).map(toSlimFeedItem);
    const nextOffset = offset + slice.length;

    return NextResponse.json(
      {
        items: slice,
        total,
        offset,
        nextOffset,
        hasMore: nextOffset < total,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
        },
      }
    );
  } catch (err) {
    console.error('Error in /api/jobs/feed:', err);
    return NextResponse.json(
      { error: 'No se pudieron cargar más convocatorias' },
      { status: 500 }
    );
  }
}

