import type { Metadata } from "next";
import Link from "next/link";
import { getJobPostings, getSubdomainConfig } from "@atpdev/database";
import { JobCard } from "@/components/JobCard";
import { ProgressiveJobsGrid } from "@/components/ProgressiveJobsGrid";
import { JobFilterClient } from "@/components/JobFilterClient";
import WhatsAppSubscribeWidget from "@/components/WhatsAppSubscribeWidget";
import { AdBannerSlot } from "@/components/AdBannerSlot";
import { Search } from "lucide-react";
import { SITE_URL, getPeruYear, getPeruTodayIso } from "@/lib/siteConfig";

export const revalidate = 1800; // 30 minutos de caché en CDN

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const q = params.q?.trim();
  const region = params.region?.trim();
  const regimen = params.regimen?.trim();

  const year = getPeruYear();
  let title = `Buscador de Convocatorias de Trabajo Perú ${year}`;
  if (q) {
    title = `Convocatorias de "${q}" en Perú ${year}`;
  } else if (region && regimen) {
    title = `Convocatorias ${regimen} en ${region} ${year}`;
  } else if (region) {
    title = `Convocatorias de Trabajo en ${region} ${year}`;
  } else if (regimen) {
    title = `Convocatorias ${regimen} Perú ${year}`;
  }

  return {
    title,
    description: "Encuentra convocatorias de trabajo vigentes en Perú: CAS, 728, 276 y locación de servicios en ministerios, municipalidades y entidades públicas.",
    alternates: {
      canonical: `${SITE_URL}/empleos`,
    },
    robots: {
      index: !q,
      follow: true,
      googleBot: {
        index: !q,
        follow: true,
      },
    },
    openGraph: {
      title,
      description: "Encuentra convocatorias de trabajo vigentes en Perú: CAS, 728, 276 y locación de servicios en el Estado.",
      url: `${SITE_URL}/empleos`,
      type: "website",
    },
  };
}

