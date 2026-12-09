import {
  getJobPostingBySlug,
  getJobPostings,
  isCompetitorUrl,
  sanitizeOfficialUrl,
  resolveCanonicalOrganizationKey,
  resolveOrganizationSlug,
} from "@atpdev/database";
import { notFound } from "next/navigation";
import Link from "next/link";
import { 
  ShieldCheck, MapPin, ExternalLink, Clock, FileText, CheckCircle2, 
  ChevronRight, FileCheck2, UserCheck, Calendar, BookOpen, ClipboardCheck, Globe
} from "lucide-react";
import { CvMatcherTool } from "@/components/CvMatcherTool";
import { SaveJobButton } from "@/components/SaveJobButton";
import { EntityLogo } from "@/components/EntityLogo";
import { resolveEntityLogoCandidates } from "@/lib/logoResolver";
import { JobCard } from "@/components/JobCard";
import { AdBannerSlot } from "@/components/AdBannerSlot";
import { PlazasList } from "@/components/PlazasList";
import { JobCountdownClock } from "@/components/JobCountdownClock";
import { AiBasesResolver } from "@/components/AiBasesResolver";
import { BackToSearchBreadcrumb } from "@/components/BackToSearchBreadcrumb";
import { ChambaAdSense } from "@/components/ChambaAdSense";
import { getChambaAdsenseSettings } from "@/lib/adsenseConfig";
import { isEnrichedJobPosting } from "@/lib/jobQuality";
import { SITE_URL } from "@/lib/siteConfig";

export const dynamicParams = true;
export const revalidate = 86400; // 24 horas - ISR bajo demanda optimizado para CDN y rastreo de Googlebot

