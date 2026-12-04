import type { Metadata } from 'next';
import Link from 'next/link';
import { Globe, DollarSign, ShieldCheck, ArrowRight, FileText, BookOpen, ChevronRight } from 'lucide-react';
import { getInternationalRemoteJobs } from '@/lib/remoteJobs';
import { RemoteJobsClient } from './RemoteJobsClient';
import { AdBannerSlot } from '@/components/AdBannerSlot';
import { SITE_URL } from '@/lib/siteConfig';

export const revalidate = 3600; // Actualización horaria ISR

export const metadata: Metadata = {
  title: 'Trabajo Remoto Internacional desde Perú (En Dólares USD) — 2026',
  description: 'Encuentra vacantes de trabajo remoto internacional abiertas a profesionales de Perú y Latinoamérica. Empleos 100% online en tecnología, diseño, soporte, marketing y finanzas con pago en USD.',
  alternates: {
    canonical: `${SITE_URL}/trabajo-remoto`,
  },
  openGraph: {
    title: 'Trabajo Remoto Internacional desde Perú 2026 | Convocatorias Perú',
    description: 'Ofertas verificadas de empresas internacionales abiertas a talento de Perú y LATAM con sueldos competitivos en dólares.',
    url: `${SITE_URL}/trabajo-remoto`,
    siteName: 'Convocatorias Perú',
    locale: 'es_PE',
    type: 'website',
    images: [`${SITE_URL}/opengraph-image`],
  },
};

export default async function TrabajoRemotoPage() {
  const remoteJobs = await getInternationalRemoteJobs();

  return (
    <div className="min-h-screen bg-[#f7f8fa] dark:bg-[#090e1a] text-slate-900 dark:text-slate-100 pb-20 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-10">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
          <Link href="/" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
            Inicio
          </Link>
          <ChevronRight size={12} className="text-slate-400" />
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            Trabajo Remoto Internacional
          </span>
        </nav>

        {/* Editorial Hero */}
        <header className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 p-6 sm:p-10 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-mono font-bold">
              <Globe size={13} />
              <span>Abierto a Perú &amp; LATAM (UTC-5)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-mono font-semibold">
              <DollarSign size={13} className="text-emerald-700 dark:text-emerald-400" />
              <span>Contratos Globales en USD</span>
            </span>
          </div>

          <div className="max-w-3xl space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-tight">
              Trabajo Remoto Internacional <span className="text-emerald-700 dark:text-emerald-400">desde Perú</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Explora vacantes 100% remotas en empresas tecnológicas, agencias digitales y equipos globales que contratan talento en Latinoamérica y Perú. Filtramos automáticamente ofertas restringidas a EE.UU. o Europa para mostrarte plazas realmente accesibles desde tu ciudad.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/crear-cv-cas"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white text-xs font-bold transition-colors"
            >
              <FileText size={14} />
              <span>Crear CV Profesional en PDF</span>
            </Link>
            <Link
              href="/guias/trabajo-remoto-internacional-desde-peru-dolares"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors"
            >
              <BookOpen size={14} />
              <span>Guía: Cómo cobrar en USD desde Perú</span>
            </Link>
            <Link
              href="/empleos"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              <span>Ver Convocatorias del Estado Perú</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </header>

        <AdBannerSlot type="leaderboard" />

        {/* Interactive Remote Jobs Directory */}
        <RemoteJobsClient initialJobs={remoteJobs} />

        {/* Original Editorial Value Guide for SEO & AdSense */}
        <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
            <ShieldCheck size={15} />
            <span>Recomendaciones para Postulantes desde Perú</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-white">
            ¿Cómo destacar al postular a empresas internacionales desde Perú?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm">
                1. Ventaja horaria UTC-5
              </h3>
              <p>
                Perú comparte huso horario con Nueva York, Miami y Toronto. Destaca en tu postulación tu disponibilidad en tiempo real durante horario laboral de Estados Unidos y Latinoamérica.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm">
                2. CV limpio orientado a logros
              </h3>
              <p>
                A diferencia del CV documentado SERVIR, las empresas extranjeras prefieren 1 a 2 páginas sin foto ni DNI, mostrando resultados medibles, portafolio o GitHub y nivel de inglés real.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm">
                3. Cobros seguros y formalidad
              </h3>
              <p>
                Las compañías globales suelen pagar vía Deel, Remote, Wise o transferencia SWIFT directa a tu banco en Perú. Revisa nuestra guía completa sobre Recibos por Honorarios y SUNAT para servicios al exterior.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

