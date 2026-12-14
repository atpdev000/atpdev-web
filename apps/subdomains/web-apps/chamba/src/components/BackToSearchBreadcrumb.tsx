'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';

interface BackToSearchBreadcrumbProps {
  jobTitle: string;
}

const LAST_SEARCH_KEY = 'chamba_last_search_qs';
const FROM_JOB_DETAIL_KEY = 'chamba_from_job_detail';

export function BackToSearchBreadcrumb({ jobTitle }: BackToSearchBreadcrumbProps) {
  const [savedQs, setSavedQs] = useState<string | null>(null);
  const [summaryLabel, setSummaryLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(FROM_JOB_DETAIL_KEY, '1');
      const qs = sessionStorage.getItem(LAST_SEARCH_KEY);
      if (qs) {
        setSavedQs(qs);
        const sp = new URLSearchParams(qs);
        const parts = [sp.get('q'), sp.get('region'), sp.get('regimen'), sp.get('categoria')]
          .filter(Boolean)
          .slice(0, 2) as string[];
        if (parts.length > 0) {
          setSummaryLabel(parts.join(' · '));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const backHref = savedQs ? `/empleos?${savedQs}` : '/empleos';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Ruta de navegación" className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 min-w-0">
        <Link href="/" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors shrink-0">
          Inicio
        </Link>
        <ChevronRight size={12} className="shrink-0" />
        <Link href={backHref} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors shrink-0">
          Convocatorias
        </Link>
        <ChevronRight size={12} className="shrink-0" />
        <span className="text-slate-800 dark:text-slate-200 truncate max-w-[220px] sm:max-w-[380px] font-semibold">
          {jobTitle}
        </span>
      </nav>

      {savedQs && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-2xs shrink-0"
        >
          <ArrowLeft size={13} className="text-emerald-700 dark:text-emerald-400" />
          <span>
            Volver a resultados{summaryLabel ? `: ${summaryLabel}` : ''}
          </span>
        </Link>
      )}
    </div>
  );
}