export default async function EmpleosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const q = params.q || "";
  const region = params.region || "";
  const regimen = params.regimen || "";
  const categoria = params.categoria || "";
  const educacion = params.educacion || "";
  const sueldo = params.sueldo || "";
  const sort = params.sort || "ending_soon";
  const hideExpired = params.hide_expired !== "false"; // Por defecto true para no mostrar ofertas vencidas
  const parsedPage = Number.parseInt(params.page || "1", 10);
  const currentPageRaw = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const PAGE_SIZE = 12;

  const [allJobs, config] = await Promise.all([
    getJobPostings(),
    getSubdomainConfig("chamba")
  ]);
  const todayIso = getPeruTodayIso();

  const normalizeSearch = (v: string) =>
    (v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const parseSalaryNumber = (s: string) => {
    const num = s.replace(/[,.]/g, "").match(/\d+/g);
    return num ? Math.max(...num.map(Number)) : 0;
  };

  // 1. Lógica de Filtrado (Solo convocatorias aprobadas y vigentes)
  const filteredJobs = allJobs.filter((job) => {
    if (job.status !== 'Vigente') {
      return false;
    }
    // Si hideExpired está activo, ocultamos las convocatorias cerradas
    if (hideExpired && job.end_date && job.end_date < todayIso) {
      return false;
    }
    if (q) {
      const qLow = normalizeSearch(q);
      const matchTitle = normalizeSearch(job.title).includes(qLow);
      const matchEntity = normalizeSearch(job.entity_name).includes(qLow);
      const matchDesc = normalizeSearch(job.description).includes(qLow);
      const matchPlazas = Boolean(job.plazas && job.plazas.some(p => 
        normalizeSearch(p.title).includes(qLow) || 
        (p.education && normalizeSearch(p.education).includes(qLow)) ||
        (p.cas_code && normalizeSearch(p.cas_code).includes(qLow))
      ));
      if (!matchTitle && !matchEntity && !matchDesc && !matchPlazas) return false;
    }
    if (region) {
      const rLow = normalizeSearch(region);
      const jobRLow = normalizeSearch(job.region);
      const isMatch = jobRLow.includes(rLow) || rLow.includes(jobRLow) || jobRLow.includes("nacional");
      if (!isMatch) return false;
    }
    if (regimen) {
      const regLow = normalizeSearch(regimen);
      const jobRegLow = normalizeSearch(job.sector_type);
      const isMatch = jobRegLow.includes(regLow) || regLow.includes(jobRegLow);
      if (!isMatch) return false;
    }
    if (categoria && job.category.toLowerCase() !== categoria.toLowerCase()) return false;
    if (educacion && job.education_level.toLowerCase() !== educacion.toLowerCase()) return false;
    if (sueldo) {
      const val = job.salary_max || parseSalaryNumber(job.salary_text);
      if (sueldo === "1000-3000" && (val < 1000 || val > 3000)) return false;
      if (sueldo === "3000-6000" && (val < 3000 || val > 6000)) return false;
      if (sueldo === "6000-15000" && val < 6000) return false;
    }
    return true;
  });

  // 2. Lógica de Ordenamiento Inteligente
  filteredJobs.sort((a, b) => {
    if (sort === "ending_soon") {
      // Las no vencidas primero, priorizando convocatorias del CMS / reclutadores
      const aExpired = a.end_date && a.end_date < todayIso;
      const bExpired = b.end_date && b.end_date < todayIso;
      if (aExpired && !bExpired) return 1;
      if (!aExpired && bExpired) return -1;
      const isCmsA = a.id?.startsWith('job-cms-') || a.id?.startsWith('job-admin-');
      const isCmsB = b.id?.startsWith('job-cms-') || b.id?.startsWith('job-admin-');
      if (isCmsA && !isCmsB) return -1;
      if (!isCmsA && isCmsB) return 1;
      return (a.end_date || "9999").localeCompare(b.end_date || "9999");
    }
    if (sort === "recent") {
      const dateA = a.created_at || a.start_date || "";
      const dateB = b.created_at || b.start_date || "";
      return dateB.localeCompare(dateA);
    }
    if (sort === "vacancies_desc") {
      return (b.vacancies_count || 1) - (a.vacancies_count || 1);
    }
    if (sort === "salary_desc") {
      return (b.salary_max || parseSalaryNumber(b.salary_text)) - (a.salary_max || parseSalaryNumber(a.salary_text));
    }
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const currentPage = Math.min(currentPageRaw, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedJobs = filteredJobs.slice(startIndex, startIndex + PAGE_SIZE);

  const buildPageHref = (pageNum: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (region) sp.set("region", region);
    if (regimen) sp.set("regimen", regimen);
    if (categoria) sp.set("categoria", categoria);
    if (educacion) sp.set("educacion", educacion);
    if (sueldo) sp.set("sueldo", sueldo);
    if (sort && sort !== "ending_soon") sp.set("sort", sort);
    if (!hideExpired) sp.set("hide_expired", "false");
    if (pageNum > 1) sp.set("page", String(pageNum));
    const qs = sp.toString();
    return qs ? `/empleos?${qs}` : "/empleos";
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Convocatorias de Trabajo",
        item: `${SITE_URL}/empleos`,
      },
    ],
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Convocatorias y Empleos Vigentes en Perú",
    description: "Lista de convocatorias de trabajo en el Estado (CAS, 728, 276) y sector privado.",
    numberOfItems: filteredJobs.length,
    itemListElement: paginatedJobs.map((job, idx) => ({
      "@type": "ListItem",
      position: startIndex + idx + 1,
      name: `${job.title} — ${job.entity_name}`,
      url: `${SITE_URL}/empleos/${job.slug}`,
    })),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* JSON-LD Schemas for Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      {/* Page Title Header */}
      <div className="space-y-2 border-b border-slate-200 dark:border-white/8 pb-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white">
          Buscador de convocatorias y empleo en el Perú
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Filtra por entidad, régimen laboral (CAS 1057, D.L. 728, 276), departamento, nivel educativo y rango salarial.
        </p>
      </div>

      {/* Top Billboard Ad Slot */}
      <AdBannerSlot type="leaderboard" />

      {/* Main Grid: Filters Sidebar + Job Listings */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8 items-start">
        {/* Interactive Filter Sidebar (Independent Sticky Scroll on Desktop) */}
        <aside className="lg:col-span-1 space-y-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto sidebar-scroll lg:pr-1">
          <div className="p-4 sm:p-5 rounded-2xl space-y-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8">
            <JobFilterClient
              initialQ={q}
              initialRegion={region}
              initialRegimen={regimen}
              initialCategoria={categoria}
              initialEducacion={educacion}
              initialSueldo={sueldo}
              initialSort={sort}
              initialHideExpired={hideExpired}
            />
          </div>

          <AdBannerSlot type="sidebar" />
        </aside>

        {/* Results Container */}
        <div className="lg:col-span-3 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 bg-white dark:bg-[#111827] px-4 py-3 rounded-xl border border-slate-200 dark:border-white/8">
            <span>
              Mostrando{" "}
              <strong className="text-slate-900 dark:text-white font-mono-num">
                {paginatedJobs.length}
              </strong>{" "}
              de{" "}
              <strong className="text-emerald-700 dark:text-emerald-400 font-mono-num">
                {filteredJobs.length.toLocaleString("es-PE")}
              </strong>{" "}
              convocatorias vigentes
            </span>
            {totalPages > 1 && (
              <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
                Página {currentPage} de {totalPages}
              </span>
            )}
            {filteredJobs.length === 0 && (
              <span className="text-amber-700 dark:text-amber-400 font-semibold">
                Sin resultados exactos
              </span>
            )}
          </div>

          {paginatedJobs.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {paginatedJobs.map((job) => (
                  <JobCard key={job.id || job.slug} job={job} />
                ))}
              </div>

              {startIndex + paginatedJobs.length < filteredJobs.length && (
                <ProgressiveJobsGrid
                  mode="search"
                  initialOffset={startIndex + paginatedJobs.length}
                  batchSize={12}
                  totalAvailable={filteredJobs.length}
                  gridColsClass="grid-cols-1 md:grid-cols-2"
                  queryParams={{
                    ...(q ? { q } : {}),
                    ...(region ? { region } : {}),
                    ...(regimen ? { regimen } : {}),
                    ...(categoria ? { categoria } : {}),
                    ...(educacion ? { educacion } : {}),
                    ...(sueldo ? { sueldo } : {}),
                    ...(sort ? { sort } : {}),
                    ...(!hideExpired ? { hide_expired: "false" } : {}),
                  }}
                />
              )}

              {totalPages > 1 && (
                <nav
                  aria-label="Paginación de convocatorias"
                  className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800"
                >
                  {currentPage > 1 ? (
                    <Link
                      href={buildPageHref(currentPage - 1)}
                      className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition-colors"
                    >
                      ← Página anterior
                    </Link>
                  ) : (
                    <span className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800 text-xs font-semibold text-slate-400">
                      ← Página anterior
                    </span>
                  )}

                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Página {currentPage} de {totalPages}
                  </span>

                  {currentPage < totalPages ? (
                    <Link
                      href={buildPageHref(currentPage + 1)}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white text-xs font-bold transition-colors"
                    >
                      Siguiente página →
                    </Link>
                  ) : (
                    <span className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800 text-xs font-semibold text-slate-400">
                      Siguiente página →
                    </span>
                  )}
                </nav>
              )}
            </>
          ) : (
            <div className="p-10 rounded-2xl text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <Search size={36} className="text-slate-400 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">No se encontraron convocatorias</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Intenta ajustar los criterios de búsqueda o restablecer los filtros seleccionados para ver más resultados.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* WhatsApp / Telegram Subscription Widget */}
      <div className="cv-section">
        <WhatsAppSubscribeWidget 
          whatsappEnabled={config.modules?.whatsapp_channel_enabled ?? true}
          telegramEnabled={config.modules?.telegram_channel_enabled ?? true}
          whatsappUrl={
            process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL ||
            config.contact?.whatsapp_channel_url ||
            (config.contact?.whatsapp ? `https://wa.me/${config.contact.whatsapp.replace(/[^0-9]/g, '')}` : undefined)
          }
          telegramUrl={
            process.env.NEXT_PUBLIC_TELEGRAM_CHANNEL_URL ||
            config.contact?.telegram_channel_url ||
            undefined
          }
        />
      </div>
    </div>
  );
}
