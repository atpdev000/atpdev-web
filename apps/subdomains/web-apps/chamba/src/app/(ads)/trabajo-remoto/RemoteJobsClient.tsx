'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Globe,
  ExternalLink,
  DollarSign,
  Briefcase,
  Clock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { RemoteJobItem } from '@/lib/remoteJobs';

const CATEGORIES = [
  'Todas',
  'Desarrollo & TI',
  'Diseño & Producto',
  'Marketing & Ventas',
  'Soporte & Operaciones',
  'Finanzas & Legal',
  'Otros Remotos',
];

function formatRelativeDate(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Reciente';
  const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
  if (diffDays === 0) return 'Publicado hoy';
  if (diffDays === 1) return 'Hace 1 día';
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return new Date(ts).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
}

export function RemoteJobsClient({ initialJobs }: { initialJobs: RemoteJobItem[] }) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [onlyWithSalary, setOnlyWithSalary] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialJobs.filter((job) => {
      if (selectedCategory !== 'Todas' && job.category !== selectedCategory) return false;
      if (onlyWithSalary && job.salary.toLowerCase().includes('según perfil')) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.category.toLowerCase().includes(q) ||
        job.region.toLowerCase().includes(q) ||
        job.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [initialJobs, query, selectedCategory, onlyWithSalary]);

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar puesto remoto, empresa o tecnología (ej. React, Diseño, Soporte, Python)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyWithSalary((v) => !v)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              onlyWithSalary
                ? 'bg-emerald-700 text-white border-emerald-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500/50'
            }`}
          >
            <DollarSign size={14} />
            <span>Solo con salario USD publicado</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'Todas'
                ? initialJobs.length
                : initialJobs.filter((j) => j.category === cat).length;
            if (cat !== 'Todas' && count === 0) return null;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer border ${
                  active
                    ? 'bg-emerald-700 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500/50'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    active
                      ? 'bg-black/25 text-white'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 px-1">
        <span>
          Mostrando <strong className="text-slate-900 dark:text-white">{filtered.length}</strong>{' '}
          vacantes remotas abiertas a postulantes desde Perú y LATAM
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
          <CheckCircle2 size={13} />
          <span>Actualización automática cada hora</span>
        </span>
      </div>

      {/* Job Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 text-center space-y-3">
          <Globe size={34} className="mx-auto text-slate-400" />
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            No encontramos vacantes remotas con esos filtros
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Prueba quitando el filtro de salario o buscando otra especialidad técnica o administrativa.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('Todas');
              setOnlyWithSalary(false);
            }}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
          >
            Mostrar todas las vacantes remotas
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((job) => {
            const hasExplicitSalary = !job.salary.toLowerCase().includes('según perfil');
            return (
              <article
                key={job.id}
                className="rounded-2xl p-5 flex flex-col justify-between gap-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 hover:border-emerald-600/50 dark:hover:border-emerald-500/40 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  {/* Top Row: Company Logo + Global Badge */}
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center p-1.5 overflow-hidden shrink-0">
                      {job.companyLogo ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={job.companyLogo}
                          alt={job.company}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      ) : (
                        <span className="text-xs font-black font-display text-emerald-700 dark:text-emerald-400">
                          {job.company.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {job.company}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
                          <Globe size={10} />
                          <span>100% Remoto</span>
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {job.category}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Role Title */}
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug line-clamp-2">
                    {job.title}
                  </h3>

                  {/* Salary + Modality */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold ${
                        hasExplicitSalary
                          ? 'salary-pill'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {job.salary}
                    </span>
                  </div>

                  {/* Excerpt */}
                  {job.excerpt && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {job.excerpt}...
                    </p>
                  )}

                  {/* Meta Info */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 truncate max-w-full">
                      <Sparkles size={11} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate">{job.region}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase size={11} className="text-slate-400 shrink-0" />
                      <span>{job.jobType}</span>
                    </span>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-3.5 border-t border-slate-100 dark:border-white/8 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono-num text-slate-600 dark:text-slate-400">
                    <Clock size={11} className="text-slate-400" />
                    <span>{formatRelativeDate(job.publishedAt)}</span>
                  </span>

                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white font-bold text-xs transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Postular</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