export async function generateStaticParams() {
  // Retornamos [] para activar ISR bajo demanda (On-Demand ISR):
  // Cada oferta se genera estáticamente en la primera visita (usuario o Googlebot) y se cachea 24h,
  // evitando compilar +3,100 páginas en cada deploy (reduce el build de 20 min a ~25 seg).
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const job = await getJobPostingBySlug(decodedSlug, { skipRemoteEnrichment: true }) || await getJobPostingBySlug(slug, { skipRemoteEnrichment: true });
  if (!job) return { robots: { index: false, follow: false } };
  const adsSettings = getChambaAdsenseSettings();

  const pageUrl = `${SITE_URL}/empleos/${slug}`;
  const resolvedLogoUrl = job.entity_logo
    ? job.entity_logo.startsWith('/')
      ? `${SITE_URL}${job.entity_logo}`
      : job.entity_logo
    : `${SITE_URL}/opengraph-image`;
  const ogImage = resolvedLogoUrl;

  const rawTitle = `${job.title} — ${job.entity_name}`;
  const title = rawTitle.length > 56
    ? `${rawTitle.slice(0, 53).trim()}...`
    : rawTitle;

  const fallbackDesc = `Convocatoria de ${job.title} en ${job.entity_name}. Consulta bases oficiales, requisitos y remuneración en Convocatorias Perú.`;
  const rawDesc = job.description?.replace(/[\r\n\t]+/g, ' ').trim() || fallbackDesc;
  const description = rawDesc.length > 155
    ? `${rawDesc.slice(0, 152).trim()}...`
    : rawDesc;

  const todayIso = new Date().toISOString().split('T')[0];
  const isExpired =
    job.status === 'Finalizado' ||
    job.status === 'Pendiente' ||
    (job.end_date && job.end_date.trim() < todayIso);
  const shouldIndexAndMonetize = !isExpired && isEnrichedJobPosting(job);

  return {
    title,
    description,
    keywords: [
      job.title,
      job.entity_name,
      job.region,
      job.sector_type,
      "convocatorias cas 2026",
      "trabajo peru",
      "bases oficiales",
      "Convocatorias Perú",
    ],
    robots: !shouldIndexAndMonetize ? {
      index: false,
      follow: true,
    } : {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "article",
      siteName: "Convocatorias Perú",
      locale: "es_PE",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${job.title} — ${job.entity_name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    ...(shouldIndexAndMonetize && adsSettings.enabled && adsSettings.clientId
      ? {
          other: {
            "google-adsense-account": adsSettings.clientId,
          },
        }
      : {}),
  };
}

function computeIsoDates(job: { start_date?: string; created_at?: string; end_date?: string; status?: string }) {
  const now = new Date();
  const nowMs = now.getTime();
  const isoDatePosted = job.start_date
    ? (job.start_date.includes("T") ? job.start_date : `${job.start_date}T00:00:00.000Z`)
    : (job.created_at || now.toISOString());

  let isoValidThrough = job.end_date
    ? (job.end_date.includes("T") ? job.end_date : `${job.end_date}T23:59:59.000Z`)
    : new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString();

  if (job.status === 'Finalizado') {
    isoValidThrough = new Date(nowMs - 24 * 60 * 60 * 1000).toISOString();
  }

  return { isoDatePosted, isoValidThrough, nowMs };
}

function checkDateExpired(cleanDate: string, nowMs: number): boolean {
  if (!cleanDate) return false;
  let target = 0;
  if (cleanDate.includes('-')) {
    const parts = cleanDate.split('-').map(Number);
    if (parts.length >= 3) {
      if (parts[0] > 1000) {
        target = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 23, 59, 59).getTime();
      } else {
        target = new Date(parts[2], (parts[1] || 1) - 1, parts[0] || 1, 23, 59, 59).getTime();
      }
    }
  }
  if (!target || isNaN(target)) {
    target = new Date(cleanDate).getTime();
  }
  return Boolean(target && !isNaN(target) && target < nowMs);
}

// Códigos postales oficiales de Perú por departamento (Google for Jobs PostalAddress)
const PERU_POSTAL_CODES: Record<string, string> = {
  amazonas: "01001",
  ancash: "02001",
  apurimac: "03001",
  arequipa: "04001",
  ayacucho: "05001",
  cajamarca: "06001",
  callao: "07001",
  cusco: "08001",
  huancavelica: "09001",
  huanuco: "10001",
  ica: "11001",
  junin: "12001",
  "la libertad": "13001",
  lambayeque: "14001",
  lima: "15001",
  loreto: "16001",
  "madre de dios": "17001",
  moquegua: "18001",
  pasco: "19001",
  piura: "20001",
  puno: "21001",
  "san martin": "22001",
  tacna: "23001",
  tumbes: "24001",
  ucayali: "25001",
};

function resolvePeruPostalCode(region?: string): string {
  const norm = (region || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  for (const [dep, code] of Object.entries(PERU_POSTAL_CODES)) {
    if (norm.includes(dep)) return code;
  }
  return "15001";
}

// Valores exactos permitidos por Google Search Central para educationRequirements.credentialCategory
function mapGoogleCredentialCategory(
  educationLevel?: string
): "high school" | "associate degree" | "bachelor degree" | "postgraduate degree" | "professional certificate" {
  const norm = (educationLevel || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (/maestr|doctor|posgrado|postgrado|magister/.test(norm)) {
    return "postgraduate degree";
  }
  if (/universit|titulad|bachiller|licenciad|colegiad|egresad|profesional|ingenier|abogad|medic|contad/.test(norm)) {
    return "bachelor degree";
  }
  if (/tecnic|instituto|superior|estudiante|practic/.test(norm)) {
    return "associate degree";
  }
  if (/secundaria|primaria|auxiliar|chofer|operario|sin estudios|basica/.test(norm)) {
    return "high school";
  }
  if (/certificad|diplomad|curso|especializ/.test(norm)) {
    return "professional certificate";
  }
  return "bachelor degree";
}

// Extracción robusta de salario en soles (soporta S/ 2,500.00, S/. 3 500, 1250.50, etc.)
function extractSalaryRange(salaryText?: string, salaryMin?: number, salaryMax?: number): { min?: number; max?: number } {
  const cleaned = (salaryText || "")
    .replace(/(\d)[,.](\d{2})(?!\d)/g, "$1")   // quita decimales .00 / ,00
    .replace(/(\d)[,.\s](\d{3})(?!\d)/g, "$1$2"); // une miles 2,500 -> 2500
  const nums = cleaned
    .match(/\d{3,5}/g)
    ?.map(Number)
    .filter((n) => n >= 400 && n <= 60000);
  const parsedMin = nums && nums.length > 0 ? Math.min(...nums) : undefined;
  const parsedMax = nums && nums.length > 0 ? Math.max(...nums) : undefined;
  const min = salaryMin && salaryMin >= 400 ? salaryMin : parsedMin;
  const max = salaryMax && salaryMax >= 400 ? salaryMax : parsedMax || min;
  return { min, max };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const job = await getJobPostingBySlug(decodedSlug) || await getJobPostingBySlug(slug);
  const allJobs = await getJobPostings();

  if (!job) {
    notFound();
  }

  // Related jobs (solo convocatorias vigentes no vencidas)
  const todayIsoForRelated = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
  const relatedJobs = allJobs
    .filter(
      (j) =>
        j.id !== job.id &&
        j.status === "Vigente" &&
        (!j.end_date || j.end_date >= todayIsoForRelated) &&
        (j.category === job.category || j.sector_type === job.sector_type)
    )
    .slice(0, 3);

  const entityCanonicalKey = resolveCanonicalOrganizationKey(job.entity_name || "");
  const entityOrgSlug = resolveOrganizationSlug(entityCanonicalKey);

  // Mapeo canónico según especificación estricta de Google Search Central
  let employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACTOR" | "TEMPORARY" | "INTERN" | "OTHER" = "FULL_TIME";
  if (job.sector_type === "CAS 1057" || job.sector_type === "Locación / FAG") {
    employmentType = "CONTRACTOR";
  } else if (job.sector_type === "Prácticas") {
    employmentType = "INTERN";
  } else {
    employmentType = "FULL_TIME";
  }

  // Detección de teletrabajo / remoto para Google for Jobs
  const isRemoteJob = Boolean(
    job.region?.toLowerCase().includes("remoto") ||
    job.title?.toLowerCase().includes("remoto") ||
    job.description?.toLowerCase().includes("trabajo remoto") ||
    job.description?.toLowerCase().includes("teletrabajo")
  );

  // Extracción robusta de salario para Google for Jobs Rich Snippet (soporta comas de miles y decimales)
  const { min: resolvedSalaryMin, max: resolvedSalaryMax } = extractSalaryRange(
    job.salary_text,
    job.salary_min,
    job.salary_max
  );
  const resolvedPostalCode = resolvePeruPostalCode(job.region);
  const resolvedCredentialCategory = mapGoogleCredentialCategory(job.education_level);

  // Formato ISO 8601 estricto para fechas y cálculo de expiración
  const { isoDatePosted, isoValidThrough, nowMs } = computeIsoDates(job);

  // Descripción formateada en HTML estructurado para tarjetas enriquecidas de Google for Jobs
  const reqListHtml = (job.requirements && job.requirements.length > 0)
    ? `<h3>Requisitos del puesto:</h3><ul>${job.requirements.map(r => `<li>${r.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</li>`).join('')}</ul>`
    : '';
  const plazasHtml = (job.plazas && job.plazas.length > 0)
    ? `<h3>Plazas disponibles:</h3><ul>${job.plazas.slice(0, 8).map(p => `<li><strong>${p.title.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</strong>${p.education ? ` - ${p.education.replace(/</g, '&lt;').replace(/>/g, '&gt;')}` : ''} (${p.vacancies || 1} vacante(s))</li>`).join('')}</ul>`
    : '';
  const benefitsHtml = (job.benefits && job.benefits.length > 0)
    ? `<h3>Beneficios:</h3><ul>${job.benefits.map(b => `<li>${b.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</li>`).join('')}</ul>`
    : '';
  const formattedHtmlDescription = `<p>${(job.description || '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n+/g, '<br/>')}</p>${plazasHtml}${reqListHtml}${benefitsHtml}<p><strong>Régimen:</strong> ${job.sector_type} | <strong>Remuneración:</strong> ${job.salary_text} | <strong>Ubicación:</strong> ${job.region}, Perú</p><p>Consulte bases y cronograma oficial en Convocatorias Perú (convocatoriaspe.com).</p>`;

  // Google for Jobs JSON-LD Schema
  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.title,
    description: formattedHtmlDescription,
    identifier: {
      "@type": "PropertyValue",
      name: job.entity_name,
      value: job.id,
    },
    datePosted: isoDatePosted,
    validThrough: isoValidThrough,
    employmentType,
    directApply: true,
    hiringOrganization: {
      "@type": "Organization",
      name: job.entity_name,
      sameAs: job.apply_url || SITE_URL,
      logo: job.entity_logo
        ? job.entity_logo.startsWith("/")
          ? `${SITE_URL}${job.entity_logo}`
          : job.entity_logo
        : `${SITE_URL}/opengraph-image`,
    },
    ...(isRemoteJob
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: {
            "@type": "Country",
            name: "PE",
          },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              streetAddress: `${job.entity_name}, ${job.region}`,
              addressLocality: job.region,
              addressRegion: job.region,
              postalCode: resolvedPostalCode,
              addressCountry: "PE",
            },
          },
        }),
    industry: job.category || (job.sector_type?.includes("CAS") ? "Administración Pública y Estado" : "Servicios"),
    educationRequirements: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: resolvedCredentialCategory,
    },
    experienceRequirements:
      job.sector_type?.toLowerCase().includes("práctica") ||
      job.sector_type?.toLowerCase().includes("practica") ||
      job.title.toLowerCase().includes("practicante")
        ? "noRequirements"
        : {
            "@type": "OccupationalExperienceRequirements",
            monthsOfExperience: 12,
          },
    baseSalary: resolvedSalaryMin ? {
      "@type": "MonetaryAmount",
      currency: "PEN",
      value:
        resolvedSalaryMax && resolvedSalaryMax > resolvedSalaryMin
          ? {
              "@type": "QuantitativeValue",
              minValue: resolvedSalaryMin,
              maxValue: resolvedSalaryMax,
              unitText: "MONTH",
            }
          : {
              "@type": "QuantitativeValue",
              value: resolvedSalaryMin,
              unitText: "MONTH",
            },
    } : undefined,
  };

  // BreadcrumbList JSON-LD Schema for Google Rich Results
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
        name: "Convocatorias",
        item: `${SITE_URL}/empleos`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: job.title,
        item: `${SITE_URL}/empleos/${job.slug}`,
      },
    ],
  };

  // Extraer año objetivo de la convocatoria para validar que no sea un documento de años anteriores (ej: 2013)
  const jobYear = Number(
    job.end_date?.match(/\b(202[4-9]|203\d)\b/)?.[0] || 
    job.start_date?.match(/\b(202[4-9]|203\d)\b/)?.[0] || 
    job.title?.match(/\b(202[4-9]|203\d)\b/)?.[0] || 
    2026
  );

  const isValidBasesUrl = (url?: string): boolean => {
    if (!url || !url.startsWith('http') || isCompetitorUrl(url)) return false;
    const low = url.toLowerCase();
    // Descartar si menciona años antiguos (< jobYear - 1)
    const yearMatches = low.match(/\b(19\d{2}|20\d{2})\b/g);
    if (yearMatches) {
      const minValid = jobYear - 1;
      let hasAncient = false;
      let hasValid = false;
      for (const ym of yearMatches) {
        const y = parseInt(ym, 10);
        if (y === 1057 || y === 276 || y === 728) continue;
        if (y >= 1990 && y <= jobYear + 1) {
          if (y >= minValid) hasValid = true;
          else hasAncient = true;
        }
      }
      if (hasAncient && !hasValid) return false;
    }
    // Descartar tesis, boletines e informes de conflictividad
    if (
      low.includes('willaqniki') || 
      low.includes('conflictividad') || 
      low.includes('tesis') || 
      low.includes('repositorio.') || 
      low.includes('cybertesis') ||
      low.includes('bitstream')
    ) {
      return false;
    }
    return true;
  };

  // 1. Enlace a bases oficiales (PDF, Google Drive o documento específico)
  const candidateBases = (job.bases_pdf_url && isValidBasesUrl(job.bases_pdf_url))
    ? job.bases_pdf_url
    : (job.plazas?.find(p => p.bases_url && isValidBasesUrl(p.bases_url) && (
        p.bases_url.toLowerCase().includes('.pdf') || 
        p.bases_url.includes('drive.google.com') || 
        p.bases_url.includes('docs.google.com')
      ))?.bases_url);

  const cleanBasesUrl = candidateBases
    ? sanitizeOfficialUrl(candidateBases, job.apply_url, job.entity_name, job.sector_type)
    : undefined;

  const lowBases = (cleanBasesUrl || '').toLowerCase();
  const isBasesDoc = Boolean(
    cleanBasesUrl && (
      lowBases.includes('.pdf') ||
      lowBases.includes('drive.google.com') ||
      lowBases.includes('docs.google.com') ||
      lowBases.includes('archivos.mpfn.gob.pe') ||
      lowBases.includes('descargar_tdr') ||
      lowBases.includes('descargar_bases') ||
      lowBases.includes('/anexo-archivo/')
    )
  );

  // 2. Enlace oficial para postulación / portal de empleo de la entidad
  let cleanApplyUrl = sanitizeOfficialUrl(
    job.apply_url,
    cleanBasesUrl,
    job.entity_name,
    job.sector_type
  );

  let officialPortalHost = 'gob.pe';
  try {
    officialPortalHost = new URL(cleanApplyUrl).hostname.replace(/^www\./i, '');
  } catch {
    officialPortalHost = 'Portal Oficial';
  }
  const isSearchFallbackApply = cleanApplyUrl.toLowerCase().includes('gob.pe/busquedas');

  // Documentos complementarios reales y distintos (evitar duplicar enlaces repetidos)
  const extraOfficialLinks: { label: string; url: string; kind: 'anexos' | 'guia' | 'cronograma' | 'resultados' | 'cuadro' }[] = [];
  const seenExtra = new Set<string>([cleanApplyUrl.toLowerCase()]);
  if (cleanBasesUrl && isBasesDoc) seenExtra.add(cleanBasesUrl.toLowerCase());
  const tryPushExtra = (
    url: string | undefined,
    label: string,
    kind: 'anexos' | 'guia' | 'cronograma' | 'resultados' | 'cuadro'
  ) => {
    if (!url || !url.startsWith('http') || isCompetitorUrl(url) || url.toLowerCase().includes('gob.pe/busquedas')) return;
    const norm = url.trim().toLowerCase();
    if (seenExtra.has(norm)) return;
    seenExtra.add(norm);
    extraOfficialLinks.push({ label, url: url.trim(), kind });
  };
  tryPushExtra(job.anexos_url, 'Anexos y Declaraciones Juradas', 'anexos');
  tryPushExtra(job.guia_postulante_url, 'Guía / Instructivo del Postulante', 'guia');
  tryPushExtra(job.cronograma_url, 'Cronograma Oficial del Concurso', 'cronograma');
  tryPushExtra(job.cuadro_plazas_url, 'Cuadro de Distribución de Plazas', 'cuadro');
  tryPushExtra(job.resultados_url, 'Resultados Oficiales', 'resultados');

  const hasMultiplePlazas = Boolean(job.plazas && job.plazas.length > 1);
  const distinctPlazaBases = hasMultiplePlazas
    ? Array.from(new Set(job.plazas!.map(p => p.bases_url).filter(Boolean)))
    : [];
  const hasDistinctPlazaBases = distinctPlazaBases.length > 1;

  // En el caso de MINEDU, dirigir a la convocatoria específica si tiene idReq único, o al portal general
  if (job.entity_name?.toUpperCase().includes('MINEDU') || job.entity_name?.toUpperCase().includes('EDUCACI')) {
    const mineduIdMatch = cleanBasesUrl?.match(/idReq=(\d+)/i);
    if (mineduIdMatch && !hasDistinctPlazaBases) {
      cleanApplyUrl = `https://postulacioncas.minedu.gob.pe/PostulacionCas/Home/Convocatoria/${mineduIdMatch[1]}`;
    } else {
      cleanApplyUrl = 'https://postulacioncas.minedu.gob.pe/PostulacionCas/';
    }
  }

  // Determinar si la convocatoria ya finalizó (por estado o por fecha vencida)
  const isDateExpired = checkDateExpired(job.end_date?.trim() || '', nowMs);
  const isFinalized = job.status === 'Finalizado' || isDateExpired;

  if (isFinalized && jsonLd) {
    jsonLd.validThrough = (job.end_date && isDateExpired)
      ? (job.end_date.includes("T") ? job.end_date : `${job.end_date}T23:59:59.000Z`)
      : new Date(nowMs - 24 * 60 * 60 * 1000).toISOString();
  }

  const adsSettings = getChambaAdsenseSettings();
  const canShowAds =
    !isFinalized &&
    job.status !== 'Pendiente' &&
    isEnrichedJobPosting(job) &&
    adsSettings.enabled &&
    Boolean(adsSettings.clientId);

  return (
    <>
      {canShowAds ? (
        <ChambaAdSense clientId={adsSettings.clientId} />
      ) : null}
      {/* Google for Jobs JSON-LD Direct Server-Side Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* BreadcrumbList JSON-LD Direct Server-Side Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-24 sm:pb-8">
        {/* Breadcrumb Bar + Preserved Filter Return Link */}
        <BackToSearchBreadcrumb jobTitle={job.title} />

        {/* Banner de Revisión Editorial si la convocatoria aún está pendiente */}
        {job.status === 'Pendiente' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-mono flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_30px_rgba(245,158,11,0.15)]">
            <div className="flex items-center gap-3">
              <Clock size={20} className="text-amber-500 dark:text-amber-400 shrink-0 animate-pulse" />
              <div>
                <strong className="text-slate-900 dark:text-white block sm:inline">Modo Vista Previa Editorial: </strong>
                <span>Esta solicitud se encuentra <strong>en revisión por ATPDev</strong> y aún no se lista públicamente.</span>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold tracking-wider shrink-0 uppercase">
              Pendiente de Moderación
            </span>
          </div>
        )}

        {/* Banner de Convocatoria Finalizada con opciones para el postulante */}
        {isFinalized && (
          <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-mono flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm dark:shadow-[0_0_30px_rgba(244,63,94,0.15)]">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 shrink-0">
                <Clock size={18} />
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white block sm:inline">Convocatoria Finalizada: </strong>
                <span>El plazo de postulación ha concluido. Te sugerimos explorar otras convocatorias vigentes.</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
              {job.entity_name && (
                <Link
                  href={`/entidad/${encodeURIComponent(entityOrgSlug)}`}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 text-[11px] font-bold tracking-wider uppercase transition-colors"
                >
                  Más de {job.entity_name}
                </Link>
              )}
              <Link
                href="/empleos"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <span>Explorar convocatorias activas</span>
                <ChevronRight size={13} />
              </Link>
            </div>
          </div>
        )}

        {/* Main Convocatoria Header Card */}
        <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <EntityLogo
                entityName={job.entity_name}
                logoUrl={job.entity_logo}
                candidates={resolveEntityLogoCandidates(job.entity_name, job.entity_logo)}
                size="lg"
                priority
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/entidad/${encodeURIComponent(entityOrgSlug)}`}
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline transition-colors"
                  >
                    {job.entity_name}
                  </Link>
                  {job.entity_verified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold">
                      <ShieldCheck size={12} />
                      <span>RUC Verificado</span>
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white mt-1 leading-snug">
                  {job.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isFinalized && job.status === 'Vigente' ? (
                <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold">
                  CONVOCATORIA VIGENTE
                </span>
              ) : job.status === 'Pendiente' ? (
                <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold">
                  EN REVISIÓN EDITORIAL
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  CONVOCATORIA FINALIZADA
                </span>
              )}
              <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold">
                {job.sector_type}
              </span>
            </div>
          </div>

          {/* Institutional Metadata Grid (As seen in PortalTrabajos reference!) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-white/10 text-xs">
            <div className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 font-mono block text-[10px] uppercase">Institución</span>
              <span className="text-slate-900 dark:text-slate-100 font-bold block truncate">{job.entity_name}</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 font-mono block text-[10px] uppercase">Vacantes</span>
              <span className="text-amber-600 dark:text-amber-400 font-bold block">{job.vacancies_count} Vacantes</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 font-mono block text-[10px] uppercase">Ubicación</span>
              <span className="text-slate-900 dark:text-slate-100 font-bold block">{job.region}</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 font-mono block text-[10px] uppercase">Publicado</span>
              <span className="text-slate-700 dark:text-slate-300 font-bold block font-mono">{job.start_date}</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 font-mono block text-[10px] uppercase">Vigente Hasta</span>
              <span className="text-cyan-600 dark:text-cyan-400 font-bold block font-mono">{job.end_date}</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 font-mono block text-[10px] uppercase">Salario / Remuneración</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-extrabold block">{job.salary_text}</span>
            </div>
          </div>

          {/* Large Visual Countdown Clock (Semáforo de Cierre) */}
          <JobCountdownClock endDate={job.end_date} status={isFinalized ? 'Finalizado' : job.status} size="lg" />

          {/* Action Row & Share Bar */}
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Acción Principal 1: Postular o Abrir Portal Oficial Directo */}
              <a
                href={cleanApplyUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Globe size={15} />
                <span>{isSearchFallbackApply ? 'Buscar Convocatoria 2026 en Gob.pe' : 'Postular en Portal Oficial'}</span>
                <ExternalLink size={13} />
              </a>

              {/* Acción Principal 2: Ir directo al PDF de Bases o a la sección unificada de Documentos Oficiales */}
              <a
                href={
                  cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases
                    ? (cleanBasesUrl.includes('drive.google.com/file/d/')
                        ? cleanBasesUrl.replace(/drive\.google\.com\/file\/d\/([^\/?#]+).*/, 'https://drive.google.com/file/d/$1/preview')
                        : cleanBasesUrl)
                    : '#documentos-oficiales'
                }
                target={cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases ? '_blank' : undefined}
                rel={cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases ? 'nofollow noopener noreferrer' : undefined}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <FileText size={15} />
                <span>
                  {cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases
                    ? 'Abrir Bases Oficiales (PDF)'
                    : 'Ver Documentos Oficiales'}
                </span>
                {cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases && <ExternalLink size={13} />}
              </a>

              {/* Herramientas de apoyo al postulante */}
              <SaveJobButton
                job={{
                  slug: job.slug,
                  title: job.title,
                  entity_name: job.entity_name,
                  entity_logo: job.entity_logo,
                  region: job.region,
                  sector_type: job.sector_type,
                  salary_text: job.salary_text,
                  end_date: job.end_date,
                  apply_url: cleanApplyUrl,
                  bases_pdf_url: cleanBasesUrl || cleanApplyUrl,
                }}
              />

              <a
                href="#evaluar-cv-plaza"
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5"
              >
                <FileCheck2 size={15} className="text-emerald-700 dark:text-emerald-400" />
                <span>Evaluar mi CV</span>
              </a>

              <Link
                href={`/simulador-entrevista-ia?puesto=${encodeURIComponent(job.title)}&entidad=${encodeURIComponent(job.entity_name)}`}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5"
              >
                <UserCheck size={15} className="text-amber-600 dark:text-amber-400" />
                <span>Entrevista IA</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-slate-500 dark:text-slate-400 mr-1">Compartir:</span>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${job.title} - ${job.entity_name} en Convocatorias Perú: ${SITE_URL}/empleos/${job.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/50 text-slate-700 hover:text-emerald-800 dark:text-slate-300 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 transition-colors font-medium"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${SITE_URL}/empleos/${job.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors font-medium"
                >
                  Facebook
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(`${SITE_URL}/empleos/${job.slug}`)}&text=${encodeURIComponent(`${job.title} - ${job.entity_name} en Convocatorias Perú`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors font-medium"
                >
                  Telegram
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${SITE_URL}/empleos/${job.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors font-medium"
                >
                  LinkedIn
                </a>
              </div>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Fuente oficial: <strong className="text-slate-700 dark:text-slate-200">{officialPortalHost}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Top Leaderboard / High Viewability AdSlot */}
        {canShowAds ? <AdBannerSlot type="leaderboard" className="my-2" /> : null}

        {/* Content Section Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Main Details Body */}
          <div className="lg:col-span-2 space-y-8">

            {/* Documentos y Etapas Oficiales del Concurso (Directorio Oficial Verificado) */}
            <AiBasesResolver
              key={job.id || job.slug}
              slug={job.slug}
              jobTitle={job.title}
              entityName={job.entity_name}
              region={job.region}
              startDate={job.start_date}
              endDate={job.end_date}
              initialDocuments={job.official_documents}
              canonicalPortalUrl={cleanApplyUrl}
              canonicalPortalName={job.official_portal_name || job.entity_name}
            />
            
            {/* Plazas y Bases Oficiales Individuales (PortalTrabajos / Gob.pe) */}
            <PlazasList
              slug={job.slug}
              plazas={
                job.plazas && job.plazas.length > 0
                  ? job.plazas
                  : [
                      {
                        cas_code: job.title.match(/CAS\s*N[ºo°]?\s*\d+/i)?.[0] || 'CAS Nº 01',
                        title: job.title,
                        education: job.requirements.find(r => /formaci[oó]n|t[ií]tulo|bachiller|egresad|estudios|secundaria|t[eé]cnico/i.test(r)) || `Nivel académico requerido: ${job.education_level}`,
                        experience: job.requirements.find(r => /experiencia/i.test(r)) || 'Experiencia laboral acreditada en el sector público o privado.',
                        salary: job.salary_text,
                        bases_url: job.bases_pdf_url || `/api/bases-doc/${encodeURIComponent(job.slug)}`
                      }
                    ]
              }
              entityName={job.entity_name}
              defaultApplyUrl={job.apply_url}
              globalBasesPdfUrl={
                hasDistinctPlazaBases ? undefined : (
                  (job.bases_pdf_url && (
                    job.bases_pdf_url.toLowerCase().includes('.pdf') ||
                    job.bases_pdf_url.toLowerCase().includes('drive.google.com') ||
                    job.bases_pdf_url.toLowerCase().includes('docs.google.com')
                  )) ? job.bases_pdf_url : (
                    job.plazas?.find(p => p.bases_url && (
                      p.bases_url.toLowerCase().includes('.pdf') ||
                      p.bases_url.toLowerCase().includes('drive.google.com') ||
                      p.bases_url.toLowerCase().includes('docs.google.com')
                    ))?.bases_url || `/api/bases-doc/${encodeURIComponent(job.slug)}`
                  )
                )
              }
              anexosUrl={job.anexos_url}
            />

            {/* Visor Oficial de PDF / Google Drive Incrustado (solo cuando existe archivo PDF/Drive oficial real) */}
            {cleanBasesUrl && isBasesDoc && (
              <div className="p-5 sm:p-7 rounded-2xl space-y-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <FileText className="text-emerald-700 dark:text-emerald-400 shrink-0" size={20} />
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white">
                        Vista Previa del PDF Oficial {hasDistinctPlazaBases ? `— ${job.plazas![0].title}` : ''}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Documento oficial original emitido por {job.entity_name}.
                      </p>
                    </div>
                  </div>
                  <a
                    href={
                      cleanBasesUrl.includes('drive.google.com/file/d/')
                        ? cleanBasesUrl.replace(/drive\.google\.com\/file\/d\/([^\/?#]+).*/, 'https://drive.google.com/file/d/$1/preview')
                        : cleanBasesUrl
                    }
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 self-start sm:self-center shrink-0"
                  >
                    <span>Abrir PDF Original</span>
                    <ExternalLink size={12} />
                  </a>
                </div>

                {cleanBasesUrl.includes('drive.google.com') || cleanBasesUrl.includes('docs.google.com') ? (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-[520px] bg-slate-100 dark:bg-slate-950">
                    <iframe
                      src={
                        cleanBasesUrl.includes('drive.google.com/file/d/')
                          ? cleanBasesUrl.replace(/drive\.google\.com\/file\/d\/([^\/?#]+).*/, 'https://drive.google.com/file/d/$1/preview')
                          : cleanBasesUrl
                      }
                      className="w-full h-full border-0"
                      title={`Bases Oficiales - ${job.title}`}
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-[520px] bg-white">
                    <iframe
                      src={`/api/bases-doc/${encodeURIComponent(job.slug)}?raw_pdf=1&file_url=${encodeURIComponent(cleanBasesUrl)}`}
                      className="w-full h-full border-0 bg-white"
                      title={`Visor Oficial de Bases - ${job.title}`}
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Resumen Único y Contexto Institucional de la Convocatoria */}
            <div className="p-6 sm:p-8 rounded-2xl space-y-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                <FileText className="text-emerald-600 dark:text-emerald-400" size={22} />
                <span>Resumen Ejecutivo: {job.title} en {job.entity_name}</span>
              </h2>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {job.entity_name} abrió el proceso de selección <strong className="text-slate-900 dark:text-white">{job.title}</strong> bajo el régimen{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">{job.sector_type}</strong> en <strong className="text-slate-900 dark:text-white">{job.region}</strong>, con{' '}
                <strong>{job.vacancies_count} {job.vacancies_count === 1 ? 'plaza disponible' : 'plazas disponibles'}</strong> y remuneración referencial{' '}
                <strong>{job.salary_text}</strong> (nivel requerido: <strong>{job.education_level}</strong>; recepción programada hasta el <span className="font-mono">{job.end_date}</span>).
                {job.description && !job.description.includes('Consulta las bases y perfiles en PDF en Convocatorias Perú') ? ` ${job.description}` : ''}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block">ENTIDAD CONVOCANTE:</span>
                  <span className="font-bold text-slate-900 dark:text-white block">{job.entity_name}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block">RÉGIMEN Y CATEGORÍA:</span>
                  <span className="font-bold text-amber-700 dark:text-amber-400 block">{job.sector_type} · {job.category}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block">PERFIL FORMATIVO MÍNIMO:</span>
                  <span className="font-bold text-sky-700 dark:text-sky-400 block">{job.education_level}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block">SEDE / COBERTURA:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block">{isRemoteJob ? `Teletrabajo / ${job.region}` : job.region}</span>
                </div>
              </div>
            </div>

            {/* Requisitos Desglosados */}
            <div className="p-6 sm:p-8 rounded-2xl space-y-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                <CheckCircle2 className="text-emerald-600 dark:text-emerald-400" size={22} />
                <span>Requisitos de Postulación</span>
              </h2>

              <div className="space-y-3">
                {job.requirements.map((req, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-2 flex-shrink-0" />
                    <span className="leading-relaxed">{req}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ODPE / Desglose de Plazas Descentralizadas (Si aplica) */}
            {job.odpe_vacancies && job.odpe_vacancies.length > 0 && (
              <div className="p-6 sm:p-8 rounded-2xl space-y-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                  <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                    <MapPin className="text-sky-600 dark:text-sky-400" size={22} />
                    <span>Desglose de Vacantes por ODPE / Provincia</span>
                  </h2>
                  <span className="text-xs font-mono text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 px-3 py-1 rounded-full border border-sky-200 dark:border-sky-800 font-bold">
                    {job.odpe_vacancies.length} Sedes Descentralizadas
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Selecciona la ODPE o sede de tu preferencia para conocer el número de vacantes requeridas y la fecha límite de postulación específica:
                </p>

                <div className="max-h-80 overflow-y-auto pr-2 grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                  {job.odpe_vacancies.map((odpe, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                      <div>
                        <strong className="text-slate-900 dark:text-white block text-sm">{odpe.odpe}</strong>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">Plazo: {odpe.deadline}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold border border-sky-200 dark:border-sky-800 flex-shrink-0">
                        {odpe.count} plazas
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Guía Breve de Postulación y Enlace Oficial */}
            <div className="p-6 sm:p-8 rounded-2xl space-y-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                <CheckCircle2 className="text-emerald-600 dark:text-emerald-400" size={22} />
                <span>Postulación Directa en {job.entity_name}</span>
              </h2>

              <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
                {job.steps_to_apply && job.steps_to_apply.length > 0 ? (
                  <div className="space-y-2.5 font-mono text-xs">
                    {job.steps_to_apply.map((step, idx) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-slate-900/80 border border-emerald-200 dark:border-white/10 text-emerald-800 dark:text-emerald-300">
                        {step}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Para participar en <strong>{job.title}</strong> ({job.sector_type}), revisa las bases específicas de <strong>{job.entity_name}</strong> y presenta tu expediente o ficha de postulación antes del <span className="font-mono font-semibold">{job.end_date}</span>. Si es tu primera postulación al Estado, consulta nuestra{' '}
                    <Link href="/guias/guia-postulacion-cas-2026" className="text-emerald-600 dark:text-emerald-400 underline font-semibold">guía paso a paso para postular en Perú</Link> o compara modalidades en el{' '}
                    <Link href="/comparador-regimenes" className="text-emerald-600 dark:text-emerald-400 underline font-semibold">comparador de regímenes laborales</Link>.
                  </p>
                )}

                {/* Primary Redirection Box */}
                <div className="p-6 rounded-2xl bg-slate-900 dark:bg-[#0d1424] border border-slate-800 text-center space-y-4 text-white">
                  <h3 className="font-display font-bold text-lg text-white">
                    Portal Oficial: {job.entity_name}
                  </h3>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <a
                      href={cleanApplyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-display text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Postular en {job.official_portal_name || job.entity_name}</span>
                      <ExternalLink size={15} />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* AI CV Matcher Tool */}
            <CvMatcherTool
              requirements={job.requirements}
              jobTitle={job.title}
              entityName={job.entity_name}
              educationLevel={job.education_level}
            />
          </div>

          {/* Sticky Sidebar Area */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            {/* Clean Unified Official Access Card */}
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                    Acceso Oficial Directo
                  </h2>
                  <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mt-0.5 truncate max-w-[230px]">
                    {officialPortalHost}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold shrink-0">
                  Verificado
                </span>
              </div>

              <div className="space-y-2.5">
                <a
                  href={cleanApplyUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold font-display text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Globe size={16} />
                  <span>{isSearchFallbackApply ? 'Buscar en Gob.pe 2026' : 'Postular en Portal Oficial'}</span>
                  <ExternalLink size={14} />
                </a>

                {cleanBasesUrl && isBasesDoc ? (
                  <a
                    href={cleanBasesUrl}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileText size={14} />
                    <span>Descargar Bases Oficiales (PDF)</span>
                    <ExternalLink size={12} />
                  </a>
                ) : (
                  <a
                    href="#documentos-oficiales"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileText size={14} className="text-emerald-700 dark:text-emerald-400" />
                    <span>Ver Todos los Enlaces Oficiales</span>
                  </a>
                )}

                {job.slug.startsWith('servir-') && (
                  <a
                    href={`/api/bases-doc/${encodeURIComponent(job.slug)}?format=docx`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileText size={14} />
                    <span>Word Oficial SERVIR (.docx)</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {extraOfficialLinks.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-mono uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Documentos complementarios
                  </p>
                  <div className="space-y-1.5">
                    {extraOfficialLinks.map((item) => {
                      const ItemIcon =
                        item.kind === 'cronograma'
                          ? Calendar
                          : item.kind === 'guia'
                            ? BookOpen
                            : item.kind === 'resultados'
                              ? ClipboardCheck
                              : FileText;
                      return (
                        <a
                          key={item.url}
                          href={item.url}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="w-full px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="flex items-center gap-2 min-w-0 truncate">
                            <ItemIcon size={14} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <ExternalLink size={12} className="text-slate-400 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                <ShieldCheck size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Postulación 100% gratuita y directa en la web oficial de <strong className="text-slate-800 dark:text-slate-200">{job.entity_name}</strong>. Convocatorias Perú nunca solicita cobros ni intermediarios.
                </p>
              </div>
            </div>

            {/* Sidebar Ad / Sponsor Slot */}
            {canShowAds ? <AdBannerSlot type="sidebar" /> : null}
          </aside>
        </div>

        {/* Bottom Horizontal Ad Slot */}
        {canShowAds ? <AdBannerSlot type="billboard" /> : null}

        {/* Other Related Convocatorias Grid */}
        {relatedJobs.length > 0 && (
          <div className="space-y-6 pt-8 border-t border-slate-200 dark:border-white/10">
            <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              Otras convocatorias que te pueden interesar
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedJobs.map((rJob) => (
                <JobCard key={rJob.id} job={rJob} />
              ))}
            </div>
          </div>
        )}

        {/* Sticky Mobile Action Bar (Fixed bottom CTA on mobile devices) */}
        <div 
          id="mobile-job-cta"
          className="fixed bottom-0 left-0 right-0 z-40 p-3 sm:hidden bg-white/95 dark:bg-[#070a12]/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 shadow-[0_-10px_30px_rgba(0,0,0,0.15)] dark:shadow-[0_-10px_30px_rgba(0,0,0,0.7)]"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
        >
          <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div className="min-w-0 flex-1">
              <span className="text-xs font-mono font-extrabold text-emerald-600 dark:text-emerald-400 block truncate">
                {job.salary_text}
              </span>
              <span className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block truncate">
                {job.entity_name}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={
                  cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases
                    ? cleanBasesUrl
                    : '#documentos-oficiales'
                }
                target={cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases ? '_blank' : undefined}
                rel={cleanBasesUrl && isBasesDoc && !hasDistinctPlazaBases ? 'nofollow noopener noreferrer' : undefined}
                className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold font-mono text-xs border border-slate-200 dark:border-white/10 flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
              >
                <FileText size={14} className="text-emerald-700 dark:text-emerald-400" />
                <span>Bases</span>
              </a>
              <a
                href={cleanApplyUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold font-display text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
              >
                <span>Postular</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
