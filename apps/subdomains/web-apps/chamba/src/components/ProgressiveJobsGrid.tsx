'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Users,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  Star,
  Calendar,
  CircleDollarSign,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import { EntityLogo } from '@/components/EntityLogo';
import { JobCountdownClock } from '@/components/JobCountdownClock';
import { SaveJobButton } from '@/components/SaveJobButton';
import { ShareJobButton } from '@/components/ShareJobButton';
import type { FeedJobItem } from '@/app/api/jobs/feed/route';

type UrgencyTier = 'urgent' | 'soon' | 'active' | 'closed';

function getJobUrgencyTier(endDate?: string, status?: string): UrgencyTier {
  if (status === 'Finalizado' || status === 'Concluida') return 'closed';
  if (!endDate) return 'active';
  const clean = endDate.trim();
  let y = 0;
  let m = 0;
  let d = 0;
  const sep = clean.includes('-') ? '-' : clean.includes('/') ? '/' : '';
  if (sep) {
    const parts = clean.split(sep).map(Number);
    if (parts.length >= 3) {
      if (parts[0] > 1000) [y, m, d] = parts;
      else [d, m, y] = parts;
    }
  }
  if (!y || !m || !d) return 'active';

  const peruNow = new Date(Date.now() - 5 * 3600 * 1000);
  const todayUtc = Date.UTC(
    peruNow.getUTCFullYear(),
    peruNow.getUTCMonth(),
    peruNow.getUTCDate()
  );
  const diffDays = Math.floor((Date.UTC(y, m - 1, d) - todayUtc) / 86400000);

  if (diffDays < 0) return 'closed';
  if (diffDays === 0) return 'urgent';
  if (diffDays <= 2) return 'soon';
  return 'active';
}

const URGENCY_STYLES: Record<
  UrgencyTier,
  {
    topBar: string;
    cardSurface: string;
    closePill: string;
    closeIcon: string;
    closePrefix: string;
    ctaButton: string;
  }
> = {
  urgent: {
    topBar: 'from-rose-600 via-red-500 to-rose-400',
    cardSurface:
      'bg-gradient-to-br from-rose-50 via-white to-white dark:from-rose-950/40 dark:via-[#111827] dark:to-[#111827] border-rose-200 dark:border-rose-800/60 hover:border-rose-400 dark:hover:border-rose-500/70 hover:shadow-[0_12px_30px_-14px_rgba(225,29,72,0.28)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.65)]',
    closePill:
      'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/70 text-rose-800 dark:text-rose-300',
    closeIcon: 'text-rose-600 dark:text-rose-400',
    closePrefix: 'Cierra hoy',
    ctaButton: 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 border-transparent dark:border-rose-500/40',
  },
  soon: {
    topBar: 'from-amber-500 via-orange-400 to-amber-300',
    cardSurface:
      'bg-gradient-to-br from-amber-50 via-white to-white dark:from-amber-950/35 dark:via-[#111827] dark:to-[#111827] border-amber-200 dark:border-amber-800/55 hover:border-amber-400 dark:hover:border-amber-500/65 hover:shadow-[0_12px_30px_-14px_rgba(217,119,6,0.25)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.65)]',
    closePill:
      'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800/70 text-amber-900 dark:text-amber-300',
    closeIcon: 'text-amber-600 dark:text-amber-400',
    closePrefix: 'Cierre pronto',
    ctaButton: 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500 border-transparent dark:border-amber-500/40',
  },
  active: {
    topBar: 'from-emerald-600 via-emerald-500 to-teal-400',
    cardSurface:
      'bg-gradient-to-br from-emerald-50/70 via-white to-white dark:from-emerald-950/30 dark:via-[#111827] dark:to-[#111827] border-slate-200 dark:border-white/10 hover:border-emerald-600/55 dark:hover:border-emerald-500/50 hover:shadow-[0_10px_28px_-14px_rgba(5,150,105,0.2)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.6)]',
    closePill:
      'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300',
    closeIcon: 'text-emerald-700 dark:text-emerald-400',
    closePrefix: 'Cierre',
    ctaButton: 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border-transparent dark:border-emerald-500/40',
  },
  closed: {
    topBar: 'from-slate-400 to-slate-300 dark:from-slate-700 dark:to-slate-600',
    cardSurface: 'bg-white dark:bg-[#111827] border-slate-200 dark:border-white/8',
    closePill:
      'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300',
    closeIcon: 'text-slate-500 dark:text-slate-400',
    closePrefix: 'Cerrada',
    ctaButton: 'bg-slate-600 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 border-transparent',
  },
};

