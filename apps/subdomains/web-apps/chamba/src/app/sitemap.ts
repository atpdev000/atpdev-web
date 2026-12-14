import { MetadataRoute } from 'next';
import { getJobPostings, getOrganizations, resolveEntitySlug } from '@atpdev/database';
import { SITE_URL } from '@/lib/siteConfig';
import { getAllGuias } from '@/data/guias';
import { isEnrichedJobPosting } from '@/lib/jobQuality';

// Cache ISR de 15 minutos: acelera Googlebot de ~1.8s a <30ms manteniendo el catálogo fresco
export const revalidate = 900;

const REGION_MATCH_MAP: Record<string, string> = {
  amazonas: 'amazonas',
  ancash: 'ancash',
  apurimac: 'apurimac',
  arequipa: 'arequipa',
  ayacucho: 'ayacucho',
  cajamarca: 'cajamarca',
  callao: 'callao',
  cusco: 'cusco',
  huancavelica: 'huancavelica',
  huanuco: 'huanuco',
  ica: 'ica',
  junin: 'junin',
  'la-libertad': 'la libertad',
  lambayeque: 'lambayeque',
  lima: 'lima',
  loreto: 'loreto',
  'madre-de-dios': 'madre de dios',
  moquegua: 'moquegua',
  pasco: 'pasco',
  piura: 'piura',
  puno: 'puno',
  'san-martin': 'san martin',
  tacna: 'tacna',
  tumbes: 'tumbes',
  ucayali: 'ucayali',
  remoto: 'remoto',
};

const CATEGORIA_MATCH_MAP: Record<string, string> = {
  cas: 'cas',
  '728': '728',
  '276': '276',
  privado: 'privado',
  practicas: 'practicas',
  locacion: 'locacion',
};

function normalizeText(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [jobs, organizations] = await Promise.all([
    getJobPostings(),
    getOrganizations(),
  ]);
  const guias = getAllGuias();
  const baseUrl = SITE_URL;

  const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

  const activeJobs = jobs.filter((job) => {
    if (job.status !== 'Vigente') return false;
    const isExpired = Boolean(job.end_date && job.end_date.trim() < todayIso);
    return !isExpired;
  });

  const enrichedJobs = activeJobs.filter(isEnrichedJobPosting);

  // Evita enviar múltiples clones idénticos (mismo título + entidad + región + cierre) en el sitemap
  const seenJobSignatures = new Set<string>();
  const uniqueEnrichedJobs = enrichedJobs.filter((job) => {
    const sig = [
      normalizeText(job.title || ''),
      normalizeText(job.entity_name || ''),
      normalizeText(job.region || ''),
      (job.end_date || '').trim(),
    ].join('|');
    if (seenJobSignatures.has(sig)) return false;
    seenJobSignatures.add(sig);
    return true;
  });

  const jobUrls = uniqueEnrichedJobs.map((job) => ({
    url: `${baseUrl}/empleos/${job.slug}`,
    lastModified: new Date(job.created_at || Date.now()),
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }));

  const guiasUrls = guias.map((guia) => ({
    url: `${baseUrl}/guias/${guia.slug}`,
    lastModified: new Date(guia.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.95,
  }));

  // High-depth editorial & Pillar tool routes
  const toolUrls = [
    '/empleos',
    '/trabajo-remoto',
    '/guias',
    '/calculadora-sueldo',
    '/crear-cv-cas',
    '/plantillas-anexos',
    '/preguntas-entrevista-cas',
    '/comparador-regimenes',
    '/match-cv',
    '/simulador-entrevista-ia',
    '/quienes-somos',
    '/organizaciones',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.95,
  }));

  // Indexar todas las regiones del Perú que cuenten con >= 5 convocatorias vigentes enriquecidas
  const regionUrls = Object.entries(REGION_MATCH_MAP)
    .filter(([regionKey, regionName]) => {
      const count = enrichedJobs.filter((job) => {
        const jobRegion = normalizeText(job.region || '');
        if (regionKey === 'remoto') {
          return jobRegion.includes('remoto') || jobRegion.includes('nacional') || jobRegion.includes('teletrabajo');
        }
        if (regionKey === 'lima') {
          return jobRegion.includes('lima') || jobRegion.includes('callao');
        }
        return jobRegion.includes(regionName);
      }).length;
      return count >= 5;
    })
    .map(([region]) => ({
      url: `${baseUrl}/empleos/en/${region}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.85,
    }));

  const categoriaUrls = Object.entries(CATEGORIA_MATCH_MAP)
    .filter(([, sectorMatch]) =>
      enrichedJobs.filter((job) => normalizeText(job.sector_type || '').includes(sectorMatch)).length >= 3
    )
    .map(([cat]) => ({
      url: `${baseUrl}/convocatorias/${cat}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.85,
    }));

  const activeEntitySlugs = new Set<string>();
  const entityActiveCounts = new Map<string, number>();
  for (const job of activeJobs) {
    const slug = resolveEntitySlug(job.entity_name || '');
    if (slug) {
      entityActiveCounts.set(slug, (entityActiveCounts.get(slug) || 0) + 1);
      if ((entityActiveCounts.get(slug) || 0) >= 2) {
        activeEntitySlugs.add(slug);
      }
    }
  }

  const entityUrls = organizations
    .filter((org) => org.slug && org.jobCount >= 2 && activeEntitySlugs.has(org.slug))
    .slice(0, 60)
    .map((org) => ({
      url: `${baseUrl}/entidad/${org.slug}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.88,
    }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'hourly' as const,
      priority: 1.0,
    },
    ...toolUrls,
    ...guiasUrls,
    ...regionUrls,
    ...categoriaUrls,
    ...entityUrls,
    ...jobUrls,
  ];
}
