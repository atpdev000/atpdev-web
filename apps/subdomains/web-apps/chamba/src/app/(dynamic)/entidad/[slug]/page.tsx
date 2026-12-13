import type { Metadata } from 'next';
import Link from 'next/link';
import { permanentRedirect } from 'next/navigation';
import {
  getOrganizations,
  getJobsByOrganizationSlug,
  isCompetitorUrl,
} from '@atpdev/database';
import {
  Building2,
  Briefcase,
  Users,
  MapPin,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  FileCheck2,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { EntityLogo } from '@/components/EntityLogo';
import { resolveEntityLogoCandidates } from '@/lib/logoResolver';
import { JobCard } from '@/components/JobCard';
import { AdBannerSlot } from '@/components/AdBannerSlot';
import WhatsAppSubscribeWidget from '@/components/WhatsAppSubscribeWidget';
import { SITE_URL } from '@/lib/siteConfig';

export const revalidate = 1800; // 30 min ISR
export const dynamicParams = true;

export async function generateStaticParams() {
  const orgs = await getOrganizations();
  return orgs
    .filter((o) => o.jobCount >= 1 && o.slug && o.slug.length > 1)
    .slice(0, 45)
    .map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { organization, jobs } = await getJobsByOrganizationSlug(slug);

  if (!organization) {
    return {
      title: 'Entidad no encontrada | Convocatorias Perú',
      robots: { index: false, follow: true },
    };
  }

  const year = new Date().getFullYear();
  const totalVacancies = jobs.reduce((acc, j) => acc + (j.vacancies_count || 1), 0);
  const title = `Convocatorias ${organization.shortName} ${year}: ${jobs.length} ${
    jobs.length === 1 ? 'Plaza Vigente' : 'Plazas Vigentes'
  }`;
  const description = `Consulta las ${jobs.length} convocatorias vigentes en ${organization.name} (${totalVacancies} vacantes abiertas en Perú). Descarga bases oficiales en PDF, requisitos, sueldos y postula en el portal institucional.`;
  const canonicalUrl = `${SITE_URL}/entidad/${organization.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: jobs.length > 0,
      follow: true,
    },
    openGraph: {
      title: `${title} | Convocatorias Perú`,
      description,
      url: canonicalUrl,
      siteName: 'Convocatorias Perú',
      locale: 'es_PE',
      type: 'website',
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `Convocatorias ${organization.shortName} ${year}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Convocatorias Perú`,
      description,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}

export default async function EntidadDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ organization, jobs }, allOrgs] = await Promise.all([
    getJobsByOrganizationSlug(slug),
    getOrganizations(),
  ]);

  if (!organization) {
    // Slug antiguo o inexistente: redirección 308 al directorio (evita 404 en Search Console)
    permanentRedirect('/organizaciones');
  }

  const year = new Date().getFullYear();
  const totalVacancies = jobs.reduce((acc, j) => acc + (j.vacancies_count || 1), 0);
  const regions = Array.from(new Set(jobs.map((j) => j.region).filter(Boolean)));
  const sectors = Array.from(new Set(jobs.map((j) => j.sector_type).filter(Boolean)));

  const safeOfficialUrl =
    organization.officialUrl &&
    organization.officialUrl.startsWith('http') &&
    !isCompetitorUrl(organization.officialUrl)
      ? organization.officialUrl
      : jobs.find((j) => j.apply_url && j.apply_url.startsWith('http') && !isCompetitorUrl(j.apply_url))
          ?.apply_url;

  const relatedOrgs = allOrgs
    .filter((o) => o.slug !== organization.slug && o.jobCount >= 1)
    .slice(0, 12);

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Organizaciones', item: `${SITE_URL}/organizaciones` },
      {
        '@type': 'ListItem',
        position: 3,
        name: organization.shortName,
        item: `${SITE_URL}/entidad/${organization.slug}`,
      },
    ],
  };

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Convocatorias vigentes en ${organization.name} (${year})`,
    numberOfItems: jobs.length,
    itemListElement: jobs.slice(0, 24).map((job, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: job.title,
      url: `${SITE_URL}/empleos/${job.slug}`,
    })),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Ruta de navegación" className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Link href="/" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
          Inicio
        </Link>
        <ChevronRight size={12} className="text-slate-400" />
        <Link href="/organizaciones" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
          Entidades
        </Link>
        <ChevronRight size={12} className="text-slate-400" />
        <span className="text-slate-800 dark:text-slate-200 font-semibold truncate">
          {organization.shortName}
        </span>
      </nav>

      {/* Institutional Hero Card */}
      <header className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <EntityLogo
              entityName={organization.name}
              logoUrl={organization.logo}
              candidates={resolveEntityLogoCandidates(organization.name, organization.logo)}
              size="lg"
              priority
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
                  {organization.category}
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <ShieldCheck size={14} />
                  <span>Portal verificado</span>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight leading-tight">
                Convocatorias {organization.shortName} {year}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {organization.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {safeOfficialUrl && (
              <a
                href={safeOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-xs"
              >
                <span>Portal oficial</span>
                <ExternalLink size={14} />
              </a>
            )}
            <Link
              href="/match-cv"
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <FileCheck2 size={15} />
              <span>Cotejar mi CV</span>
            </Link>
          </div>
        </div>

        {/* Key Institutional Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Briefcase size={13} className="text-emerald-700 dark:text-emerald-400" />
              <span>Convocatorias vigentes</span>
            </div>
            <div className="text-2xl font-bold font-display text-slate-900 dark:text-white mt-1 tabular-nums">
              {jobs.length}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Users size={13} className="text-emerald-700 dark:text-emerald-400" />
              <span>Vacantes abiertas</span>
            </div>
            <div className="text-2xl font-bold font-display text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {totalVacancies.toLocaleString('es-PE')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Building2 size={13} className="text-slate-500" />
              <span>Regímenes activos</span>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-1.5 truncate">
              {sectors.length > 0 ? sectors.join(', ') : 'CAS 1057 / Público'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <MapPin size={13} className="text-slate-500" />
              <span>Regiones</span>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-1.5 truncate">
              {regions.length > 0
                ? `${regions.slice(0, 2).join(', ')}${regions.length > 2 ? ` +${regions.length - 2}` : ''}`
                : 'Nacional'}
            </div>
          </div>
        </div>
      </header>

      <AdBannerSlot type="leaderboard" />

      {/* Active Job Listings */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white">
            Plazas abiertas en {organization.shortName}
          </h2>
          <Link
            href="/empleos"
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
          >
            <span>Ver buscador general</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              Por el momento no hay plazas vigentes registradas para {organization.shortName}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Monitoreamos diariamente los portales oficiales del Estado. Revisa las convocatorias activas en otras entidades o suscríbete a las alertas.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/empleos"
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Ver todas las convocatorias vigentes</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {jobs.slice(0, 6).map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>

            {jobs.length > 6 && (
              <>
                <AdBannerSlot type="in-feed" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {jobs.slice(6, 24).map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              </>
            )}

            {jobs.length > 24 && (
              <div className="pt-2 text-center">
                <Link
                  href={`/empleos?q=${encodeURIComponent(organization.shortName)}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs"
                >
                  <span>Ver las {jobs.length} convocatorias de {organization.shortName} en el buscador</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Postulation Guidance + Tools CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-4">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
          <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-white">
            Cómo postular a las convocatorias de {organization.shortName} en {year}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Todas las convocatorias publicadas por <strong>{organization.name}</strong> son gratuitas y se gestionan exclusivamente en su plataforma institucional o mesa de partes oficial. Antes de enviar tu expediente revisa estos pasos:
          </p>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>Descarga las <strong>Bases Oficiales y Anexos</strong> directamente desde cada convocatoria para verificar experiencia general, específica y cursos solicitados.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>Prepara tu <strong>Ficha Resumen de Hoja de Vida (formato SERVIR)</strong> foliada y firmada junto a tus constancias de trabajo y grados registrados en SUNEDU.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>Envía tu postulación con anticipación a la hora de cierre para evitar saturación en la plataforma web oficial.</span>
            </li>
          </ul>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet size={20} />
            </div>
            <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
              Prepara tu CV formato SERVIR gratis
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Arma tu Ficha Resumen CAS en PDF A4 o Word editable en minutos y verifica con qué plazas encaja tu perfil.
            </p>
          </div>
          <div className="space-y-2">
            <Link
              href="/crear-cv-cas"
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Crear CV SERVIR gratis</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/match-cv"
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Comparar mi CV con plazas vigentes</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Related Top Institutions (Internal Linking for SEO) */}
      {relatedOrgs.length > 0 && (
        <section className="space-y-3.5 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              Otras entidades públicas con convocatorias abiertas
            </h2>
            <Link
              href="/organizaciones"
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Ver directorio completo →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {relatedOrgs.map((rel) => (
              <Link
                key={rel.slug}
                href={`/entidad/${rel.slug}`}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-600/60 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors inline-flex items-center gap-2"
              >
                <span>{rel.shortName}</span>
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  {rel.jobCount}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Alerts Widget */}
      <WhatsAppSubscribeWidget />
    </div>
  );
}