const ES_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function formatHumanDate(raw?: string): string {
  if (!raw) return 'Según bases';
  const clean = raw.trim();
  const sep = clean.includes('-') ? '-' : clean.includes('/') ? '/' : '';
  if (sep) {
    const parts = clean.split(sep).map(Number);
    if (parts.length >= 3) {
      const [y, m, d] = parts[0] > 1000 ? parts : [parts[2], parts[1], parts[0]];
      if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${d} ${ES_MONTHS[m - 1]} ${y}`;
      }
    }
  }
  return clean;
}

function formatCompactSalary(raw?: string): string {
  if (!raw) return 'Según bases';
  const cleaned = raw.trim();
  if (/seg[uú]n|convenir|por definir|no especific/i.test(cleaned)) {
    return 'Según bases';
  }
  return cleaned
    .replace(/^Entre\s+/i, '')
    .replace(/\s+y\s+/i, ' – ')
    .replace(/\s+Soles$/i, '')
    .replace(/\s+mensual(es)?$/i, '')
    .replace(/S\/\.\s*/gi, 'S/ ')
    .replace(/–\s*S\/\s*/g, '– ')
    .trim();
}

function ProgressiveJobCard({ job }: { job: FeedJobItem }) {
  const isPaidFeatured = job.plan_tier === 'destacado' || job.plan_tier === 'vip';
  const uStyle = URGENCY_STYLES[getJobUrgencyTier(job.end_date, job.status)];
  const regimeBadgeClass =
    job.sector_type === 'CAS 1057'
      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
      : job.sector_type === 'D.L. 728'
      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

  return (
    <article
      className={`rounded-2xl overflow-hidden p-5 flex flex-col justify-between gap-4 relative group transition-all border ${
        isPaidFeatured
          ? 'bg-gradient-to-br from-amber-50 via-white to-white dark:from-amber-950/40 dark:via-[#111827] dark:to-[#111827] border-amber-300 dark:border-amber-600/55 shadow-[0_8px_24px_-12px_rgba(180,83,9,0.2)]'
          : uStyle.cardSurface
      }`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${
          isPaidFeatured ? 'from-amber-500 via-yellow-400 to-amber-500' : uStyle.topBar
        }`}
      />
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/empleos/${job.slug}`}
            className="flex items-center gap-3 min-w-0 flex-1 group/entity"
            aria-label={`Convocatoria de empleo ${job.title} en ${job.entity_name}`}
          >
            <EntityLogo
              entityName={job.entity_name}
              logoUrl={job.entity_logo}
              candidates={job.logo_candidates}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover/entity:text-emerald-700 dark:group-hover/entity:text-emerald-400 transition-colors truncate">
                  {job.entity_name}
                </span>
                {job.entity_verified && (
                  <ShieldCheck
                    size={13}
                    className="text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-label="Entidad verificada"
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${regimeBadgeClass}`}
                >
                  {job.sector_type}
                </span>
                <JobCountdownClock endDate={job.end_date} status={job.status} size="chip" />
                {isPaidFeatured && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40">
                    <Star size={10} className="fill-current" />
                    <span>{job.plan_tier === 'vip' ? 'VIP' : 'Destacada'}</span>
                  </span>
                )}
              </div>
            </div>
          </Link>

          <SaveJobButton
            variant="icon"
            job={{
              slug: job.slug,
              title: job.title,
              entity_name: job.entity_name,
              entity_logo: job.logo_candidates[0] || job.entity_logo,
              region: job.region,
              sector_type: job.sector_type,
              salary_text: job.salary_text,
              end_date: job.end_date,
              apply_url: job.apply_url,
              bases_pdf_url: job.bases_href,
            }}
          />
        </div>

        <Link
          href={`/empleos/${job.slug}`}
          className="block"
          aria-label={`Ver convocatoria para ${job.title}`}
        >
          <h3 className="font-display font-bold text-[16px] sm:text-[17px] text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
            {job.title}
          </h3>
        </Link>

        <div className="flex items-center gap-1.5 text-xs">
          <Calendar size={13} className={`${uStyle.closeIcon} shrink-0`} />
          <span className="text-slate-600 dark:text-slate-400">
            <strong className="font-semibold text-slate-800 dark:text-slate-200">{uStyle.closePrefix}:</strong>{' '}
            <span className="font-mono-num">{formatHumanDate(job.end_date)}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] px-3 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <CircleDollarSign size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Sueldo</span>
            </div>
            <p
              className="mt-0.5 text-[13px] font-bold font-mono-num text-slate-900 dark:text-white truncate"
              title={job.salary_text}
            >
              {formatCompactSalary(job.salary_text)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] px-3 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <MapPin size={12} className="text-slate-400 shrink-0" />
              <span>Departamento</span>
            </div>
            <p
              className="mt-0.5 text-[13px] font-bold text-slate-900 dark:text-white truncate"
              title={job.region}
            >
              {job.region}
            </p>
          </div>

          <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] px-3 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <Users size={12} className="text-slate-400 shrink-0" />
              <span>Vacantes</span>
            </div>
            <p className="mt-0.5 text-[13px] font-bold font-mono-num text-slate-900 dark:text-white truncate">
              {job.vacancies_count || 1}
              {job.plazas_count > 1 ? (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1">
                  · {job.plazas_count} perfiles
                </span>
              ) : null}
            </p>
          </div>

          <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] px-3 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <GraduationCap size={12} className="text-slate-400 shrink-0" />
              <span>Nivel</span>
            </div>
            <p
              className="mt-0.5 text-[13px] font-bold text-slate-900 dark:text-white truncate"
              title={job.education_level}
            >
              {job.education_level || 'Según bases'}
            </p>
          </div>
        </div>
      </div>

      <div className="pt-1 flex items-center gap-2">
        <Link
          href={`/empleos/${job.slug}`}
          className={`flex-1 py-2.5 px-4 rounded-xl border text-white font-bold text-xs sm:text-[13px] transition-colors inline-flex items-center justify-center gap-1.5 group/btn shadow-xs ${uStyle.ctaButton}`}
          aria-label={`Ver detalles, bases y requisitos de ${job.title}`}
        >
          <span>Más información</span>
          <ArrowRight
            size={14}
            className="group-hover/btn:translate-x-0.5 transition-transform"
          />
        </Link>

        <ShareJobButton
          slug={job.slug}
          title={job.title}
          entityName={job.entity_name}
          salaryText={formatCompactSalary(job.salary_text)}
        />
      </div>
    </article>
  );
}

