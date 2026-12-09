import type { Metadata } from "next";
import Link from "next/link";
import { getJobPostings, getSubdomainConfig } from "@atpdev/database";
import { JobSearchHero } from "@/components/JobSearchHero";
import { JobCard } from "@/components/JobCard";
import { ProgressiveJobsGrid } from "@/components/ProgressiveJobsGrid";
import { RegionesGrid } from "@/components/RegionesGrid";
import WhatsAppSubscribeWidget from "@/components/WhatsAppSubscribeWidget";
import { AdBannerSlot } from "@/components/AdBannerSlot";
import { AdLateralRail } from "@/components/AdLateralRail";
import {
  ShieldCheck,
  ArrowRight,
  Calculator,
  HelpCircle,
  FileText,
  UserCheck,
  FileSpreadsheet,
  Scale,
  Clock,
  FileCheck2,
  BookmarkCheck,
  ChevronDown,
  Globe,
} from "lucide-react";
import { SITE_URL, getPeruYear } from "@/lib/siteConfig";
import { getAllGuias } from "@/data/guias";

export async function generateMetadata(): Promise<Metadata> {
  const year = getPeruYear();
  const title = `ConvocatoriasPE — Convocatorias Perú CAS ${year} y Empleos del Estado`;
  const description = `ConvocatoriasPE: convocatorias de trabajo en Perú ${year} — plazas CAS 1057, D.L. 728, sector privado y empleo remoto internacional. Bases oficiales PDF, requisitos y sueldos.`;

  return {
    title: {
      absolute: title,
    },
    description,
    alternates: {
      canonical: SITE_URL,
    },
    openGraph: {
      title,
      description,
      url: SITE_URL,
      siteName: "ConvocatoriasPE",
      locale: "es_PE",
      type: "website",
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}

export const revalidate = 300; // Cache ISR 5 min para TTFB ultrarrápido y convocatorias frescas

function normalizeRegionText(value: string): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default async function HomePage() {
  const [jobs, config] = await Promise.all([
    getJobPostings(),
    getSubdomainConfig("chamba"),
  ]);
  const todayIso = new Date().toISOString().split("T")[0];

  const activeJobs = jobs.filter(
    (j) => j.status === "Vigente" && (!j.end_date || j.end_date >= todayIso)
  );

  // Priorizar destacadas / pagadas y recién publicadas en el CMS
  const sortedActive = [...activeJobs].sort((a, b) => {
    const isPaidA = a.plan_tier === "vip" || a.plan_tier === "destacado";
    const isPaidB = b.plan_tier === "vip" || b.plan_tier === "destacado";
    if (isPaidA && !isPaidB) return -1;
    if (!isPaidA && isPaidB) return 1;

    const isCmsA = a.id?.startsWith("job-cms-") || a.id?.startsWith("job-admin-");
    const isCmsB = b.id?.startsWith("job-cms-") || b.id?.startsWith("job-admin-");
    if (isCmsA && !isCmsB) return -1;
    if (!isCmsA && isCmsB) return 1;

    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;

    const dateA = a.created_at || a.start_date || "";
    const dateB = b.created_at || b.start_date || "";
    return dateB.localeCompare(dateA);
  });

  const featuredJobs = sortedActive.slice(0, 12);
  const initialHomeJobs = featuredJobs.slice(0, 6);
  const totalVacancies = activeJobs.reduce(
    (acc, curr) => acc + (curr.vacancies_count || 1),
    0
  );

  // Conteos reales por régimen
  const countCas = activeJobs.filter((j) => j.sector_type === "CAS 1057").length;
  const count728 = activeJobs.filter((j) => j.sector_type === "D.L. 728").length;
  const countPrivado = activeJobs.filter((j) => j.sector_type === "Privado").length;
  const countPracticas = activeJobs.filter(
    (j) => j.sector_type === "Prácticas" || j.sector_type === "Locación / FAG"
  ).length;

  // Conteos reales por departamento
  const regionMatchers: Record<string, (r: string) => boolean> = {
    lima: (r) => r.includes("lima") || r.includes("callao"),
    arequipa: (r) => r.includes("arequipa"),
    cusco: (r) => r.includes("cusco"),
    "la-libertad": (r) => r.includes("libertad") || r.includes("trujillo"),
    piura: (r) => r.includes("piura"),
    junin: (r) => r.includes("junin") || r.includes("huancayo"),
    puno: (r) => r.includes("puno"),
    lambayeque: (r) => r.includes("lambayeque") || r.includes("chiclayo"),
    ancash: (r) => r.includes("ancash"),
    remoto: (r) => r.includes("remoto") || r.includes("nacional") || r.includes("teletrabajo"),
  };

  const regionCounts: Record<string, number> = {};
  for (const [key, matcher] of Object.entries(regionMatchers)) {
    regionCounts[key] = activeJobs.filter((j) =>
      matcher(normalizeRegionText(j.region))
    ).length;
  }

  const TOOL_LINKS = [
    {
      title: "Generador de CV Formato SERVIR",
      desc: "Ficha Resumen de Hoja de Vida lista en PDF y Word editable.",
      href: "/crear-cv-cas",
      icon: FileSpreadsheet,
    },
    {
      title: "Simulador de Entrevista Técnica",
      desc: "Practica preguntas reales con criterios SERVIR y método STAR.",
      href: "/simulador-entrevista-ia",
      icon: UserCheck,
    },
    {
      title: "Calculadora de Sueldo Neto",
      desc: "Descuentos exactos de AFP, ONP y 5ta categoría en CAS y 728.",
      href: "/calculadora-sueldo",
      icon: Calculator,
    },
    {
      title: "Comparador CAS vs 728 vs 276",
      desc: "Diferencias claras de CTS, gratificaciones, aguinaldos y vacaciones.",
      href: "/comparador-regimenes",
      icon: Scale,
    },
    {
      title: "Plantillas y Anexos CAS",
      desc: "Declaraciones juradas oficiales y formatos editables listos para imprimir.",
      href: "/plantillas-anexos",
      icon: FileText,
    },
    {
      title: "Examen y Balotario CAS",
      desc: "Preguntas sobre Ley 27444, Contrataciones del Estado y Ética Pública.",
      href: "/preguntas-entrevista-cas",
      icon: HelpCircle,
    },
  ];

  const FAQS = [
    {
      q: "¿Dónde encontrar convocatorias de trabajo y empleo formal en el Estado?",
      a: "En Convocatorias Perú reunimos diariamente las convocatorias públicas vigentes reguladas por SERVIR, ministerios, municipalidades y gobiernos regionales, así como vacantes de empresas privadas verificadas, con acceso directo a las bases oficiales en PDF.",
    },
    {
      q: "¿Cuál es la diferencia entre un contrato CAS 1057 y D.L. 728?",
      a: "El régimen CAS (D.L. 1057) otorga aguinaldos fijos en julio y diciembre con cobertura EsSalud. El régimen D.L. 728 corresponde a planilla con gratificaciones completas (un sueldo en julio y diciembre) y depósito semestral de CTS.",
    },
    {
      q: "¿Es gratuito postular a los empleos mostrados en Convocatorias Perú?",
      a: "Sí, el acceso y la postulación son 100% gratuitos. No exigimos registros obligatorios ni cobramos comisiones; cada convocatoria enlaza directamente al portal institucional oficial de la entidad convocante.",
    },
    {
      q: "¿Cómo preparar mi CV y declaraciones juradas para convocatorias públicas?",
      a: "Puedes generar tu Ficha Resumen de Hoja de Vida con nuestro Generador de CV CAS, descargar las declaraciones juradas en Plantillas de Anexos y guardar cada convocatoria en Mis Postulaciones para seguir tu checklist.",
    },
  ];

  return (
    <div className="pb-16 relative">
      {/* Lateral Skyscraper Ads (Visible on widescreen displays >= 1540px) */}
      <AdLateralRail />

      {/* Editorial Search Hero */}
      <JobSearchHero
        totalJobs={activeJobs.length}
        totalVacancies={totalVacancies}
        branding={config.branding}
        accentColor={config.theme?.accent_color}
      />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-16">
        {/* Compact Segmented Regime Bar (Real Live Counts) */}
        <section aria-label="Modalidades de contratación">
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 rounded-2xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-white/8">
            <Link
              href="/convocatorias/cas"
              className="p-4 sm:p-5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors block">
                  CAS 1057
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                  Estado y ministerios
                </span>
              </div>
              <span className="font-mono-num text-sm font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-lg shrink-0">
                {countCas}
              </span>
            </Link>

            <Link
              href="/convocatorias/728"
              className="p-4 sm:p-5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors block">
                  D.L. 728
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                  Planilla y beneficios
                </span>
              </div>
              <span className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg shrink-0">
                {count728}
              </span>
            </Link>

            <Link
              href="/convocatorias/privado"
              className="p-4 sm:p-5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors block">
                  Sector Privado
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                  Empresas verificadas
                </span>
              </div>
              <span className="font-mono-num text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg shrink-0">
                {countPrivado}
              </span>
            </Link>

            <Link
              href="/convocatorias/practicas"
              className="p-4 sm:p-5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors block">
                  Prácticas y Locación
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                  Pre, pro y servicios
                </span>
              </div>
              <span className="font-mono-num text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg shrink-0">
                {countPracticas}
              </span>
            </Link>
          </div>
        </section>

        {/* Featured & Active Job Listings Grid */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/8">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white">
                Convocatorias destacadas y vigentes
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                Plazas actualizadas hoy con derivación directa a bases oficiales y portales de postulación.
              </p>
            </div>
            <Link
              href="/empleos"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-[#111827] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors self-start sm:self-auto shrink-0"
            >
              <span>Ver todas</span>
              <span className="font-mono-num text-xs font-bold text-emerald-700 dark:text-emerald-400">
                ({activeJobs.length.toLocaleString("es-PE")})
              </span>
              <ArrowRight size={14} className="text-slate-400" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {initialHomeJobs.slice(0, 3).map((job) => (
              <JobCard key={job.id} job={job} />
            ))}

            {/* In-Feed Native Ad Slot */}
            <div className="col-span-full">
              <AdBannerSlot type="in-feed" />
            </div>

            {initialHomeJobs.slice(3).map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>

          <ProgressiveJobsGrid
            mode="featured"
            initialOffset={initialHomeJobs.length}
            batchSize={6}
            totalAvailable={sortedActive.length}
            gridColsClass="grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            exploreAllHref="/empleos"
          />
        </section>

        {/* Regional Department Grid (Real Counts) */}
        <section className="cv-section">
          <RegionesGrid regionCounts={regionCounts} />
        </section>

        {/* International Remote Jobs Banner (High-Value Global Talent Track) */}
        <section className="cv-section rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Globe size={22} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  Nuevo · Empleo Global desde Perú
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-mono font-bold">
                  100% Remoto · USD
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                Trabajo Remoto Internacional abierto a talento de Perú y LATAM
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Vacantes verificadas en tecnología, diseño, soporte, marketing y finanzas de empresas globales que contratan en horario Perú (UTC-5).
              </p>
            </div>
          </div>

          <Link
            href="/trabajo-remoto"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white text-xs sm:text-sm font-bold transition-colors shrink-0"
          >
            <span>Ver vacantes remotas</span>
            <ArrowRight size={15} />
          </Link>
        </section>

        {/* Asymmetric Career Toolkit Section (Breaks Card-Kit Monotony) */}
        <section className="cv-section space-y-6">
          <div className="pb-3 border-b border-slate-200 dark:border-white/8">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
              Suite gratuita para preparar tu postulación
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Herramientas pensadas para concursos del Estado Peruano y procesos formales.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Primary Spotlight Feature */}
            <div className="lg:col-span-5 rounded-2xl bg-slate-900 dark:bg-[#111827] border border-slate-800 p-6 sm:p-8 text-white flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <FileCheck2 size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight text-white">
                    Evaluador de CV contra bases reales
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Sube tu hoja de vida en PDF o Word y descubre al instante qué convocatorias vigentes encajan con tu formación, experiencia y región.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-white/10">
                <Link
                  href="/match-cv"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Evaluar mi CV gratis</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/mis-postulaciones"
                  className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <BookmarkCheck size={15} className="text-amber-400" />
                  <span>Ir a Mis Postulaciones y Checklist CAS</span>
                </Link>
              </div>
            </div>

            {/* Clean Structured Tool List */}
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 rounded-2xl divide-y divide-slate-200 dark:divide-white/8 overflow-hidden">
              {TOOL_LINKS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="p-4 sm:px-6 sm:py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 flex items-center justify-center shrink-0 transition-colors">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                          {tool.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {tool.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      size={16}
                      className="text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Job Alerts Subscription Widget */}
        <section className="cv-section">
          <WhatsAppSubscribeWidget
            whatsappEnabled={config.modules?.whatsapp_channel_enabled ?? true}
            telegramEnabled={config.modules?.telegram_channel_enabled ?? true}
            whatsappUrl={
              process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL ||
              config.contact?.whatsapp_channel_url ||
              (config.contact?.whatsapp
                ? `https://wa.me/${config.contact.whatsapp.replace(/[^0-9]/g, "")}`
                : undefined)
            }
            telegramUrl={
              process.env.NEXT_PUBLIC_TELEGRAM_CHANNEL_URL ||
              config.contact?.telegram_channel_url ||
              undefined
            }
          />
        </section>

        {/* Editorial Guides Section */}
        <section className="cv-section space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/8">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                Guías de postulación y normativa laboral
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                Manuales prácticos conforme a directrices de SERVIR y los regímenes D.L. 1057, 728 y 276.
              </p>
            </div>
            <Link
              href="/guias"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 hover:underline font-semibold shrink-0"
            >
              <span>Ver todas las guías</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {getAllGuias()
              .slice(0, 3)
              .map((guia) => (
                <article
                  key={guia.slug}
                  className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#111827] p-5 hover:border-emerald-600/50 dark:hover:border-emerald-500/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {guia.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Clock size={12} />
                        {guia.readTime}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                      <Link href={`/guias/${guia.slug}`}>
                        <span className="absolute inset-0" aria-hidden="true" />
                        {guia.title}
                      </Link>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {guia.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/8 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-num">Actualizado {guia.updatedAt}</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                      Leer <ArrowRight size={12} />
                    </span>
                  </div>
                </article>
              ))}
          </div>
        </section>

        {/* Interactive FAQ & Editorial Trust Split */}
        <section className="cv-section grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
              Preguntas frecuentes
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Transparencia total en el acceso a convocatorias del Estado y empresas privadas en el Perú.
            </p>
            <div className="pt-2 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
              <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Validación editorial de RUC y enlaces oficiales. Nunca cobramos a los postulantes.
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8 rounded-2xl divide-y divide-slate-200 dark:divide-white/8">
            {FAQS.map((faq, idx) => (
              <details key={faq.q} open={idx === 0} className="group p-5">
                <summary className="list-none cursor-pointer flex items-center justify-between gap-4 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={16}
                    className="text-slate-400 shrink-0 transition-transform duration-150 group-open:rotate-180"
                  />
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>

      {/* Structured Data: ItemList Schema & FAQPage Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: featuredJobs.map((job, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: `${job.title} — ${job.entity_name}`,
              url: `${SITE_URL}/empleos/${job.slug}`,
            })),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.map((faq) => ({
              "@type": "Question",
              name: faq.q,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.a,
              },
            })),
          }),
        }}
      />
    </div>
  );
}
