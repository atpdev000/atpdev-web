import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, BookmarkCheck } from 'lucide-react';
import { MisPostulacionesClient } from '@/components/MisPostulacionesClient';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Mis Postulaciones y Checklist CAS — Convocatorias Perú',
  description:
    'Organiza tus convocatorias guardadas del Estado Peruano, lleva tu checklist de documentos CAS, anota recordatorios en Google Calendar y evalúa tu CV.',
  alternates: {
    canonical: `${SITE_URL}/mis-postulaciones`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function MisPostulacionesPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <nav className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
          Inicio
        </Link>
        <ChevronRight size={12} />
        <span className="text-slate-900 dark:text-slate-200 font-semibold">Mis Postulaciones</span>
      </nav>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold">
          <BookmarkCheck size={14} />
          <span>Panel Personal del Postulante (Guardado en tu navegador)</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white">
          Mis Postulaciones y Checklist CAS
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Controla las plazas que te interesan, marca tu avance de documentos (Bases, Anexos, CV documentado) y agenda recordatorios en Google Calendar para no perder ninguna fecha límite.
        </p>
      </div>

      <MisPostulacionesClient />
    </div>
  );
}