interface ProgressiveJobsGridProps {
  mode: 'featured' | 'search';
  initialOffset: number;
  batchSize?: number;
  totalAvailable: number;
  gridColsClass?: string;
  queryParams?: Record<string, string>;
  exploreAllHref?: string;
}

export function ProgressiveJobsGrid({
  mode,
  initialOffset,
  batchSize = 6,
  totalAvailable,
  gridColsClass = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  queryParams,
  exploreAllHref,
}: ProgressiveJobsGridProps) {
  const [extraJobs, setExtraJobs] = useState<FeedJobItem[]>([]);
  const [offset, setOffset] = useState(initialOffset);
  const [hasMore, setHasMore] = useState(initialOffset < totalAvailable);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filterKey = JSON.stringify({ mode, initialOffset, totalAvailable, queryParams });

  useEffect(() => {
    setExtraJobs([]);
    setOffset(initialOffset);
    setHasMore(initialOffset < totalAvailable);
    setError(null);
  }, [filterKey, initialOffset, totalAvailable]);

  const handleLoadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      sp.set('mode', mode);
      sp.set('offset', String(offset));
      sp.set('limit', String(batchSize));
      if (queryParams) {
        for (const [k, v] of Object.entries(queryParams)) {
          if (v) sp.set(k, v);
        }
      }
      const res = await fetch(`/api/jobs/feed?${sp.toString()}`);
      if (!res.ok) throw new Error('Error de red al cargar más convocatorias');
      const data = await res.json();
      const incoming: FeedJobItem[] = Array.isArray(data.items) ? data.items : [];
      setExtraJobs((prev) => {
        const seen = new Set(prev.map((j) => j.slug));
        const unique = incoming.filter((j) => !seen.has(j.slug));
        return [...prev, ...unique];
      });
      setOffset(typeof data.nextOffset === 'number' ? data.nextOffset : offset + incoming.length);
      setHasMore(Boolean(data.hasMore) && incoming.length > 0);
    } catch {
      setError('No se pudo cargar el siguiente lote. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const shownCount = initialOffset + extraJobs.length;
  const remainingCount = Math.max(0, totalAvailable - shownCount);
  const nextBatch = Math.min(batchSize, remainingCount);

  return (
    <>
      {extraJobs.length > 0 && (
        <div className={`grid ${gridColsClass} gap-5 mt-5`}>
          {extraJobs.map((job) => (
            <ProgressiveJobCard key={job.id || job.slug} job={job} />
          ))}
        </div>
      )}

      {(hasMore || exploreAllHref) && (
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          {hasMore && (
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-emerald-50 dark:bg-[#111827] dark:hover:bg-emerald-950/40 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500/60 text-slate-900 dark:text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin text-emerald-600 dark:text-emerald-400" />
                  <span>Cargando convocatorias...</span>
                </>
              ) : (
                <>
                  <ChevronDown size={16} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Cargar {nextBatch} convocatorias más</span>
                  <span className="font-mono-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    ({shownCount.toLocaleString('es-PE')} / {totalAvailable.toLocaleString('es-PE')})
                  </span>
                </>
              )}
            </button>
          )}

          {exploreAllHref && (
            <Link
              href={exploreAllHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <span>Abrir buscador completo</span>
              <ArrowRight size={15} />
            </Link>
          )}
        </div>
      )}

      {error && (
        <p className="text-center text-xs text-rose-600 dark:text-rose-400 mt-2 font-medium">
          {error}
        </p>
      )}
    </>
  );
}

