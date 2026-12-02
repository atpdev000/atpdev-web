import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface RegionesGridProps {
  regionCounts?: Record<string, number>;
}

const REGIONES = [
  { key: 'lima', slug: 'lima', label: 'Lima y Callao' },
  { key: 'arequipa', slug: 'arequipa', label: 'Arequipa' },
  { key: 'cusco', slug: 'cusco', label: 'Cusco' },
  { key: 'la-libertad', slug: 'la-libertad', label: 'La Libertad' },
  { key: 'piura', slug: 'piura', label: 'Piura' },
  { key: 'junin', slug: 'junin', label: 'Junín' },
  { key: 'puno', slug: 'puno', label: 'Puno' },
  { key: 'lambayeque', slug: 'lambayeque', label: 'Lambayeque' },
  { key: 'ancash', slug: 'ancash', label: 'Áncash' },
  { key: 'remoto', slug: 'remoto', label: 'Nacional / Remoto' },
];

export function RegionesGrid({ regionCounts }: RegionesGridProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/8">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
            Convocatorias por región
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explora vacantes activas en gobiernos regionales, municipalidades y sedes descentralizadas.
          </p>
        </div>
        <Link
          href="/empleos"
          className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 self-start sm:self-auto font-semibold shrink-0"
        >
          <span>Ver las 25 regiones</span>
          <ChevronRight size={15} />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {REGIONES.map((reg) => {
          const liveCount = regionCounts?.[reg.key];
          return (
            <Link
              key={reg.key}
              href={`/empleos/en/${reg.slug}`}
              className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 hover:border-emerald-600/50 dark:hover:border-emerald-500/40 transition-colors group flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors block truncate">
                  {reg.label}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num block mt-0.5">
                  {typeof liveCount === 'number'
                    ? `${liveCount} ${liveCount === 1 ? 'plaza' : 'plazas'}`
                    : 'Ver vigentes'}
                </span>
              </div>
              <ChevronRight
                size={15}
                className="text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
