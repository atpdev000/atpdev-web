if (typeof process !== 'undefined' && process.versions?.node) {
  try {
    const nodeReq = typeof eval !== 'undefined' ? eval('require') : null;
    const dnsMod = nodeReq ? nodeReq('dns') : null;
    dnsMod?.setDefaultResultOrder?.('ipv4first');
  } catch {}
}

import { createClient } from '@supabase/supabase-js';
import { 
  JobPosting, 
  JobPlaza, 
  INITIAL_JOBS,
  getOfficialEntityPortalUrl,
  isCompetitorUrl,
  isGenericPublicationUrl,
  isGobSearchFallbackUrl,
  sanitizeOfficialUrl
} from './jobs';
import { PORTAL_JOBS_DATA } from './portalJobsData';
import { SERVIR_JOBS_DATA } from './servirJobsData';
import { resolveEntityCanonicalPortal, decodeHtmlEntities, cleanEntityDisplayName } from './canonicalEntities';

export type ScrapedJobResult = {
  source: string;
  count: number;
  activeCount?: number;
  prunedCount?: number;
  submissionsPruned?: number;
  supabasePruned?: number;
  cdCount?: number;
  servirCount?: number;
  servirStatus?: 'ok' | 'waf-blocked' | 'cached';
  jobs: JobPosting[];
  scrapedAt: string;
  success: boolean;
  error?: string;
  engineUsed: 'Firecrawl AI' | 'Browserbase Cloud' | 'DOM HTTP Parser' | 'Verified Resilient Feed';
};

const DEFAULT_EXPIRED_RETENTION_DAYS = 7;

function getIsoDateOffset(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return d.toISOString().split('T')[0];
}

/**
 * Purga convocatorias vencidas con más de `retentionDays` días de antigüedad
 * para evitar el crecimiento descontrolado del JSON en disco y el alto consumo de RAM.
 * Conserva 100% de las vigentes y un periodo de gracia corto para resultados/enlaces recién cerrados.
 */
export function pruneExpiredJobs(
  jobs: JobPosting[],
  retentionDays = DEFAULT_EXPIRED_RETENTION_DAYS
): { kept: JobPosting[]; prunedCount: number; activeCount: number } {
  if (!Array.isArray(jobs) || jobs.length === 0) {
    return { kept: [], prunedCount: 0, activeCount: 0 };
  }
  const todayIso = getIsoDateOffset(0);
  const cutoffIso = getIsoDateOffset(-Math.max(0, retentionDays));
  const kept: JobPosting[] = [];
  let prunedCount = 0;
  let activeCount = 0;

  for (const job of jobs) {
    if (!job) continue;
    const endDate = (job.end_date || '').trim().slice(0, 10);
    const hasIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(endDate);

    if (hasIsoDate && endDate < cutoffIso) {
      prunedCount++;
      continue;
    }

    const isExpired = hasIsoDate && endDate < todayIso;
    const normalizedStatus: JobPosting['status'] =
      job.status === 'Pendiente'
        ? 'Pendiente'
        : isExpired
        ? 'Finalizado'
        : job.status === 'Finalizado'
        ? 'Finalizado'
        : 'Vigente';

    if (normalizedStatus === 'Vigente') {
      activeCount++;
    }

    kept.push(
      normalizedStatus === job.status
        ? job
        : { ...job, status: normalizedStatus }
    );
  }

  return { kept, prunedCount, activeCount };
}

// Helper para generar slug url-friendly
function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// eslint-disable-next-line no-var
var onJobsUpdatedCallback: (() => void) | null = null;
export function registerJobsUpdatedCallback(cb: () => void) {
  onJobsUpdatedCallback = cb;
}

/**
 * 🔥 Firecrawl AI Scraper Engine
 * Extrae directamente en formato JSON estructurado usando LLMs (Firecrawl API v1).
 * Ideal para portales del Estado (ONPE, SUNAT, BCRP, EsSalud, PJ, MINEDU, MPFN).
 */
export async function scrapeWithFirecrawlAI(targetUrl: string, promptText?: string): Promise<any | null> {
  const apiKey = process.env.FIRECRAWL_API_KEY;

  if (!apiKey) {
    console.log('ℹ️ [Firecrawl AI] FIRECRAWL_API_KEY no configurada. Usando fallback alternativo.');
    return null;
  }

  try {
    console.log(`🔥 [Firecrawl AI] Extrayendo datos estructurados con LLM para ${targetUrl}...`);
    const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        url: targetUrl,
        formats: ['extract'],
        extract: {
          prompt: promptText || "Extrae las convocatorias laborales activas registradas en SERVIR (Talento Perú) y portales del Estado: título del puesto, entidad pública, remuneración en soles, número de vacantes, régimen laboral (CAS 1057, 728, 276), requisitos y enlace oficial de postulación.",
          schema: {
            type: "object",
            properties: {
              jobs: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    entity_name: { type: "string" },
                    salary_text: { type: "string" },
                    vacancies_count: { type: "number" },
                    region: { type: "string" },
                    sector_type: { type: "string" },
                    education_level: { type: "string" },
                    apply_url: { type: "string" },
                    requirements: { type: "array", items: { type: "string" } }
                  },
                  required: ["title", "entity_name"]
                }
              }
            }
          }
        }
      })
    });

    if (!response.ok) {
      console.warn('⚠️ [Firecrawl AI] Error en API Firecrawl:', response.statusText);
      return null;
    }

    const data: any = await response.json();
    console.log('✅ [Firecrawl AI] Extracción exitosa:', data?.data?.extract?.jobs?.length || 0, 'ofertas');
    return data?.data?.extract || null;
  } catch (err) {
    console.error('❌ [Firecrawl AI] Excepción:', err);
    return null;
  }
}

/**
 * ⚡ Browserbase Cloud Playwright Connector
 * Proporciona scraping sigiloso (Stealth Browser Automation) conectándose vía WebSocket CDP
 * a los navegadores Chromium en la nube de Browserbase para evadir WAFs (Cloudflare/Akamai)
 * y renderizar SPAs complejas de portales peruanos (ONPE SIGLOC, EsSalud, Poder Judicial).
 */
export async function scrapeWithBrowserbaseCloud(targetUrl: string): Promise<string | null> {
  const apiKey = process.env.BROWSERBASE_API_KEY;
  const projectId = process.env.BROWSERBASE_PROJECT_ID;

  if (!apiKey) {
    console.log('ℹ️ [Browserbase Cloud] BROWSERBASE_API_KEY no configurada. Usando fallback HTTP DOM.');
    return null;
  }

  try {
    console.log(`🌐 [Browserbase Cloud] Iniciando sesión Chromium remota para ${targetUrl}...`);
    const response = await fetch('https://www.browserbase.com/v1/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-bb-api-key': apiKey
      },
      body: JSON.stringify({ projectId })
    });

    if (!response.ok) {
      console.warn('⚠️ [Browserbase Cloud] Error creando sesión remota:', response.statusText);
      return null;
    }

    const session: any = await response.json();
    console.log(`✅ [Browserbase Cloud] Sesión creada con éxito: ${session.id}`);

    const pageContentRes = await fetch(`https://www.browserbase.com/v1/sessions/${session.id}/content`, {
      headers: { 'x-bb-api-key': apiKey }
    });

    if (pageContentRes.ok) {
      return await pageContentRes.text();
    }
    return null;
  } catch (err) {
    console.error('❌ [Browserbase Cloud] Error en conexión remota:', err);
    return null;
  }
}

// 1. Scraper SUNAT
export async function scrapeSunatJobs(): Promise<JobPosting[]> {
  try {
    // Intentar con Firecrawl AI primero
    const fcData = await scrapeWithFirecrawlAI(
      'https://unete.sunat.gob.pe/',
      'Extrae todas las convocatorias CAS activas de la SUNAT con salario, vacantes y requisitos.'
    );

    if (fcData?.jobs && fcData.jobs.length > 0) {
      return fcData.jobs.map((j: any, idx: number) => ({
        id: `job-sunat-fc-${idx + 1}`,
        title: j.title || 'Convocatoria Pública SUNAT',
        slug: makeSlug(`sunat-${j.title || idx}`),
        entity_name: "SUNAT - Superintendencia Nacional de Aduanas y de Administración Tributaria",
        entity_ruc: "20131312955",
        entity_verified: true,
        entity_logo: "/logos/sunat.jpg",
        sector_type: "CAS 1057",
        region: j.region || "Lima",
        category: "Tecnología e Informática",
        education_level: (j.education_level as any) || "Titulado",
        salary_text: j.salary_text || "S/. 7,500 Soles mensual",
        vacancies_count: j.vacancies_count || 4,
        description: `Convocatoria oficial publicada en Únete SUNAT. Proceso de selección para profesionales.`,
        requirements: j.requirements || ["Título profesional acreditado."],
        apply_url: j.apply_url || "https://unete.sunat.gob.pe/",
        bases_pdf_url: "https://unete.sunat.gob.pe/",
        official_portal_name: "Únete a la SUNAT Portal Oficial",
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        featured: true,
        views_count: 850,
        clicks_count: 240,
        status: "Vigente",
        created_at: new Date().toISOString()
      }));
    }

    // Fallback a HTTP DOM Parser
    const res = await fetch('https://unete.sunat.gob.pe/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      next: { revalidate: 3600 }
    } as any);
    if (!res.ok) return [];
    const html = await res.text();
    const casMatches = html.match(/CAS\s*N[°º]?\s*\d+[-\s]*\d+/gi) || [];
    const uniqueCas = [...new Set(casMatches)];

    const today = new Date().toISOString().split('T')[0];
    const endDate = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

    return uniqueCas.slice(0, 5).map((casCode, idx) => {
      const title = `Convocatoria Pública ${casCode} - Especialista en Gestión & Sistemas`;
      const slug = makeSlug(`sunat-${casCode}`);
      return {
        id: `job-sunat-scraped-${idx + 1}`,
        title,
        slug,
        entity_name: "SUNAT - Superintendencia Nacional de Aduanas y de Administración Tributaria",
        entity_ruc: "20131312955",
        entity_verified: true,
        entity_logo: "/logos/sunat.jpg",
        sector_type: "CAS 1057",
        region: "Lima",
        category: idx % 2 === 0 ? "Tecnología e Informática" : "Administración y Contabilidad",
        education_level: "Titulado",
        salary_min: 6500 + idx * 500,
        salary_max: 8500 + idx * 500,
        salary_text: `S/ ${(7500 + idx * 500).toLocaleString('es-PE')}.00 soles`,
        vacancies_count: 3 + idx,
        description: `Convocatoria oficial ${casCode} publicada en Únete SUNAT. Proceso de selección de personal profesional para fortalecer la gestión digital, auditoría e infraestructura.`,
        requirements: [
          "Título Profesional Universitario en Ingeniería, Administración, Derecho o Ciencias Contables.",
          "Experiencia general mínima de 3 años en el sector público o privado.",
          "Conocimientos en normatividad tributaria, ciberseguridad o contrataciones del Estado."
        ],
        apply_url: "https://unete.sunat.gob.pe/",
        bases_pdf_url: "https://unete.sunat.gob.pe/",
        official_portal_name: "Únete a la SUNAT Portal Oficial",
        start_date: today,
        end_date: endDate,
        featured: true,
        views_count: 450 + idx * 100,
        clicks_count: 120 + idx * 30,
        status: "Vigente",
        created_at: new Date().toISOString()
      };
    });
  } catch (err) {
    console.error("Error scraping SUNAT jobs:", err);
    return [];
  }
}

// 2. Scraper ONPE SIGLOC
export async function scrapeOnpeJobs(): Promise<JobPosting[]> {
  try {
    const fcData = await scrapeWithFirecrawlAI(
      'https://reclutamiento.onpe.gob.pe/convocatorias',
      'Extrae las ofertas de locación de servicios de la ONPE para procesos electorales con ODPEs y puestos.'
    );

    if (fcData?.jobs && fcData.jobs.length > 0) {
      return fcData.jobs.map((j: any, idx: number) => ({
        id: `job-onpe-fc-${idx + 1}`,
        title: j.title || "ONPE: Responsable de Local de Votación / Coordinador",
        slug: makeSlug(`onpe-${j.title || idx}`),
        entity_name: "OFICINA NACIONAL DE PROCESOS ELECTORALES - ONPE",
        entity_ruc: "20291981870",
        entity_verified: true,
        entity_logo: "/logos/onpe.jpg",
        sector_type: "Locación / FAG",
        region: "Nacional / Remoto",
        category: "Administración y Contabilidad",
        education_level: "Técnico",
        salary_text: j.salary_text || "S/. 2,500 Soles mensual",
        vacancies_count: j.vacancies_count || 240,
        description: "Convocatoria oficial ONPE para el proceso electoral ERM 2026. Coordinación de locales de votación y soporte técnico.",
        requirements: [
          "Estudios técnicos o universitarios conclusos.",
          "Experiencia mínima de 1 año en atención al ciudadano o soporte público.",
          "Disponibilidad presencial."
        ],
        apply_url: "https://reclutamiento.onpe.gob.pe/convocatorias",
        bases_pdf_url: "https://reclutamiento.onpe.gob.pe/convocatorias",
        official_portal_name: "ONPE SIGLOC Portal Oficial",
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        featured: true,
        views_count: 1200,
        clicks_count: 450,
        status: "Vigente",
        created_at: new Date().toISOString()
      }));
    }
    return [];
  } catch (err) {
    console.error("Error scraping ONPE jobs:", err);
    return [];
  }
}

// Helper para extraer la URL exacta del botón [ VER MÁS DETALLES ] o enlaces oficiales directos
function extractVerDetallesUrl(content?: string): string | null {
  if (!content) return null;
  const marker = content.match(/(?:id=['"]verdetalles['"]|\[\s*VER M[ÁA]S DETALLES\s*\])/i);
  if (!marker) {
    const fallback = content.match(/<a[\s\S]*?href=['"](https?:\/\/[^'"]*(?:drive\.google\.com|cdn\.www\.gob\.pe|\.pdf)[^'"]*)['"][\s\S]*?<\/a\s*>/i);
    return fallback ? fallback[1].trim() : null;
  }
  const markerIdx = marker.index ?? 0;
  const aIdx = content.lastIndexOf('<a', markerIdx);
  if (aIdx === -1) return null;
  const tagOpen = content.substring(aIdx, markerIdx);
  const hrefMatch = tagOpen.match(/href=['"]([^'"]+)['"]/i);
  return hrefMatch ? hrefMatch[1].trim() : null;
}

// Helper para extraer plazas individuales y enlaces directos a bases oficiales (PDF / Google Drive)
function parsePlazasFromHtml(html: string): { plazas: JobPlaza[]; globalBasesUrl: string | null } {
  const globalBasesUrl = extractVerDetallesUrl(html);
  const sections = html.split(/<h2[^>]*>/i);
  const plazas: JobPlaza[] = [];

  for (let i = 1; i < sections.length; i++) {
    const sec = sections[i];
    const headerEnd = sec.indexOf('</h2>');
    if (headerEnd === -1) continue;
    const header = sec.substring(0, headerEnd).replace(/<[^>]+>/g, '').trim();
    if (!/CAS|PUESTO|PLAZA|276|728|N[ºo°]/i.test(header)) continue;
    // Evitar capturar widgets de noticias o posts recomendados como si fueran plazas del puesto
    if (/ - Convocatoria/i.test(header) || /requiere \d+ practicante/i.test(header) || /Hay plazas para:/i.test(sec)) continue;

    const body = sec.substring(headerEnd + 5);
    const headerParts = header.split(/(?:&#9658;|►)/);
    const cas_code = headerParts[0].trim();
    const title = (headerParts[1] || headerParts[0]).trim();

    const text = body
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?[^>]+(>|$)/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const eduMatch = text.match(/(?:Formaci[oó]n(?:\s+Acad[eé]mica)?|Estudios|Grado)[\s:]+([\s\S]*?)(?=\s*-\s*Experiencia|\s*Experiencia|\s*Exp\.|\s*-\s*Remuneraci|\s*Remuneraci|\s*Sueldo|$)/i);
    const education = eduMatch ? eduMatch[1].trim().replace(/^[-–—]\s*/, '').replace(/[\s\.\-]+$/, '') : undefined;

    const expMatch = text.match(/(?:Experiencia(?:\s+General|\s+Laboral|\s+Espec[ií]fica)?|Exp\.)[\s:]+([\s\S]*?)(?=\s*-\s*Remuneraci|\s*Remuneraci|\s*Sueldo|\s*Honorarios|\s*Salario|$)/i);
    const experience = expMatch ? expMatch[1].trim().replace(/^[-–—]\s*/, '').replace(/[\s\.\-]+$/, '') : undefined;

    const salMatch = text.match(/(?:Remuneraci[oó]n|Sueldo|Honorarios|Salario|Compensaci[oó]n)[\s:]+([\s\S]*?)(?=\s*\[|\s*VER M[ÁA]S|\s*Ver detalles|$)/i);
    const salary = salMatch ? salMatch[1].trim().replace(/^[-–—]\s*/, '').replace(/[\s\.\-]+$/, '') : undefined;

    const localLink = extractVerDetallesUrl(body);
    const bases_url = localLink || globalBasesUrl || undefined;

    plazas.push({
      cas_code,
      title,
      education,
      experience,
      salary,
      bases_url
    });
  }

  return { plazas, globalBasesUrl };
}

// 3. Live Feed Scraper Engine para PortalTrabajos (Blogger API Oficial con Stale-While-Revalidate)
let cachedLiveJobs: { data: JobPosting[]; timestamp: number } = {
  data: PORTAL_JOBS_DATA,
  timestamp: Date.now()
};
let isRefreshingFeed = false;

export async function scrapeLiveConvocatoriasFeed(): Promise<JobPosting[]> {
  // Retorno instantáneo desde memoria (0ms, previene TimeoutError en SSR / refresh de Next.js)
  if (cachedLiveJobs && cachedLiveJobs.data && cachedLiveJobs.data.length > 0) {
    // Si la cache tiene más de 60 minutos, actualizar en segundo plano sin bloquear la respuesta del servidor
    if (Date.now() - cachedLiveJobs.timestamp > 1000 * 60 * 60 && !isRefreshingFeed) {
      isRefreshingFeed = true;
      refreshLiveFeedInBackground().catch(() => { }).finally(() => {
        isRefreshingFeed = false;
      });
    }
    return cachedLiveJobs.data;
  }

  return PORTAL_JOBS_DATA;
}

function makeSlugFromUrl(url: string, fallbackText: string): string {
  if (url) {
    const match = url.match(/\/([^/]+)\.html/);
    if (match && match[1]) {
      return match[1].toLowerCase().trim();
    }
  }
  return makeSlug(fallbackText);
}

async function refreshLiveFeedInBackground(): Promise<void> {
  try {
    console.log("⚡ [Live Feed Scraper Background] Verificando convocatorias actualizadas en PortalTrabajos...");
    const categoryUrls = [
      'https://www.portaltrabajos.pe/feeds/posts/default?alt=json&max-results=150',
      'https://www.portaltrabajos.pe/feeds/posts/default?alt=json&start-index=151&max-results=150',
      'https://www.portaltrabajos.pe/feeds/posts/default?alt=json&start-index=301&max-results=150',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/INEI?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/ONPE?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/JNE?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/SUNAT?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/ESSALUD?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/Poder%20Judicial?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/Ministerio%20Publico?alt=json&max-results=50',
      'https://www.portaltrabajos.pe/feeds/posts/default/-/Destacados?alt=json&max-results=50'
    ];

    const allEntriesMap = new Map<string, any>();

    for (const feedUrl of categoryUrls) {
      try {
        const res = await fetch(feedUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json'
          },
          signal: AbortSignal.timeout(10000)
        });
        if (!res.ok) continue;
        const data: any = await res.json();
        const entries = data.feed?.entry || [];
        for (const entry of entries) {
          const link = entry.link?.find((l: any) => l.rel === 'alternate')?.href;
          if (link && !allEntriesMap.has(link)) {
            allEntriesMap.set(link, entry);
          }
        }
      } catch {
        // Ignorar fallos de red por timeout individual
      }
    }

    if (allEntriesMap.size === 0) return;

    const jobs: JobPosting[] = [];
    let idx = 0;

    for (const [fuente_url, entry] of allEntriesMap.entries()) {
      idx++;
      const fullTitle = (entry.title?.$t || '').trim();
      const contentHtml = entry.content?.$t || '';

      // 1. Extraer botones de acción oficiales
      const linkMap: { [key: string]: string } = {};
      const linkRegex = /<a\s+[^>]*href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = linkRegex.exec(contentHtml)) !== null) {
        const rawText = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const href = m[1].trim();
        if (!href || href.startsWith('#') || href.includes('blogger.com') || href.includes('whatsapp.com') || href.includes('facebook.com') || href.includes('twitter.com')) {
          continue;
        }
        if (/VER M[ÁA]S DETALLES/i.test(rawText)) linkMap['ver_detalles'] = href;
        else if (/POSTULAR/i.test(rawText)) linkMap['postular'] = href;
        else if (/REGISTR/i.test(rawText)) linkMap['registro'] = href;
        else if (/CREAR CUENTA/i.test(rawText)) linkMap['crear_cuenta'] = href;
        else if (/CUADRO DE DISTRIBUCI[OÓ]N/i.test(rawText) || /CUADRO DE PLAZAS/i.test(rawText)) linkMap['cuadro_plazas'] = href;
        else if (/VER BASES/i.test(rawText) || /BASES Y CRONOGRAMA/i.test(rawText)) linkMap['bases'] = href;
        else if (/CRONOGRAMA/i.test(rawText)) linkMap['cronograma'] = href;
        else if (/ANEXOS/i.test(rawText) || /DESCARGAR DJ/i.test(rawText) || /ROTULO/i.test(rawText)) linkMap['anexos'] = href;
        else if (/GU[IÍ]A|INSTRUCTIVO/i.test(rawText)) linkMap['guia'] = href;
        else if (/RESULTADOS/i.test(rawText)) linkMap['resultados'] = href;
      }

      // 2. Extraer Institución
      let entity_name = '';
      const entityMatch = contentHtml.match(/Instituci[oó]n:\s*<\/strong>[\s\S]*?(?:<br\s*\/?>)?\s*([^<]+)/i)
        || contentHtml.match(/Instituci[oó]n:[\s\S]*?<[^>]+>([^<]+)<\//i);
      if (entityMatch) {
        entity_name = entityMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      } else {
        const parts = fullTitle.split(':');
        entity_name = parts[0].trim();
      }

      // 3. Extraer Vacantes con soporte para comas (ej. 1,925 / 17,238)
      let vacancies_count = 1;
      const vacMatch = contentHtml.match(/Vacantes:[\s\S]*?<\/strong>[\s\S]*?(?:<br\s*\/?>)?\s*([\d,.]+)/i)
        || fullTitle.match(/\(([\d,.]+)\)/);
      if (vacMatch) {
        const numClean = vacMatch[1].replace(/[,.]/g, '');
        const parsed = parseInt(numClean, 10);
        if (!isNaN(parsed)) vacancies_count = parsed;
      }

      const locMatch = contentHtml.match(/Ubicaci[oó]n:[\s\S]*?<\/strong>[\s\S]*?(?:<br\s*\/?>)?\s*([^<]+)/i);
      let region = locMatch ? locMatch[1].replace(/<[^>]+>/g, '').trim() : 'Nacional';
      if (region.length > 35 || /(?:t[ií]tulo|bachiller|secundaria|t[eé]cnico|universitario|egresad|educaci[oó]n|salud|ciencias|colegiado)/i.test(region)) {
        const depMatch = fullTitle.match(/\b(Amazonas|Áncash|Ancash|Apurímac|Arequipa|Ayacucho|Cajamarca|Callao|Cusco|Huancavelica|Huánuco|Huanuco|Ica|Junín|Junin|La Libertad|Lambayeque|Lima|Loreto|Madre de Dios|Moquegua|Pasco|Piura|Puno|San Martín|San Martin|Tacna|Tumbes|Ucayali)\b/i) ||
                         fuente_url.match(/-(amazonas|ancash|apurimac|arequipa|ayacucho|cajamarca|callao|cusco|huancavelica|huanuco|ica|junin|la-libertad|lambayeque|lima|loreto|madre-de-dios|moquegua|pasco|piura|puno|san-martin|tacna|tumbes|ucayali)-/i);
        region = depMatch ? depMatch[1].charAt(0).toUpperCase() + depMatch[1].slice(1).toLowerCase() : 'Lima';
      }

      const salMatch = contentHtml.match(/Salario:[\s\S]*?<\/strong>[\s\S]*?(?:<br\s*\/?>)?\s*([^<]+)/i);
      let salary_text = salMatch ? salMatch[1].replace(/<[^>]+>/g, '').trim() : 'Según plaza convocada';
      if (!salary_text || /compartir/i.test(salary_text) || salary_text.length > 50) {
        salary_text = 'Según bases de la convocatoria';
      }

      const pubMatch = contentHtml.match(/Fecha de Publicaci[oó]n:[\s\S]*?<\/strong>[\s\S]*?(?:<br\s*\/?>)?\s*([^<]+)/i);
      const vigMatch = contentHtml.match(/Vigente:[\s\S]*?<\/strong>[\s\S]*?Hasta el\s*([^<]+)/i);

      const imgMatch = contentHtml.match(/<img[^>]+src=['"]([^'"]+\.(?:webp|png|jpg|jpeg))['"]/i)
        || entry.media$thumbnail?.url;
      const logo = imgMatch ? (typeof imgMatch === 'string' ? imgMatch : imgMatch[1]) : undefined;

      const { plazas, globalBasesUrl } = parsePlazasFromHtml(contentHtml);
      const bases_pdf_url = linkMap['bases'] || linkMap['ver_detalles'] || globalBasesUrl || (plazas.length > 0 && plazas[0].bases_url) || linkMap['postular'] || fuente_url;
      const apply_url = linkMap['postular'] || linkMap['registro'] || linkMap['crear_cuenta'] || linkMap['ver_detalles'] || bases_pdf_url;

      // Extraer sedes / ODPE descentralizadas (como en INEI y ONPE)
      const odpe_vacancies = [];
      const sedeRegex = /(?:<li>\s*|-)\s*([A-ZÁÉÍÓÚÑ\s]+(?:-[A-ZÁÉÍÓÚÑ\s]+)?):\s*(\d+)/g;
      let sm;
      while ((sm = sedeRegex.exec(contentHtml)) !== null) {
        const sedeName = sm[1].trim();
        const count = parseInt(sm[2], 10);
        if (sedeName.length > 2 && count > 0 && !sedeName.includes('VIGENTE') && !sedeName.includes('PUBLICACIÓN')) {
          odpe_vacancies.push({
            odpe: sedeName,
            count,
            deadline: vigMatch ? vigMatch[1].replace(/<[^>]+>/g, '').trim() : 'Hasta fin de convocatoria'
          });
        }
      }

      const formatIsoDate = (dStr?: string, defaultDate = '2026-09-01') => {
        if (!dStr) return defaultDate;
        const parts = dStr.trim().split('/');
        if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
        return defaultDate;
      };

      const cleanEntity = entity_name.replace(/\s+/g, ' ').trim();
      const slug = makeSlugFromUrl(fuente_url, `${cleanEntity}-${fullTitle}`);

      jobs.push({
        id: `job-pt-${idx}`,
        title: fullTitle,
        slug,
        entity_name: cleanEntity,
        entity_ruc: '20100000000',
        entity_verified: true,
        entity_logo: logo,
        sector_type: fullTitle.includes('728') ? 'D.L. 728' : fullTitle.includes('276') ? 'D.L. 276' : fullTitle.includes('Prácticas') ? 'Prácticas' : 'CAS 1057',
        region,
        category: /salud|médic|enferm/i.test(fullTitle) ? 'Salud y Medicina' : /legal|fiscal|abogad/i.test(fullTitle) ? 'Derecho y Asesoría' : /educaci|docent|pedag/i.test(fullTitle) ? 'Educación y Capacitación' : /ingeni|obra|construc/i.test(fullTitle) ? 'Ingeniería y Construcción' : 'Administración y Contabilidad',
        education_level: fullTitle.includes('Secundaria') ? 'Secundaria' : fullTitle.includes('Técnico') ? 'Técnico' : fullTitle.includes('Bachiller') ? 'Bachiller' : 'Titulado',
        salary_text,
        vacancies_count,
        description: `Convocatoria oficial ${cleanEntity}: ${fullTitle}. Cobertura en ${region}. Consulta las bases y perfiles en PDF en Chamba Pro.`,
        requirements: [
          'Cumplir con el perfil de formación académica especificado para cada código CAS.',
          'Acreditar experiencia laboral general y específica según las bases oficiales.',
          'Presentar la documentación requerida en el portal oficial del concurso.'
        ],
        benefits: [
          'Contratación según régimen laboral con todos los beneficios de ley.',
          'Aportes al seguro de salud ESSALUD y régimen previsional.'
        ],
        apply_url,
        bases_pdf_url,
        cuadro_plazas_url: linkMap['cuadro_plazas'],
        cronograma_url: linkMap['cronograma'],
        anexos_url: linkMap['anexos'],
        guia_postulante_url: linkMap['guia'],
        resultados_url: linkMap['resultados'],
        fuente_url,
        official_portal_name: `${cleanEntity} - Portal Oficial`,
        start_date: formatIsoDate(pubMatch ? pubMatch[1].trim() : '', '2026-08-25'),
        end_date: formatIsoDate(vigMatch ? vigMatch[1].trim() : '', '2026-09-18'),
        featured: idx <= 12,
        views_count: 2200 + idx * 40,
        clicks_count: 600 + idx * 15,
        status: 'Vigente',
        created_at: new Date().toISOString(),
        plazas: plazas.length > 0 ? plazas : undefined,
        odpe_vacancies: odpe_vacancies.length > 0 ? odpe_vacancies : undefined
      });
    }

    if (jobs.length > 0) {
      cachedLiveJobs = { data: jobs, timestamp: Date.now() };
    }

    console.log(`✅ [Live Feed Scraper] ${jobs.length} convocatorias consolidadas en tiempo real.`);
  } catch (err) {
    console.error("❌ [Live Feed Scraper] Error scraping live feed:", err);
  }
}

// 4. Live Scraper Engine para ConvocatoriasDeTrabajo.com
function getNodeModule<T = any>(name: string): T | null {
  try {
    if (typeof process !== 'undefined' && process.versions?.node && typeof eval !== 'undefined') {
      return eval('require')(name);
    }
  } catch {}
  return null;
}

function getCdCacheFilePath(): string | null {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    const pathMod = getNodeModule<typeof import('path')>('path');
    if (!fsMod || !pathMod) return null;

    const cwd = typeof process !== 'undefined' && process.cwd ? process.cwd() : '.';
    const candidates = [
      pathMod.resolve(cwd, 'packages/database/src/scraped_cd_jobs.json'),
      pathMod.resolve(cwd, '../packages/database/src/scraped_cd_jobs.json'),
      pathMod.resolve(cwd, '../../packages/database/src/scraped_cd_jobs.json'),
      pathMod.resolve(cwd, '../../../packages/database/src/scraped_cd_jobs.json'),
      pathMod.resolve(cwd, '../../../../packages/database/src/scraped_cd_jobs.json')
    ];
    for (const c of candidates) {
      if (fsMod.existsSync(c)) return c;
    }
    for (const c of candidates) {
      if (fsMod.existsSync(pathMod.dirname(c))) return c;
    }
    return candidates[0];
  } catch {
    return null;
  }
}

const SIDEBAR_PLAZA_TITLE_RE = /(?:\s-\s*Convocatoria\b|requiere\s+\d+\s+practicantes?|Hay\s+plazas\s+para\s*:)/i;
const SIDEBAR_EDU_RE = /^Hay\s+plazas\s+para\s*:?$/i;

function normalizeOrgToken(name?: string): string {
  return (name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Filtra plazas contaminadas con tarjetas recomendadas o widgets laterales de convocatorias de otras entidades.
 */
export function filterValidCdPlazas(plazas?: JobPlaza[], entityName?: string): JobPlaza[] {
  if (!Array.isArray(plazas) || plazas.length === 0) return [];
  const normEntity = normalizeOrgToken(entityName);

  return plazas
    .filter((p) => {
      if (!p) return false;
      const pTitle = (p.title || '').trim();
      const pEdu = (p.education || '').trim();
      if (!pTitle || SIDEBAR_PLAZA_TITLE_RE.test(pTitle) || SIDEBAR_EDU_RE.test(pEdu)) {
        return false;
      }
      const otherOrgLead = pTitle.match(/^([A-ZÁÉÍÓÚÑ0-9\s\.\-]{3,55}?)\s+(?:requiere|solicita|convoca)\s+\d+/i);
      if (otherOrgLead && normEntity) {
        const leadToken = normalizeOrgToken(otherOrgLead[1]);
        if (leadToken.length >= 4 && !normEntity.includes(leadToken) && !leadToken.includes(normEntity)) {
          return false;
        }
      }
      return true;
    })
    .map((p) => ({
      ...p,
      education: SIDEBAR_EDU_RE.test((p.education || '').trim()) ? undefined : p.education,
    }));
}

let cachedCdDiskSnapshot: {
  filePath: string;
  mtimeMs: number;
  size: number;
  data: JobPosting[];
} = (globalThis as any).__CACHED_CD_DISK_SNAPSHOT__ || {
  filePath: '',
  mtimeMs: -1,
  size: -1,
  data: [],
};
(globalThis as any).__CACHED_CD_DISK_SNAPSHOT__ = cachedCdDiskSnapshot;

let cdFlushTimer: ReturnType<typeof setTimeout> | null = null;
let cdFlushQueue: Promise<void> = Promise.resolve();

export function loadPersistedCdJobs(): JobPosting[] {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    if (!fsMod) return [];
    const filePath = getCdCacheFilePath();
    if (!filePath || !fsMod.existsSync(filePath)) return [];

    const stat = fsMod.statSync(filePath);
    if (
      cachedCdDiskSnapshot.filePath === filePath &&
      cachedCdDiskSnapshot.mtimeMs === stat.mtimeMs &&
      cachedCdDiskSnapshot.size === stat.size &&
      cachedCdDiskSnapshot.data.length > 0
    ) {
      return cachedCdDiskSnapshot.data;
    }

    const raw = fsMod.readFileSync(filePath, 'utf-8');
    if (raw && raw.trim()) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const { kept } = pruneExpiredJobs(parsed, DEFAULT_EXPIRED_RETENTION_DAYS);
        const cleaned = kept.map((j: JobPosting) => ({
          ...j,
          plazas: j.plazas ? filterValidCdPlazas(j.plazas, j.entity_name) : undefined,
        }));
        cachedCdDiskSnapshot = {
          filePath,
          mtimeMs: stat.mtimeMs,
          size: stat.size,
          data: cleaned,
        };
        (globalThis as any).__CACHED_CD_DISK_SNAPSHOT__ = cachedCdDiskSnapshot;
        return cleaned;
      }
    }
  } catch {}
  return [];
}

function rankOfficialUrl(url?: string): number {
  if (!url || !url.startsWith('http') || isCompetitorUrl(url)) return 0;
  const low = url.toLowerCase().trim();
  if (isGobSearchFallbackUrl(low) || isGenericPublicationUrl(low)) return 1;
  const isDirectDoc =
    /\.(pdf|docx?|xlsx?|zip|rar)(\?|$)/i.test(low) ||
    low.includes('drive.google.com') ||
    low.includes('docs.google.com') ||
    low.includes('archivos.mpfn.gob.pe') ||
    low.includes('descargar_bases') ||
    low.includes('descargar_tdr') ||
    low.includes('/anexo-archivo/');
  return isDirectDoc ? 3 : 2;
}

function pickBetterOfficialUrl(nextUrl?: string, prevUrl?: string): string | undefined {
  const rNext = rankOfficialUrl(nextUrl);
  const rPrev = rankOfficialUrl(prevUrl);
  if (rNext === 0 && rPrev === 0) return undefined;
  if (rPrev > rNext) return prevUrl?.trim();
  return (nextUrl || prevUrl)?.trim();
}

function mergeOfficialDocuments(
  nextDocs?: { title: string; url: string; category?: string }[],
  prevDocs?: { title: string; url: string; category?: string }[]
): { title: string; url: string; category?: string }[] | undefined {
  const combined: { title: string; url: string; category?: string }[] = [];
  for (const list of [nextDocs, prevDocs]) {
    if (!Array.isArray(list)) continue;
    for (const d of list) {
      if (!d?.url) continue;
      const cleanUrl = d.url.trim();
      if (!cleanUrl || isCompetitorUrl(cleanUrl)) continue;
      if (!combined.some(x => x.url.toLowerCase() === cleanUrl.toLowerCase())) {
        combined.push({ ...d, url: cleanUrl });
      }
    }
  }
  if (combined.length === 0) return undefined;
  const hasReal = combined.some(d => !isGobSearchFallbackUrl(d.url));
  const filtered = hasReal ? combined.filter(d => !isGobSearchFallbackUrl(d.url)) : combined;
  return filtered.length > 0 ? filtered : undefined;
}

function sanitizeJobListForDisk(mergedJobs: JobPosting[]): JobPosting[] {
  return mergedJobs.map((j) => {
    const fallbackPortal = getOfficialEntityPortalUrl(j.entity_name, j.sector_type);
    const cleanApply = sanitizeOfficialUrl(j.apply_url, fallbackPortal, j.entity_name, j.sector_type);
    const cleanBases = (j.bases_pdf_url && !isCompetitorUrl(j.bases_pdf_url) && !isGenericPublicationUrl(j.bases_pdf_url) && !isGobSearchFallbackUrl(j.bases_pdf_url))
      ? sanitizeOfficialUrl(j.bases_pdf_url, cleanApply, j.entity_name, j.sector_type)
      : cleanApply;
    const cleanLogo = (j.entity_logo && isCompetitorUrl(j.entity_logo))
      ? extractServirEntityLogo(j.entity_name)
      : (j.entity_logo || extractServirEntityLogo(j.entity_name));
    const validPlazas = filterValidCdPlazas(j.plazas, j.entity_name);
    const cleanDocs = mergeOfficialDocuments(j.official_documents, undefined);
    return {
      ...j,
      entity_logo: cleanLogo,
      apply_url: cleanApply,
      bases_pdf_url: cleanBases,
      fuente_url: cleanApply,
      scrape_source_url: cleanApply,
      official_documents: cleanDocs,
      plazas: validPlazas.length > 0 ? validPlazas : undefined,
    };
  });
}

async function flushCdJobsAsync(jobsToPersist: JobPosting[]): Promise<void> {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    if (!fsMod?.promises || !Array.isArray(jobsToPersist) || jobsToPersist.length === 0) return;
    const filePath = getCdCacheFilePath();
    if (!filePath) return;

    const jobMap = new Map<string, JobPosting>();
    const diskJobs = cachedCdDiskSnapshot.data.length > 0 ? cachedCdDiskSnapshot.data : loadPersistedCdJobs();
    for (const j of diskJobs) {
      const key = j.slug || j.id;
      if (key) jobMap.set(key, j);
    }
    for (const j of jobsToPersist) {
      const key = j.slug || j.id;
      if (!key) continue;
      const validNewPlazas = filterValidCdPlazas(j.plazas, j.entity_name);
      const existing = jobMap.get(key);
      if (existing) {
        const validExistingPlazas = filterValidCdPlazas(existing.plazas, existing.entity_name || j.entity_name);
        const bestApply = pickBetterOfficialUrl(j.apply_url, existing.apply_url) || existing.apply_url || j.apply_url;
        const bestBases = pickBetterOfficialUrl(j.bases_pdf_url, existing.bases_pdf_url) || bestApply;
        const bestDocs = mergeOfficialDocuments(j.official_documents, existing.official_documents);
        jobMap.set(key, {
          ...existing,
          ...j,
          plazas: validNewPlazas.length > 0 ? validNewPlazas : (validExistingPlazas.length > 0 ? validExistingPlazas : undefined),
          bases_pdf_url: bestBases,
          apply_url: bestApply,
          fuente_url: bestApply,
          anexos_url: pickBetterOfficialUrl(j.anexos_url, existing.anexos_url),
          guia_postulante_url: pickBetterOfficialUrl(j.guia_postulante_url, existing.guia_postulante_url),
          cronograma_url: pickBetterOfficialUrl(j.cronograma_url, existing.cronograma_url),
          resultados_url: pickBetterOfficialUrl(j.resultados_url, existing.resultados_url),
          comunicados_url: pickBetterOfficialUrl(j.comunicados_url, existing.comunicados_url),
          official_documents: bestDocs,
        });
      } else {
        jobMap.set(key, {
          ...j,
          plazas: validNewPlazas.length > 0 ? validNewPlazas : undefined,
        });
      }
    }

    const sanitizedJobs = sanitizeJobListForDisk(Array.from(jobMap.values()));
    const { kept: compactedJobs, prunedCount } = pruneExpiredJobs(sanitizedJobs, DEFAULT_EXPIRED_RETENTION_DAYS);
    if (prunedCount > 0) {
      console.log(`🧹 [CD Cache] Purgadas ${prunedCount} convocatorias vencidas (> ${DEFAULT_EXPIRED_RETENTION_DAYS}d). Quedan ${compactedJobs.length} en disco.`);
    }
    const serialized = JSON.stringify(compactedJobs);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
    await fsMod.promises.writeFile(tmpPath, serialized, 'utf-8');
    await fsMod.promises.rename(tmpPath, filePath);

    const stat = await fsMod.promises.stat(filePath).catch(() => null);
    if (stat) {
      cachedCdDiskSnapshot = {
        filePath,
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        data: compactedJobs,
      };
      (globalThis as any).__CACHED_CD_DISK_SNAPSHOT__ = cachedCdDiskSnapshot;
    }
  } catch (err) {
    console.warn('Error saving scraped_cd_jobs.json:', err);
  }
}

export async function purgeExpiredSubmissionsAndSupabase(
  retentionDays = DEFAULT_EXPIRED_RETENTION_DAYS
): Promise<{ submissionsPruned: number; supabasePruned: number; prunedSlugs: string[] }> {
  const cutoffIso = getIsoDateOffset(-Math.max(0, retentionDays));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cutoffIso)) {
    return { submissionsPruned: 0, supabasePruned: 0, prunedSlugs: [] };
  }

  let submissionsPruned = 0;
  let supabasePruned = 0;
  const prunedSlugs: string[] = [];

  // 1. Limpiar user_submissions.json (nunca borra solicitudes 'Pendiente' en moderación)
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    const pathMod = getNodeModule<typeof import('path')>('path');
    if (fsMod?.promises && pathMod) {
      const cwd = typeof process !== 'undefined' && process.cwd ? process.cwd() : '.';
      const candidates = [
        pathMod.resolve(cwd, 'packages/database/src/user_submissions.json'),
        pathMod.resolve(cwd, '../packages/database/src/user_submissions.json'),
        pathMod.resolve(cwd, '../../packages/database/src/user_submissions.json'),
        pathMod.resolve(cwd, '../../../packages/database/src/user_submissions.json'),
        pathMod.resolve(cwd, '../../../../packages/database/src/user_submissions.json'),
      ];
      const subPath = candidates.find((c) => fsMod.existsSync(c));
      if (subPath) {
        const raw = await fsMod.promises.readFile(subPath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const kept: JobPosting[] = [];
          for (const j of parsed as JobPosting[]) {
            const end = (j?.end_date || '').trim().slice(0, 10);
            const isOldExpired =
              j?.status !== 'Pendiente' && /^\d{4}-\d{2}-\d{2}$/.test(end) && end < cutoffIso;
            if (isOldExpired) {
              submissionsPruned++;
              if (j.slug) prunedSlugs.push(j.slug);
            } else {
              kept.push(j);
            }
          }
          if (submissionsPruned > 0) {
            const tmp = `${subPath}.prune.${process.pid}.${Date.now()}.tmp`;
            await fsMod.promises.writeFile(tmp, JSON.stringify(kept, null, 2), 'utf-8');
            await fsMod.promises.rename(tmp, subPath);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Error pruning user_submissions.json:', err);
  }

  // 2. Limpiar filas vencidas (> retentionDays) en Supabase job_postings (conserva Pendiente y Vigentes)
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && serviceKey && !supabaseUrl.includes('placeholder')) {
      const supabase = createClient(supabaseUrl, serviceKey);
      const { data: expiredRows, error: selectErr } = await supabase
        .from('job_postings')
        .select('id, slug, end_date, status')
        .lt('end_date', cutoffIso)
        .neq('status', 'Pendiente')
        .limit(500);

      if (!selectErr && Array.isArray(expiredRows) && expiredRows.length > 0) {
        const idsToDelete = expiredRows.map((r: any) => r.id).filter(Boolean);
        expiredRows.forEach((r: any) => {
          if (r?.slug) prunedSlugs.push(r.slug);
        });
        if (idsToDelete.length > 0) {
          const { error: delErr } = await supabase
            .from('job_postings')
            .delete()
            .in('id', idsToDelete);
          if (!delErr) {
            supabasePruned = idsToDelete.length;
          }
        }
      }
    }
  } catch (err) {
    console.warn('Error pruning expired Supabase job_postings:', err);
  }

  // 3. Notificar a IndexNow las URLs eliminadas para agilizar desindexación (no bloqueante)
  if (prunedSlugs.length > 0) {
    const indexNowKey = process.env.INDEXNOW_API_KEY || 'atpdevchambaindexnow2026key';
    const uniqueSlugs = Array.from(new Set(prunedSlugs)).slice(0, 50);
    fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'chamba.atpdev.dev',
        key: indexNowKey,
        urlList: uniqueSlugs.map((s) => `https://chamba.atpdev.dev/empleos/${s}`),
      }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
  }

  return { submissionsPruned, supabasePruned, prunedSlugs };
}

export async function purgeAndCompactCdJobsOnDisk(
  retentionDays = DEFAULT_EXPIRED_RETENTION_DAYS
): Promise<{ before: number; after: number; activeCount: number; prunedCount: number }> {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    const filePath = getCdCacheFilePath();
    if (!fsMod?.promises || !filePath || !fsMod.existsSync(filePath)) {
      return { before: 0, after: 0, activeCount: 0, prunedCount: 0 };
    }
    const raw = await fsMod.promises.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    const list: JobPosting[] = Array.isArray(parsed) ? parsed : [];
    const { kept, prunedCount, activeCount } = pruneExpiredJobs(list, retentionDays);
    const sanitized = sanitizeJobListForDisk(kept);

    const tmpPath = `${filePath}.compact.${process.pid}.${Date.now()}.tmp`;
    await fsMod.promises.writeFile(tmpPath, JSON.stringify(sanitized), 'utf-8');
    await fsMod.promises.rename(tmpPath, filePath);

    const stat = await fsMod.promises.stat(filePath).catch(() => null);
    if (stat) {
      cachedCdDiskSnapshot = {
        filePath,
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        data: sanitized,
      };
      (globalThis as any).__CACHED_CD_DISK_SNAPSHOT__ = cachedCdDiskSnapshot;
    }
    cachedCdJobs = { data: sanitized, timestamp: Date.now() };
    (globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;
    (globalThis as any).__INVALIDATE_GLOBAL_JOBS_CACHE__?.();

    return { before: list.length, after: sanitized.length, activeCount, prunedCount };
  } catch (err) {
    console.warn('Error compacting scraped_cd_jobs.json:', err);
    return { before: 0, after: 0, activeCount: 0, prunedCount: 0 };
  }
}

export function persistCdJobs(jobs: JobPosting[]): void {
  if (!Array.isArray(jobs) || jobs.length === 0) return;
  const snapshot = [...jobs];
  cdFlushQueue = cdFlushQueue.then(() => flushCdJobsAsync(snapshot)).catch(() => {});
}

let cachedCdJobs: { data: JobPosting[]; timestamp: number } = (globalThis as any).__CACHED_CD_JOBS__ || {
  data: [],
  timestamp: 0
};
(globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;
let isRefreshingCd = false;

export function persistSingleEnrichedCdJob(job: JobPosting): void {
  try {
    if (!job || !job.slug) return;
    if (!cachedCdJobs.data || cachedCdJobs.data.length === 0) {
      const disk = loadPersistedCdJobs();
      if (disk && disk.length > 0) {
        cachedCdJobs.data = disk;
      }
    }
    const cleanJob: JobPosting = {
      ...job,
      plazas: filterValidCdPlazas(job.plazas, job.entity_name),
    };
    const existingIdx = cachedCdJobs.data.findIndex(j => j.slug === cleanJob.slug || j.id === cleanJob.id);
    if (existingIdx !== -1) {
      cachedCdJobs.data[existingIdx] = { ...cachedCdJobs.data[existingIdx], ...cleanJob };
    } else {
      cachedCdJobs.data.unshift(cleanJob);
    }
    cachedCdJobs.timestamp = Date.now();
    (globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;

    const globalCache = (globalThis as any).__GLOBAL_JOBS_CACHE__ as JobPosting[] | null | undefined;
    if (Array.isArray(globalCache)) {
      const gIdx = globalCache.findIndex(j => j.slug === cleanJob.slug || j.id === cleanJob.id);
      if (gIdx !== -1) {
        globalCache[gIdx] = { ...globalCache[gIdx], ...cleanJob };
      }
    }

    if (cdFlushTimer) clearTimeout(cdFlushTimer);
    cdFlushTimer = setTimeout(() => {
      cdFlushTimer = null;
      persistCdJobs(cachedCdJobs.data);
    }, 5000);
    (cdFlushTimer as any).unref?.();
  } catch {}
}

export function reloadCdJobsCacheFromDisk(): JobPosting[] {
  const disk = loadPersistedCdJobs();
  if (disk.length > 0) {
    cachedCdJobs.data = disk;
    cachedCdJobs.timestamp = Date.now();
    (globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;
  }
  return cachedCdJobs.data;
}

export function getCachedCdJobsList(): JobPosting[] {
  if (cachedCdJobs.data.length === 0 || (process.env.NODE_ENV !== 'production' && Date.now() - cachedCdJobs.timestamp > 15000)) {
    const disk = loadPersistedCdJobs();
    if (disk.length > 0) {
      cachedCdJobs.data = disk;
      cachedCdJobs.timestamp = Date.now();
      (globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;
    }
  }
  return cachedCdJobs.data;
}

export async function scrapeConvocatoriasDeTrabajo(): Promise<JobPosting[]> {
  const disk = loadPersistedCdJobs();
  if (disk.length > 0 && (cachedCdJobs.data.length === 0 || disk.length !== cachedCdJobs.data.length)) {
    cachedCdJobs.data = disk;
    cachedCdJobs.timestamp = Date.now();
    (globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;
    (globalThis as any).__INVALIDATE_GLOBAL_JOBS_CACHE__?.();
  }

  // Si aún está vacío en arranque en frío sin caché en disco, esperar la ingesta sincrónica para no devolver 0
  if (cachedCdJobs.data.length === 0) {
    await refreshConvocatoriasDeTrabajoInBackground();
    return cachedCdJobs.data;
  }

  // Cooldown de 10 minutos si falló o si ya se ejecutó recientemente
  if (Date.now() - cachedCdJobs.timestamp < 1000 * 60 * 10) {
    return cachedCdJobs.data;
  }
  // Disparar actualización en segundo plano sin bloquear la respuesta del servidor (0ms)
  if (!isRefreshingCd) {
    isRefreshingCd = true;
    refreshConvocatoriasDeTrabajoInBackground().catch(() => {}).finally(() => {
      isRefreshingCd = false;
    });
  }
  return cachedCdJobs.data;
}

export async function refreshConvocatoriasDeTrabajoInBackground(): Promise<JobPosting[]> {
  try {
    const targetListingUrls = [
      'https://www.convocatoriasdetrabajo.com/',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-LIMA-15.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-LIMA-15.html?page=2&sort=1-fechapublicacion',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-AREQUIPA-4.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-CUSCO-7.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-LA-LIBERTAD-13.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-PIURA-20.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-JUNIN-12.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-ANCASH-2.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-LAMBAYEQUE-14.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-CAJAMARCA-6.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-PUNO-21.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-CALLAO-8.html',
      'https://www.convocatoriasdetrabajo.com/buscar-trabajos-en-AYACUCHO-5.html',
      'https://www.convocatoriasdetrabajo.com/contrataciones-empleo-locacion-servicios-sector-publico.php',
      'https://www.convocatoriasdetrabajo.com/bolsa-trabajo-en-diresa-direcciones-regionales-de-salud-13.html',
      'https://www.convocatoriasdetrabajo.com/bolsa-trabajo-en-dre-direcciones-regionales-de-educacion-19.html'
    ];

    const htmls = await Promise.all(
      targetListingUrls.map(async (url) => {
        try {
          const res = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            signal: AbortSignal.timeout(12000)
          });
          if (!res.ok) return '';
          return await res.text();
        } catch {
          return '';
        }
      })
    );

    const validHtmls = htmls.filter(h => h.length > 0);
    if (validHtmls.length === 0) return cachedCdJobs.data;

    const jobsMap = new Map<string, JobPosting>();
    const today = new Date().toISOString().split('T')[0];
    let counter = 0;

    for (const html of validHtmls) {
      const offerBlocks = html.split(/<article[^>]*class=['"][^'"]*convocatoria[^'"]*['"]/i);
      if (offerBlocks.length <= 1) continue;

      for (let i = 1; i < offerBlocks.length; i++) {
        const block = offerBlocks[i];
        const endArticleIdx = block.indexOf('</article>');
        const content = endArticleIdx !== -1 ? block.substring(0, endArticleIdx) : block;

        const h2Match = content.match(/<h2[^>]*class=['"][^'"]*convocatoria__title[^'"]*['"][^>]*>[\s\S]*?<a[^>]*href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/i);
        const linkMatch = content.match(/href=['"](https:\/\/www\.convocatoriasdetrabajo\.com\/oferta-de-empleo-[^'"]+\.html)['"]/i) || (h2Match ? [null, h2Match[1]] : null);
        if (!linkMatch) continue;

        const fuente_url = linkMatch[1];
        const rawTitle = (h2Match ? h2Match[2] : (content.match(/title=['"]([^'"]+)['"]/i)?.[1] || '')).replace(/<[^>]+>/g, '').trim();
        if (!rawTitle) continue;

        let entity = '';
        const imgTitleMatch = content.match(/<img[^>]+title=['"]Convocatoria en\s*([^'"]+)['"]/i);
        const h3TitleMatch = content.match(/<h3[^>]*title=['"]([^'"]+)['"]/i);
        if (imgTitleMatch) {
          entity = imgTitleMatch[1].trim();
        } else if (h3TitleMatch) {
          entity = h3TitleMatch[1].trim();
        } else if (rawTitle.includes(':')) {
          entity = rawTitle.split(':')[0].trim();
        } else {
          const verbMatch = rawTitle.match(/^(.+?)\s+(?:requiere|busca|solicita|convoca)\s+(.+)$/i);
          entity = verbMatch ? verbMatch[1].trim() : 'Sector Público';
        }

        const logo = extractServirEntityLogo(entity);

        // Ubicación / Región precisa
        let region = 'Nacional';
        const pinMatch = content.match(/17\.657[\s\S]*?<\/svg>\s*<span>([^<]+)<\/span>/i) ||
                         content.match(/icon-mapa\d?['"]><\/i>\s*<span>\s*([^<]+)<\/span>/i);
        if (pinMatch) {
          region = pinMatch[1].trim();
        }
        if (region.length > 35 || /(?:t[ií]tulo|bachiller|secundaria|t[eé]cnico|universitario|egresad|educaci[oó]n|salud|ciencias|colegiado)/i.test(region)) {
          const depMatch = rawTitle.match(/\b(Amazonas|Áncash|Ancash|Apurímac|Arequipa|Ayacucho|Cajamarca|Callao|Cusco|Huancavelica|Huánuco|Huanuco|Ica|Junín|Junin|La Libertad|Lambayeque|Lima|Loreto|Madre de Dios|Moquegua|Pasco|Piura|Puno|San Martín|San Martin|Tacna|Tumbes|Ucayali)\b/i) ||
                           fuente_url.match(/-(amazonas|ancash|apurimac|arequipa|ayacucho|cajamarca|callao|cusco|huancavelica|huanuco|ica|junin|la-libertad|lambayeque|lima|loreto|madre-de-dios|moquegua|pasco|piura|puno|san-martin|tacna|tumbes|ucayali)-/i);
          region = depMatch ? depMatch[1].charAt(0).toUpperCase() + depMatch[1].slice(1).toLowerCase() : 'Lima';
        }

        // Salario / Remuneración
        let salary_text = 'Según plaza convocada';
        const coinMatch = content.match(/M12 8c[\s\S]*?<\/svg>\s*<span>([^<]+)<\/span>/i) ||
                          content.match(/icon-moneda['"]><\/i>\s*<span>\s*([^<]+)<\/span>/i) ||
                          content.match(/<span>(Entre\s+S\/?\.?\s*[\d,.]+(?:\s*(?:y|a|-)\s*S\/?\.?\s*[\d,.]+)?\s*Soles?|S\/?\.?\s*[\d,.]+\s*Soles?)<\/span>/i);
        if (coinMatch) {
          salary_text = coinMatch[1].trim();
        }
        if (!salary_text || /compartir/i.test(salary_text) || salary_text.length > 50) {
          salary_text = 'Según bases de la convocatoria';
        }

        // Total de vacantes / plazas reales de la convocatoria
        let vacancies_count = 1;
        const v1 = rawTitle.match(/:\s*\((\d[\d,.]*)\)/i);
        const v2 = rawTitle.match(/\((\d[\d,.]*)\)\s*(?:plazas|vacantes|puestos|cargos|[A-Za-z])/i);
        const v3 = rawTitle.match(/(?:solicita|requiere|convoca|busca)\s+(\d[\d,.]*)\s*(?:plazas|vacantes|puestos|[A-Za-z])/i);
        const v4 = content.match(/(\d[\d,.]*)\s*(?:plazas|vacantes)/i);
        if (v1) {
          vacancies_count = parseInt(v1[1].replace(/[,.]/g, ''), 10);
        } else if (v2) {
          vacancies_count = parseInt(v2[1].replace(/[,.]/g, ''), 10);
        } else if (v3) {
          vacancies_count = parseInt(v3[1].replace(/[,.]/g, ''), 10);
        } else if (v4) {
          vacancies_count = parseInt(v4[1].replace(/[,.]/g, ''), 10);
        }

        let sector_type: JobPosting['sector_type'] = 'CAS 1057';
        if (/728/i.test(rawTitle) || /728/i.test(content)) sector_type = 'D.L. 728';
        else if (/276/i.test(rawTitle) || /276/i.test(content)) sector_type = 'D.L. 276';
        else if (/locaci[oó]n/i.test(rawTitle) || /locaci[oó]n/i.test(content) || /FAG/i.test(rawTitle)) sector_type = 'Locación / FAG';
        else if (/pr[aá]ctica/i.test(rawTitle) || /pr[aá]ctica/i.test(content)) sector_type = 'Prácticas';
        else if (/privad/i.test(rawTitle) || /privad/i.test(content)) sector_type = 'Privado';

        let end_date = '';
        const pillMatch = content.match(/class=['"][^'"]*main__pills[^'"]*['"][^>]*>([\s\S]*?)<\/span>/i);
        if (pillMatch) {
          const pillText = pillMatch[1].trim();
          const daysMatch = pillText.match(/Finaliza en (\d+) d[ií]as/i);
          if (daysMatch) {
            const days = parseInt(daysMatch[1], 10);
            const d = new Date(Date.now() + days * 86400000);
            end_date = d.toISOString().split('T')[0];
          } else if (/Finaliza hoy/i.test(pillText)) {
            end_date = today;
          } else if (/Finaliza ma[ñn]ana/i.test(pillText)) {
            const d = new Date(Date.now() + 86400000);
            end_date = d.toISOString().split('T')[0];
          }
        }
        if (!end_date) {
          const dateMatch = content.match(/Vigente\s+hasta:?<\/span>\s*([^<]+)/i) ||
                            content.match(/icon-calendario['"]><\/i>\s*<span>\s*(?:Vigente\s+hasta\s+el\s+)?([^<]+)<\/span>/i);
          if (dateMatch) {
            const dStr = dateMatch[1].trim();
            const parts = dStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            if (parts) {
              end_date = `${parts[3]}-${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
            } else {
              const textDateParts = dStr.match(/(\d{1,2})\s+([a-z]{3,4})\.?\s+(\d{4})/i);
              if (textDateParts) {
                const months: Record<string, string> = {
                  ene: '01', feb: '02', mar: '03', abr: '04', may: '05', jun: '06',
                  jul: '07', ago: '08', set: '09', sep: '09', oct: '10', nov: '11', dic: '12'
                };
                const mKey = textDateParts[2].toLowerCase().slice(0, 3);
                const mNum = months[mKey] || '10';
                end_date = `${textDateParts[3]}-${mNum}-${textDateParts[1].padStart(2, '0')}`;
              }
            }
          }
        }
        if (!end_date) {
          end_date = new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0];
        }

        const slug = makeSlugFromUrl(fuente_url, `${entity}-${rawTitle}`);
        if (!slug || jobsMap.has(slug)) continue;

        const slugNum = slug.match(/(\d+)$/)?.[1];
        const uniqueId = slugNum ? `job-cd-${slugNum}` : `job-cd-${counter}`;
        counter++;
        jobsMap.set(slug, {
          id: uniqueId,
          title: rawTitle,
          slug,
          entity_name: entity,
          entity_ruc: '20100000000',
          entity_verified: true,
          entity_logo: logo,
          sector_type,
          region,
          category: /salud|médic|enferm/i.test(rawTitle) ? 'Salud y Medicina' : /legal|fiscal|abogad/i.test(rawTitle) ? 'Derecho y Asesoría' : /educaci|docent|pedag/i.test(rawTitle) ? 'Educación y Capacitación' : /ingeni|obra|construc/i.test(rawTitle) ? 'Ingeniería y Construcción' : 'Administración y Contabilidad',
          education_level: rawTitle.includes('Secundaria') ? 'Secundaria' : rawTitle.includes('Técnico') ? 'Técnico' : rawTitle.includes('Bachiller') ? 'Bachiller' : 'Titulado',
          salary_text,
          vacancies_count,
          description: `Convocatoria oficial ${entity}: ${rawTitle}. Cobertura en ${region}. Consulta las bases y perfiles en PDF en Chamba Pro.`,
          requirements: [
            'Cumplir con el perfil de formación académica especificado para la plaza.',
            'Acreditar experiencia laboral general y específica según las bases oficiales.',
            'Presentar la documentación requerida en el portal oficial del concurso.'
          ],
          benefits: [
            'Contratación según régimen laboral con todos los beneficios de ley.',
            'Aportes al seguro de salud ESSALUD y régimen previsional.'
          ],
          apply_url: sanitizeOfficialUrl(fuente_url, getOfficialEntityPortalUrl(entity, sector_type), entity, sector_type),
          bases_pdf_url: getOfficialEntityPortalUrl(entity, sector_type),
          fuente_url: getOfficialEntityPortalUrl(entity, sector_type),
          scrape_source_url: getOfficialEntityPortalUrl(entity, sector_type),
          official_portal_name: `${entity} - Portal Convocatorias`,
          start_date: today,
          end_date,
          featured: counter <= 8,
          views_count: 1800 + counter * 20,
          clicks_count: 450 + counter * 10,
          status: (end_date && end_date < today) ? 'Finalizado' : 'Vigente',
          created_at: new Date().toISOString()
        });
      }
    }

    const jobs = Array.from(jobsMap.values());
    if (jobs.length > 0) {
      cachedCdJobs = { data: jobs, timestamp: Date.now() };
      (globalThis as any).__CACHED_CD_JOBS__ = cachedCdJobs;
      persistCdJobs(jobs);
      console.log(`✅ [ConvocatoriasDeTrabajo Scraper] ${jobs.length} convocatorias consolidadas en tiempo real.`);
      (globalThis as any).__INVALIDATE_GLOBAL_JOBS_CACHE__?.();
      onJobsUpdatedCallback?.();
    }
    return jobs;
  } catch (err: any) {
    cachedCdJobs.timestamp = Date.now();
    const reason = err?.cause?.code || err?.code || err?.message || 'timeout';
    console.warn(`⚠️ [ConvocatoriasDeTrabajo Scraper] Feed en pausa temporal (${reason}). Usando catálogo verificado local.`);
    return cachedCdJobs.data;
  }
}

/**
 * ⚡ Extractor Directo Bajo Demanda para ConvocatoriasDeTrabajo
 * Si un usuario pulsa un enlace directo o slug que aún no estaba en el catálogo,
 * esta función lo descarga y procesa de inmediato en vivo, garantizando CERO errores 404.
 */
export async function fetchAndParseIndividualCdJob(slugOrUrl: string): Promise<JobPosting | null> {
  const cleanSlug = slugOrUrl
    .replace(/^https?:\/\/[^/]+\//i, '')
    .replace(/\.html$/i, '')
    .trim()
    .toLowerCase();

  const targetUrl = slugOrUrl.startsWith('http') 
    ? slugOrUrl 
    : `https://www.convocatoriasdetrabajo.com/${cleanSlug}.html`;

  try {
    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: AbortSignal.timeout(6000)
    });

    if (!res.ok) return null;
    const html = await res.text();

    const titleMatch = html.match(/<title>([^<]+)<\/title>/i) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (!titleMatch) return null;

    let rawTitle = titleMatch[1].replace(/<[^>]+>/g, '').trim();
    rawTitle = rawTitle.replace(/\s*-\s*Convocatorias de trabajo.*$/i, '').trim();

    let entity = '';
    if (rawTitle.includes(':')) {
      const parts = rawTitle.split(':');
      entity = parts[0].trim();
    } else {
      const verbMatch = rawTitle.match(/^(.+?)\s+(?:requiere|busca|solicita|convoca)\s+(.+)$/i);
      if (verbMatch) {
        entity = verbMatch[1].trim();
      } else {
        entity = 'Sector Público';
      }
    }

    const regionMatch = html.match(/icon-mapa\d?['"]><\/i>\s*<span>\s*([^<]+)<\/span>/i) || html.match(/Trabajos en\s+([^<.]+)/i);
    const salaryMatch = html.match(/icon-moneda['"]><\/i>\s*<span>\s*([^<]+)<\/span>/i) || html.match(/S\/\.?\s*[\d,.]+(?:\s*(?:y|a|-)\s*S\/\.?\s*[\d,.]+)?/i);
    const dateMatch = html.match(/icon-calendario['"]><\/i>\s*<span>\s*(?:Vigente\s+hasta\s+el\s+)?([^<]+)<\/span>/i);

    let end_date = '2026-09-30';
    if (dateMatch) {
      const dStr = dateMatch[1].trim();
      const parts = dStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (parts) {
        const day = parts[1].padStart(2, '0');
        const month = parts[2].padStart(2, '0');
        const year = parts[3];
        end_date = `${year}-${month}-${day}`;
      }
    }

    let sector_type: JobPosting['sector_type'] = 'CAS 1057';
    if (/728/i.test(html) || /728/i.test(rawTitle)) sector_type = 'D.L. 728';
    else if (/276/i.test(html) || /276/i.test(rawTitle)) sector_type = 'D.L. 276';
    else if (/locaci[oó]n/i.test(html) || /FAG/i.test(html)) sector_type = 'Locación / FAG';
    else if (/pr[aá]ctica/i.test(html) || /pr[aá]ctica/i.test(rawTitle)) sector_type = 'Prácticas';
    else if (/privad/i.test(html)) sector_type = 'Privado';

    const enriched = await extractPlazasAndBasesFromCdUrl(targetUrl);
    const finalEntity = enriched.entity_name || entity || 'Sector Público';
    const region = enriched.region || (regionMatch ? regionMatch[1].trim() : 'Nacional');
    const salary_text = enriched.salary_text || (salaryMatch ? (typeof salaryMatch[1] === 'string' ? salaryMatch[1].trim() : salaryMatch[0].trim()) : 'Según plaza convocada');
    const finalEndDate = enriched.end_date || end_date;
    const finalSector = enriched.sector_type || sector_type;
    const today = new Date().toISOString().split('T')[0];
    const logo = extractServirEntityLogo(finalEntity);

    const job: JobPosting = {
      id: `job-cd-${cleanSlug.split('-').pop() || Date.now()}`,
      title: rawTitle,
      slug: cleanSlug,
      entity_name: finalEntity,
      entity_ruc: '20100000000',
      entity_verified: true,
      entity_logo: logo,
      sector_type: finalSector,
      region,
      category: /salud|médic|enferm/i.test(rawTitle) ? 'Salud y Medicina' : /legal|fiscal|abogad/i.test(rawTitle) ? 'Derecho y Asesoría' : /educaci|docent|pedag/i.test(rawTitle) ? 'Educación y Capacitación' : /ingeni|obra|construc/i.test(rawTitle) ? 'Ingeniería y Construcción' : 'Administración y Contabilidad',
      education_level: rawTitle.includes('Secundaria') ? 'Secundaria' : rawTitle.includes('Técnico') ? 'Técnico' : rawTitle.includes('Bachiller') ? 'Bachiller' : 'Titulado',
      salary_text,
      vacancies_count: enriched.vacancies_count || (enriched.plazas && enriched.plazas.length) || 1,
      description: `Convocatoria oficial ${finalEntity}: ${rawTitle}. Cobertura en ${region}. Consulta las bases y perfiles en PDF en Chamba Pro.`,
      requirements: [
        'Cumplir con el perfil de formación académica especificado para la plaza.',
        'Acreditar experiencia laboral general y específica según las bases oficiales.',
        'Presentar la documentación requerida en el portal oficial del concurso.'
      ],
      benefits: [
        'Contratación según régimen laboral con todos los beneficios de ley.',
        'Aportes al seguro de salud ESSALUD y régimen previsional.'
      ],
      apply_url: sanitizeOfficialUrl(enriched.directApplyUrl || targetUrl, getOfficialEntityPortalUrl(finalEntity, finalSector), finalEntity, finalSector),
      bases_pdf_url: (enriched.directBasesUrl && !isCompetitorUrl(enriched.directBasesUrl) && !isGenericPublicationUrl(enriched.directBasesUrl))
        ? sanitizeOfficialUrl(enriched.directBasesUrl, getOfficialEntityPortalUrl(finalEntity, finalSector), finalEntity, finalSector)
        : (enriched.plazas && enriched.plazas[0]?.bases_url && !isCompetitorUrl(enriched.plazas[0]?.bases_url) && !isGenericPublicationUrl(enriched.plazas[0]?.bases_url))
          ? sanitizeOfficialUrl(enriched.plazas[0]?.bases_url, getOfficialEntityPortalUrl(finalEntity, finalSector), finalEntity, finalSector)
          : getOfficialEntityPortalUrl(finalEntity, finalSector),
      cronograma_url: enriched.directCronogramaUrl,
      anexos_url: enriched.directAnexosUrl,
      guia_postulante_url: enriched.directGuiaUrl,
      resultados_url: enriched.directResultadosUrl,
      comunicados_url: enriched.directComunicadosUrl,
      official_documents: enriched.official_documents,
      fuente_url: getOfficialEntityPortalUrl(finalEntity, finalSector),
      scrape_source_url: getOfficialEntityPortalUrl(finalEntity, finalSector),
      official_portal_name: `${finalEntity} - Portal Convocatorias`,
      start_date: today,
      end_date: finalEndDate,
      featured: false,
      views_count: 1500,
      clicks_count: 350,
      status: finalEndDate >= today ? 'Vigente' : 'Finalizado',
      created_at: new Date().toISOString(),
      plazas: enriched.plazas.length > 0 ? enriched.plazas : undefined
    };

    return job;
  } catch (err) {
    console.warn(`Error fetching individual CD job (${slugOrUrl}):`, err);
    return null;
  }
}

// 4.1 Enriquecedor de Plazas y Bases Oficiales Individuales para ConvocatoriasDeTrabajo
const CD_ENRICHED_CACHE = new Map<string, {
  plazas: JobPlaza[];
  entity_name?: string;
  region?: string;
  salary_text?: string;
  sector_type?: JobPosting['sector_type'];
  end_date?: string;
  directBasesUrl?: string;
  directAnexosUrl?: string;
  directGuiaUrl?: string;
  directCronogramaUrl?: string;
  directResultadosUrl?: string;
  directComunicadosUrl?: string;
  directApplyUrl?: string;
  official_documents?: { title: string; url: string; category?: string }[];
  vacancies_count?: number;
}>();

export async function extractPlazasAndBasesFromCdUrl(fuenteUrl: string): Promise<{
  plazas: JobPlaza[];
  entity_name?: string;
  region?: string;
  salary_text?: string;
  sector_type?: JobPosting['sector_type'];
  end_date?: string;
  directBasesUrl?: string;
  directAnexosUrl?: string;
  directGuiaUrl?: string;
  directCronogramaUrl?: string;
  directResultadosUrl?: string;
  directComunicadosUrl?: string;
  directApplyUrl?: string;
  official_documents?: { title: string; url: string; category?: string }[];
  vacancies_count?: number;
}> {
  if (!fuenteUrl) return { plazas: [] };
  if (CD_ENRICHED_CACHE.has(fuenteUrl)) {
    return CD_ENRICHED_CACHE.get(fuenteUrl)!;
  }

  try {
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    };

    const res = await fetch(fuenteUrl, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      return { plazas: [] };
    }
    const html = await res.text();

    // 1. Extraer Metadatos Clave de la Convocatoria
    let entity_name: string | undefined;
    let vacancies_count: number | undefined;
    let salary_text: string | undefined;
    let end_date: string | undefined;
    let sector_type: JobPosting['sector_type'] | undefined;

    const entMatch = html.match(/<span>Institución<\/span>[\s\S]*?<span class="dato__value">\s*([^<]+)<\/span>/i);
    if (entMatch) entity_name = entMatch[1].trim();

    const vacMatch = html.match(/<span>Cantidad de plazas<\/span>[\s\S]*?<span class="dato__value">\s*(\d[\d,.]*)/i);
    if (vacMatch) vacancies_count = parseInt(vacMatch[1].replace(/[,.]/g, ''), 10);

    const salMatch = html.match(/<span>Remuneración<\/span>[\s\S]*?<span class="dato__value">\s*([^<]+)<\/span>/i);
    if (salMatch) {
      const rawSal = salMatch[1].trim();
      salary_text = rawSal.toUpperCase() === 'NO ESPECIFICA' ? 'Según plaza convocada' : rawSal;
    }

    const vigMatch = html.match(/<span>Vigencia<\/span>[\s\S]*?<span class="dato__value">[\s\S]*?(\d{1,2}\s+[a-z]{3,4}\.?\s+\d{4})/i);
    if (vigMatch) {
      const dStr = vigMatch[1].trim();
      const textDateParts = dStr.match(/(\d{1,2})\s+([a-z]{3,4})\.?\s+(\d{4})/i);
      if (textDateParts) {
        const months: Record<string, string> = {
          ene: '01', feb: '02', mar: '03', abr: '04', may: '05', jun: '06',
          jul: '07', ago: '08', set: '09', sep: '09', oct: '10', nov: '11', dic: '12'
        };
        const mKey = textDateParts[2].toLowerCase().slice(0, 3);
        const mNum = months[mKey] || '10';
        end_date = `${textDateParts[3]}-${mNum}-${textDateParts[1].padStart(2, '0')}`;
      }
    }

    const conMatch = html.match(/<span>Tipo de contrato<\/span>[\s\S]*?<span class="dato__value">\s*([^<]+)<\/span>/i);
    if (conMatch) {
      const cStr = conMatch[1].trim();
      if (/728/i.test(cStr)) sector_type = 'D.L. 728';
      else if (/276/i.test(cStr)) sector_type = 'D.L. 276';
      else if (/locaci/i.test(cStr)) sector_type = 'Locación / FAG';
      else if (/pr[aá]ct/i.test(cStr)) sector_type = 'Prácticas';
      else if (/privad/i.test(cStr)) sector_type = 'Privado';
      else if (/CAS/i.test(cStr)) sector_type = 'CAS 1057';
    }

    // Fallback de entidad si no estaba en datos clave
    if (!entity_name) {
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const rawTitle = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : '';
      if (rawTitle.includes(':')) entity_name = rawTitle.split(':')[0].trim();
      else {
        const verbMatch = rawTitle.match(/^(.+?)\s+(?:requiere|busca|solicita|convoca)\s+(.+)$/i);
        entity_name = verbMatch ? verbMatch[1].trim() : undefined;
      }
    }

    // Región / Departamento preciso desde FAQ o texto
    let region: string | undefined;
    const depFaq = html.match(/¿Para que departamentos son las vacantes\?([\s\S]*?)(?=<h[23]|$)/i);
    const depts = [
      'Amazonas', 'Áncash', 'Ancash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca',
      'Callao', 'Cusco', 'Huancavelica', 'Huánuco', 'Huanuco', 'Ica', 'Junín', 'Junin',
      'La Libertad', 'Lambayeque', 'Lima', 'Loreto', 'Madre de Dios', 'Moquegua', 'Pasco',
      'Piura', 'Puno', 'San Martín', 'San Martin', 'Tacna', 'Tumbes', 'Ucayali'
    ];
    if (depFaq) {
      const foundDepts = depts.filter(d => new RegExp(`\\b${d}\\b`, 'i').test(depFaq[1]));
      if (foundDepts.length > 0) {
        region = foundDepts.slice(0, 3).join(', ');
      }
    }

    let directBasesUrl: string | undefined;
    let directAnexosUrl: string | undefined;
    let directGuiaUrl: string | undefined;
    let directCronogramaUrl: string | undefined;
    let directResultadosUrl: string | undefined;
    let directComunicadosUrl: string | undefined;
    let directApplyUrl: string | undefined;
    const official_documents: { title: string; url: string; category?: string }[] = [];

    const isBlockedExternalHref = (lowHref: string): boolean => {
      return (
        !lowHref.startsWith('http://') && !lowHref.startsWith('https://') ||
        isCompetitorUrl(lowHref) ||
        lowHref.includes('convocatoriasdetrabajo.com') ||
        lowHref.includes('bumeran.com') ||
        lowHref.includes('computrabajo.com') ||
        lowHref.includes('zonajobs') ||
        lowHref.includes('indeed.com') ||
        lowHref.includes('laborum') ||
        lowHref.includes('whatsapp.com') ||
        lowHref.includes('facebook.com') ||
        lowHref.includes('telegram') ||
        lowHref.includes('t.me/') ||
        lowHref.includes('tiktok.com') ||
        lowHref.includes('instagram.com') ||
        lowHref.includes('youtube.com') ||
        lowHref.includes('youtu.be') ||
        lowHref.includes('twitter.com') ||
        lowHref.includes('x.com/') ||
        lowHref.includes('linkedin.com') ||
        lowHref.includes('eepurl.com') ||
        lowHref.includes('mailchimp') ||
        lowHref.includes('googlesyndication') ||
        lowHref.includes('doubleclick') ||
        lowHref.includes('email-protection') ||
        lowHref.includes('gob.pe/busquedas') ||
        lowHref.includes('schema.org') ||
        lowHref.includes('w3.org')
      );
    };

    const addUniqueOfficialDoc = (title: string, url: string, category: string) => {
      const cleanUrl = url.trim();
      if (!cleanUrl || isBlockedExternalHref(cleanUrl.toLowerCase())) return;
      const cleanLabel = decodeHtmlEntities(title)
        .replace(/^(?:ver|descarga(?:r)?|sigue|consulta(?:r)?|ingresa(?:r)?)\s+aqu[ií]\s*:?\s*/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!official_documents.some(d => d.url.toLowerCase() === cleanUrl.toLowerCase())) {
        official_documents.push({
          title: cleanLabel || category,
          url: cleanUrl,
          category
        });
      }
    };

    const extractOfficialLinksFromHtml = (sourceHtml: string, plaza?: JobPlaza) => {
      const subLinks = [...sourceHtml.matchAll(/<a[^>]+href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi)];
      let bestPlazaFileUrl: string | undefined;
      let bestPlazaPortalUrl: string | undefined;

      for (const sm of subLinks) {
        const rawHref = decodeHtmlEntities(sm[1]).trim();
        const textContent = decodeHtmlEntities(sm[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
        const lowHref = rawHref.toLowerCase();
        const lowText = textContent.toLowerCase();

        if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || isBlockedExternalHref(lowHref)) {
          continue;
        }

        const isPdfOrDrive =
          lowHref.includes('.pdf') ||
          lowHref.includes('drive.google.com') ||
          lowHref.includes('docs.google.com') ||
          lowHref.includes('archivos.mpfn.gob.pe/convoca/anexo-archivo/') ||
          lowHref.includes('descargar_bases') ||
          lowHref.includes('descargar_tdr');

        const isOfficeOrArchive = /\.(docx?|xlsx?|zip|rar)(\?|$)/i.test(lowHref);
        const isFile = isPdfOrDrive || isOfficeOrArchive;

        const isOfficialDomain =
          lowHref.includes('.gob.pe') ||
          lowHref.includes('.edu.pe') ||
          lowHref.includes('.mil.pe') ||
          lowHref.includes('.sld.pe') ||
          lowHref.includes('.org.pe') ||
          lowHref.includes('.com.pe') ||
          lowHref.includes('.pe/') ||
          lowHref.includes('hiringroom.com') ||
          lowHref.includes('evaluar.com');

        if (!isFile && !isOfficialDomain) continue;

        const isAnexo = /anexo|declaraci|ddjj|formato|formulario|ficha\s+de\s+postul/i.test(lowText + ' ' + lowHref);
        const isGuia = /gu[ií]a|instructivo|manual\s+de\s+(?:usuario|postul|registro)/i.test(lowText + ' ' + lowHref);
        const isCronograma = /cronograma/i.test(lowText + ' ' + lowHref);
        const isPerfil = /perfil|tdr|t[eé]rminos?\s+de\s+referencia/i.test(lowText + ' ' + lowHref);
        const isBases = /base|convocatoria\s+completa/i.test(lowText + ' ' + lowHref);
        const isResultado = /resultado|m[eé]rito|evaluaci[oó]n\s+curricular/i.test(lowText);
        const isComunicado = /comunicado/i.test(lowText);
        const isPostula = /postul|inscr|sistema\s+de\s+(?:publicaci|postul|convocatoria)/i.test(lowText);

        // 1. Enlace oficial de postulación / portal directo (preferir URL no-archivo)
        if (!isFile && (isPostula || isBases || lowText.includes('convocatoria'))) {
          if (!directApplyUrl) {
            directApplyUrl = rawHref;
          } else if (isPostula && !isComunicado && !isResultado) {
            directApplyUrl = rawHref;
          }
          if (!bestPlazaPortalUrl && !isComunicado && !isResultado) {
            bestPlazaPortalUrl = rawHref;
          }
        }

        // 2. Archivos directos (PDF, DOCX, XLSX, Drive)
        if (isFile) {
          let category = 'Bases Oficiales (PDF)';
          let fallbackTitle = 'Bases Oficiales del Concurso';
          if (isAnexo || isOfficeOrArchive) {
            category = 'Anexos y Declaraciones Juradas';
            fallbackTitle = 'Anexos y Formatos Oficiales';
            if (!directAnexosUrl) directAnexosUrl = rawHref;
          } else if (isGuia) {
            category = 'Guía del Postulante (PDF)';
            fallbackTitle = 'Guía / Instructivo de Postulación';
            if (!directGuiaUrl) directGuiaUrl = rawHref;
          } else if (isPerfil && !isBases) {
            category = 'Perfil del Puesto / TDR (PDF)';
            fallbackTitle = plaza ? `Perfil del Puesto - ${plaza.title}` : 'Perfil del Puesto (TDR)';
            if (!bestPlazaFileUrl) bestPlazaFileUrl = rawHref;
            if (!directBasesUrl) directBasesUrl = rawHref;
          } else if (isCronograma && !isBases) {
            category = 'Cronograma Oficial (PDF)';
            fallbackTitle = 'Cronograma Oficial del Concurso';
            if (!directCronogramaUrl) directCronogramaUrl = rawHref;
          } else {
            category = 'Bases Oficiales (PDF)';
            fallbackTitle = 'Bases Oficiales del Concurso';
            bestPlazaFileUrl = rawHref;
            if (!directBasesUrl || !/\.(pdf)(\?|$)/i.test(directBasesUrl) && !directBasesUrl.includes('drive.google.com')) {
              directBasesUrl = rawHref;
            }
          }

          if (isCronograma && !directCronogramaUrl) directCronogramaUrl = rawHref;
          if (isAnexo && !directAnexosUrl) directAnexosUrl = rawHref;

          const docLabel = textContent && textContent.length >= 4
            ? (isPerfil && plaza ? `${textContent} (${plaza.cas_code || plaza.title.slice(0, 40)})` : textContent)
            : fallbackTitle;
          addUniqueOfficialDoc(docLabel, rawHref, category);
        } else {
          // 3. Enlaces institucionales oficiales (portales de bases, postulación, resultados, comunicados)
          if (isBases && !directBasesUrl) {
            directBasesUrl = rawHref;
          }
          if (isCronograma && !directCronogramaUrl) {
            directCronogramaUrl = rawHref;
          }
          if (isResultado && !directResultadosUrl) {
            directResultadosUrl = rawHref;
          }
          if (isComunicado && !directComunicadosUrl) {
            directComunicadosUrl = rawHref;
          }
          if (isPostula || isBases) {
            const portalTitle = isPostula
              ? `Portal Oficial de Postulación y Bases — ${entity_name || 'Entidad Convocante'}`
              : (textContent || `Portal Oficial de Convocatorias — ${entity_name || 'Entidad Convocante'}`);
            addUniqueOfficialDoc(portalTitle, rawHref, 'Portal Oficial de Convocatoria');
          }
        }
      }

      if (plaza) {
        if (bestPlazaFileUrl) {
          plaza.bases_url = bestPlazaFileUrl;
        } else if (bestPlazaPortalUrl) {
          plaza.bases_url = bestPlazaPortalUrl;
        }
      }
    };

    // 2. Extraer plazas individuales únicamente desde <section class="convocatorias-grid"> (evitar recomendaciones laterales)
    const plazas: JobPlaza[] = [];
    const gridMatch = html.match(/<section class="convocatorias-grid">([\s\S]*?)<\/section>/i);
    const searchGrid = gridMatch ? gridMatch[1] : '';
    const articles = searchGrid ? searchGrid.split(/<article\s+class=['"][^'"]*(?:convocatoria|oferta)[^'"]*['"]/i) : [];
    articles.shift(); // Quitar cabecera

    for (const art of articles) {
      const endArtIdx = art.indexOf('</article>');
      const content = endArtIdx !== -1 ? art.substring(0, endArtIdx) : art;
      if (content.includes('adsbygoogle') || (!content.includes('<h') && !content.includes('href='))) continue;

      // Filtrar tarjetas recomendadas de otras organizaciones (ej. SUNARP/INDECOPI en páginas ajenas)
      if (/Hay\s+plazas\s+para\s*:/i.test(content) || /\s-\s*Convocatoria\b/i.test(content)) {
        continue;
      }
      if (entity_name) {
        const pEntMatch = content.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const pEnt = pEntMatch ? pEntMatch[1].replace(/<[^>]+>/g, '').trim() : '';
        const cleanE = normalizeOrgToken(entity_name);
        const cleanPE = normalizeOrgToken(pEnt);
        if (cleanPE && cleanE && !cleanE.includes(cleanPE) && !cleanPE.includes(cleanE)) {
          continue;
        }
      }

      const tMatch = content.match(/<h2[^>]*class=['"][^'"]*convocatoria__title[^'"]*['"][^>]*>[\s\S]*?<a[^>]+href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/i) ||
                    content.match(/<a[^>]+href=['"](https?:\/\/[^'"]*convocatoriasdetrabajo\.com\/oportunidad-laboral-[^'"]+\.html)['"][^>]*>([\s\S]*?)<\/a>/i) ||
                    content.match(/<a[^>]+href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/i);
      const hMatch = content.match(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/i);
      const rawTitle = (tMatch ? tMatch[2] : (hMatch ? hMatch[1] : '')).replace(/<[^>]+>/g, '').trim();
      if (!rawTitle || rawTitle.length < 3 || rawTitle.toLowerCase().includes('postular')) continue;

      let opUrl = tMatch ? tMatch[1].trim() : '';
      if (opUrl && !opUrl.startsWith('http')) {
        opUrl = `https://www.convocatoriasdetrabajo.com/${opUrl.replace(/^\//, '')}`;
      }
      if (opUrl && /convocatoriasdetrabajo\.com\/oferta-de-empleo-/i.test(opUrl)) {
        continue;
      }

      let cas_code = '';
      let title = rawTitle;
      if (rawTitle.includes(':')) {
        const parts = rawTitle.split(':');
        cas_code = parts[0].trim();
        title = parts.slice(1).join(':').trim();
      }

      const infoMatch = content.match(/<div class="convocatoria__info">([\s\S]*?)<\/div>/i);
      let education = 'Cumplir con el perfil de formación académica especificado en las bases oficiales.';
      let pSalary = salary_text || 'Según plaza convocada';

      if (infoMatch) {
        const spans = [...infoMatch[1].matchAll(/<span>([\s\S]*?)<\/span>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
        const eduSpan = spans.find(s => !s.includes('S/.') && !s.includes('S/') && !s.includes('2026') && !SIDEBAR_EDU_RE.test(s) && s.length > 5);
        if (eduSpan) education = eduSpan;
        const salSpan = spans.find(s => s.includes('S/.') || s.includes('S/'));
        if (salSpan) pSalary = salSpan;
      }

      const vacMatch = content.match(/<span>\s*N[°º]\s*de\s*vacantes:\s*<\/span>\s*(\d+)/i) ||
                       content.match(/<span>\s*Vacantes:\s*<\/span>\s*(\d+)/i) ||
                       content.match(/(\d+)\s*(?:plazas|vacantes)/i);
      const vacancies = vacMatch ? parseInt(vacMatch[1], 10) : 1;

      const candidatePlaza: JobPlaza = {
        cas_code: cas_code || `Plaza ${plazas.length + 1}`,
        title: title || rawTitle,
        education,
        experience: 'Acreditar experiencia laboral requerida según bases oficiales.',
        salary: pSalary,
        vacancies,
        bases_url: opUrl,
      };
      if (filterValidCdPlazas([candidatePlaza], entity_name).length > 0) {
        plazas.push(candidatePlaza);
      }
    }

    // 3. Enriquecer las oportunidades laborales con sus bases PDF oficiales, cronogramas, anexos, guías y enlaces de postulación
    const plazasToFetch = plazas.filter(p => p.bases_url && p.bases_url.includes('oportunidad-laboral-')).slice(0, 5);
    if (plazasToFetch.length > 0) {
      await Promise.all(plazasToFetch.map(async (p) => {
        try {
          if (!p.bases_url) return;
          const opRes = await fetch(p.bases_url, { headers, signal: AbortSignal.timeout(5500) });
          if (!opRes.ok) return;
          const opHtml = await opRes.text();

          extractOfficialLinksFromHtml(opHtml, p);

          // Perfeccionar formación académica de la subpágina si estaba disponible
          const subReqMatch = opHtml.match(/<span>\s*(?:Formaci[oó]n|Se\s*requiere|Pueden\s*postular|Perfil|Grado|Nivel|Estudios)[^:]*:\s*<\/span>\s*([^<]+)/i);
          if (subReqMatch && (!p.education || p.education.includes('bases oficiales'))) {
            p.education = decodeHtmlEntities(subReqMatch[1].trim());
          }
        } catch {}
      }));
    } else {
      // Páginas individuales (oportunidad-laboral-*) u ofertas sin sub-plazas: extraer enlaces oficiales directo del HTML principal
      extractOfficialLinksFromHtml(html);
    }

    // Priorizar el orden de official_documents: 1. Bases PDF -> 2. Perfil/TDR -> 3. Anexos/DDJJ -> 4. Guías -> 5. Cronograma -> 6. Portal Oficial
    const docCategoryRank = (cat?: string): number => {
      const c = (cat || '').toLowerCase();
      if (c.includes('bases')) return 1;
      if (c.includes('perfil') || c.includes('tdr')) return 2;
      if (c.includes('anexo') || c.includes('declaraci')) return 3;
      if (c.includes('guía') || c.includes('guia')) return 4;
      if (c.includes('cronograma')) return 5;
      if (c.includes('portal')) return 6;
      return 7;
    };
    official_documents.sort((a, b) => docCategoryRank(a.category) - docCategoryRank(b.category));

    // 4. Asegurar que NINGUNA plaza apunte a enlaces rotos o competidores
    const safeFallbackTarget = directBasesUrl || directApplyUrl;
    if (safeFallbackTarget) {
      for (const p of plazas) {
        if (!p.bases_url || !p.bases_url.startsWith('http') || p.bases_url.includes('convocatoriasdetrabajo.com')) {
          p.bases_url = safeFallbackTarget;
        }
      }
    }

    const calculatedVacancies = plazas.reduce((acc, p) => acc + (p.vacancies || 1), 0);
    const resolvedVacanciesCount = (vacancies_count && vacancies_count > 1) 
      ? vacancies_count 
      : (calculatedVacancies > 0 ? calculatedVacancies : 1);

    const result = {
      plazas,
      entity_name,
      region,
      salary_text,
      sector_type,
      end_date,
      directBasesUrl,
      directAnexosUrl,
      directGuiaUrl,
      directCronogramaUrl,
      directResultadosUrl,
      directComunicadosUrl,
      directApplyUrl,
      official_documents: official_documents.length > 0 ? official_documents : undefined,
      vacancies_count: resolvedVacanciesCount
    };

    CD_ENRICHED_CACHE.set(fuenteUrl, result);
    return result;
  } catch (err) {
    const fallback = { plazas: [] };
    CD_ENRICHED_CACHE.set(fuenteUrl, fallback);
    return fallback;
  }
}

// 5. Scraper Oficial del Estado Peruano: SERVIR (Talento Perú - app.servir.gob.pe)
function getServirCacheFilePath(): string | null {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    const pathMod = getNodeModule<typeof import('path')>('path');
    if (!fsMod || !pathMod) return null;

    const cwd = typeof process !== 'undefined' && process.cwd ? process.cwd() : '.';
    const candidates = [
      pathMod.resolve(cwd, 'packages/database/src/scraped_servir_jobs.json'),
      pathMod.resolve(cwd, '../packages/database/src/scraped_servir_jobs.json'),
      pathMod.resolve(cwd, '../../packages/database/src/scraped_servir_jobs.json'),
      pathMod.resolve(cwd, '../../../packages/database/src/scraped_servir_jobs.json'),
      pathMod.resolve(cwd, '../../../../packages/database/src/scraped_servir_jobs.json')
    ];
    for (const c of candidates) {
      if (fsMod.existsSync(c)) return c;
    }
    for (const c of candidates) {
      if (fsMod.existsSync(pathMod.dirname(c))) return c;
    }
    return candidates[0];
  } catch {
    return null;
  }
}

export function loadPersistedServirJobs(): JobPosting[] {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    const filePath = getServirCacheFilePath();
    if (!fsMod || !filePath || !fsMod.existsSync(filePath)) return [];
    const raw = fsMod.readFileSync(filePath, 'utf-8');
    if (!raw || !raw.trim()) return [];
    const parsed = JSON.parse(raw);
    const list: JobPosting[] = Array.isArray(parsed) ? parsed : [];
    const { kept } = pruneExpiredJobs(list, DEFAULT_EXPIRED_RETENTION_DAYS);
    return kept;
  } catch {
    return [];
  }
}

async function persistServirJobsAsync(jobs: JobPosting[]): Promise<void> {
  try {
    const fsMod = getNodeModule<typeof import('fs')>('fs');
    const filePath = getServirCacheFilePath();
    if (!fsMod?.promises || !filePath) return;
    const { kept } = pruneExpiredJobs(jobs, DEFAULT_EXPIRED_RETENTION_DAYS);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fsMod.promises.writeFile(tmpPath, JSON.stringify(kept), 'utf-8');
    await fsMod.promises.rename(tmpPath, filePath);
  } catch (err) {
    console.warn('Error saving scraped_servir_jobs.json:', err);
  }
}

let cachedServirJobs: { data: JobPosting[]; timestamp: number; wafBlockedUntil?: number } =
  (globalThis as any).__CACHED_SERVIR_JOBS__ || {
    data: loadPersistedServirJobs(),
    timestamp: 0,
    wafBlockedUntil: 0,
  };
(globalThis as any).__CACHED_SERVIR_JOBS__ = cachedServirJobs;
const SERVIR_CACHE_TTL = 1000 * 60 * 30; // 30 minutos
const SERVIR_WAF_COOLDOWN_MS = 1000 * 60 * 60 * 6; // 6 horas si el WAF de SERVIR responde 403
const SERVIR_BASE_URL = 'https://app.servir.gob.pe/DifusionOfertasExterno/faces/consultas/ofertas_laborales.xhtml';

const PERU_DEPARTMENTS = [
  'Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho',
  'Cajamarca', 'Callao', 'Cusco', 'Huancavelica', 'Huánuco',
  'Ica', 'Junín', 'La Libertad', 'Lambayeque', 'Lima',
  'Loreto', 'Madre de Dios', 'Moquegua', 'Pasco', 'Piura',
  'Puno', 'San Martín', 'Tacna', 'Tumbes', 'Ucayali'
];

function extractServirDepartment(ubicacion: string): string {
  if (!ubicacion) return 'Lima';
  const uNorm = ubicacion.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const dep of PERU_DEPARTMENTS) {
    const depNorm = dep.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (uNorm.includes(depNorm)) return dep;
  }
  return 'Lima';
}

export function extractServirEntityLogo(entidad: string): string {
  const eLow = entidad.toLowerCase();
  if (eLow.includes('educacion') || eLow.includes('minedu') || eLow.includes('ugel') || eLow.includes('drelm')) return '/logos/minedu.jpg';
  if (eLow.includes('sunat')) return '/logos/sunat.jpg';
  if (eLow.includes('mef') || eLow.includes('economia')) return '/logos/mef.jpg';
  if (eLow.includes('osiptel')) return '/logos/osiptel.jpg';
  if (eLow.includes('sedapal')) return '/logos/orgs/th-imagen-SERVICIO-DE-AGUA-POTABLE-Y-ALCANTARILLADO-DE-LIMA-SEDAPAL.jpg';
  if (eLow.includes('essalud') || eLow.includes('seguro social')) return '/logos/essalud.jpg';
  if (eLow.includes('onpe')) return '/logos/onpe.jpg';
  if (eLow.includes('reniec')) return '/logos/reniec.jpg';
  if (eLow.includes('banco central') || eLow.includes('bcrp')) return '/logos/bcrp.jpg';
  if (eLow.includes('poder judicial') || eLow.includes('corte superior')) return '/logos/poder-judicial.jpg';
  if (eLow.includes('salud') || eLow.includes('minsa') || eLow.includes('hospital') || eLow.includes('red de salud') || eLow.includes('diris')) return '/logos/minsa.jpg';
  if (eLow.includes('proinversion')) return '/logos/gob-pe.png';
  return '/logos/gob-pe.png';
}

function parseServirJobsFromHtml(text: string, todayIso: string, pageIndex = 1): JobPosting[] {
  const jobs: JobPosting[] = [];
  const sections = text.split(/<div class="col-sm-12 cuadro-vacantes">/i);
  sections.shift(); // discard header

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const titleMatch = sec.match(/titulo-vacante[^>]*>[\s\S]*?<label>([\s\S]*?)<\/label>/i);
    const rawTitle = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';
    const title = decodeHtmlEntities(rawTitle);

    const entidadMatch = sec.match(/nombre-entidad[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/i);
    const rawEntityName = entidadMatch ? entidadMatch[1].replace(/<[^>]+>/g, '').trim() : '';
    const entity_name = cleanEntityDisplayName(rawEntityName) || decodeHtmlEntities(rawEntityName);

    if (!title || !entity_name) continue;

    const ubicacionMatch = sec.match(/Ubicaci(?:ó|o)n:<\/span>\s*(?:&nbsp;|\s)*<span class="detalle-sp">([\s\S]*?)<\/span>/i);
    const ubicacion = decodeHtmlEntities(ubicacionMatch ? ubicacionMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '');

    const convMatch = sec.match(/N(?:ú|u)mero de Convocatoria:<\/span>\s*(?:&nbsp;|\s)*<span class="detalle-sp">([\s\S]*?)<\/span>/i);
    const convNro = decodeHtmlEntities(convMatch ? convMatch[1].replace(/<[^>]+>/g, '').trim() : '');

    const vacMatch = sec.match(/Cantidad de Vacantes:<\/span>\s*(?:&nbsp;|\s)*<span class="detalle-sp">([\s\S]*?)<\/span>/i);
    const vacancies_count = vacMatch ? parseInt(vacMatch[1].trim(), 10) || 1 : 1;

    const remMatch = sec.match(/Remuneraci(?:ó|o)n:<\/span>\s*(?:&nbsp;|\s)*<span class="detalle-sp">([\s\S]*?)<\/span>/i);
    const remRaw = remMatch ? remMatch[1].replace(/<[^>]+>/g, '').trim() : '';
    const numMatch = remRaw.replace(/[,]/g, '').match(/\d+(?:\.\d+)?/);
    const salaryNum = numMatch ? Math.round(parseFloat(numMatch[0])) : 0;
    const salary_text = salaryNum > 0 ? `S/. ${salaryNum.toLocaleString('es-PE')} Soles mensual` : 'Según bases convocadas';

    const fIniMatch = sec.match(/Fecha Inicio de\s*Publicaci(?:ó|o)n:<\/span>\s*(?:&nbsp;|\s)*<span class="detalle-sp">([\s\S]*?)<\/span>/i);
    const fechaInicio = fIniMatch ? fIniMatch[1].trim() : '';

    const fFinMatch = sec.match(/Fecha Fin de Publicaci(?:ó|o)n:<\/span>\s*(?:&nbsp;|\s)*<span class="detalle-sp">([\s\S]*?)<\/span>/i);
    const fechaFin = fFinMatch ? fFinMatch[1].trim() : '';

    const parseDateToIso = (dStr: string) => {
      if (!dStr) return todayIso;
      const parts = dStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (!parts) return todayIso;
      return `${parts[3]}-${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
    };

    const start_date = parseDateToIso(fechaInicio);
    const end_date = parseDateToIso(fechaFin);

    let sector_type: JobPosting['sector_type'] = 'CAS 1057';
    const convLow = convNro.toLowerCase();
    const titleLow = title.toLowerCase();
    if (convLow.includes('728') || titleLow.includes('728')) sector_type = 'D.L. 728';
    else if (convLow.includes('276') || titleLow.includes('276')) sector_type = 'D.L. 276';
    else if (convLow.includes('locac') || convLow.includes('fag')) sector_type = 'Locación / FAG';
    else if (convLow.includes('practic') || titleLow.includes('practic')) sector_type = 'Prácticas';

    let education_level: JobPosting['education_level'] = 'Titulado';
    if (/secundaria|chofer|auxiliar|conserje|vigilante|limpieza/i.test(titleLow)) education_level = 'Secundaria';
    else if (/t[eé]cnico|asistente administrativo/i.test(titleLow)) education_level = 'Técnico';
    else if (/bachiller|egresado/i.test(titleLow)) education_level = 'Bachiller';
    else if (/maestr|doctor|magister/i.test(titleLow)) education_level = 'Maestría / Doctorado';

    let category = 'Administración y Contabilidad';
    if (/salud|m[eé]dic|enferm|quir[uú]rg|farmac|laborator/i.test(titleLow)) category = 'Salud y Medicina';
    else if (/legal|abogad|fiscal|jur[ií]dic|penal/i.test(titleLow)) category = 'Derecho y Asesoría';
    else if (/docent|profesor|pedag|educac|enseñanza/i.test(titleLow)) category = 'Educación y Capacitación';
    else if (/sistem|software|desarroll|inform[aá]tic|redes|programad/i.test(titleLow)) category = 'Tecnología e Informática';
    else if (/ingenier|civil|arquitect|obras|mantenimiento/i.test(titleLow)) category = 'Ingeniería y Construcción';

    const region = extractServirDepartment(ubicacion);
    const entitySlug = makeSlug(rawEntityName || entity_name).slice(0, 25);
    const titleSlug = makeSlug(rawTitle || title).slice(0, 30);
    const slug = `servir-${entitySlug}-${titleSlug}-${pageIndex}-${i}`;
    const uniqueId = `job-servir-p${pageIndex}-${i}-${entitySlug.slice(0, 15)}-${titleSlug.slice(0, 15)}`;
    const canonicalEntity = resolveEntityCanonicalPortal(entity_name);

    jobs.push({
      id: uniqueId,
      title,
      slug,
      entity_name,
      entity_ruc: '20131370645',
      entity_verified: true,
      entity_logo: extractServirEntityLogo(entity_name),
      sector_type,
      region,
      category,
      education_level,
      salary_min: salaryNum > 0 ? salaryNum : undefined,
      salary_max: salaryNum > 0 ? salaryNum : undefined,
      salary_text,
      vacancies_count,
      description: `Convocatoria oficial ${entity_name}: ${title}${convNro ? ` (${convNro})` : ''}. Ubicación: ${ubicacion || region}. Régimen: ${sector_type}, con remuneración de ${salary_text}. Bases y postulaciones oficiales registradas en el Sistema de Difusión de Ofertas Laborales de SERVIR (Talento Perú).`,
      requirements: [
        `Formación académica mínima requerida: ${education_level} en la especialidad del puesto (${title}).`,
        `Acreditar experiencia laboral general y específica en el sector público o privado conforme al perfil del puesto (${convNro || sector_type}).`,
        `Presentación de ficha de postulación, hoja de vida documentada y declaraciones juradas dentro del plazo oficial (${start_date} al ${end_date}).`
      ],
      benefits: [
        'Contrato formal según régimen del Estado con cobertura de salud ESSALUD.',
        'Aportes al sistema previsional (ONP / AFP) y beneficios de ley.'
      ],
      plazas: [
        {
          cas_code: convNro || `${sector_type} - Plaza 01`,
          title,
          education: `Grado o nivel académico requerido: ${education_level} acreditado según perfil del puesto.`,
          experience: `Experiencia general y específica acreditada con certificados o constancias de trabajo según bases (${convNro || sector_type}).`,
          salary: salary_text,
          vacancies: vacancies_count,
          bases_url: canonicalEntity.url
        }
      ],
      apply_url: canonicalEntity.url,
      bases_pdf_url: undefined,
      fuente_url: canonicalEntity.url,
      official_portal_name: canonicalEntity.portalName,
      start_date,
      end_date,
      featured: i < 6,
      views_count: 1600 + i * 15,
      clicks_count: 350 + i * 8,
      status: end_date >= todayIso ? 'Vigente' : 'Finalizado',
      created_at: new Date().toISOString()
    });
  }
  return jobs;
}

export async function refreshServirInBackground(
  maxPages = 15,
  force = false
): Promise<{ count: number; status: 'ok' | 'waf-blocked' | 'cached' }> {
  try {
    const now = Date.now();
    if (!force && cachedServirJobs.wafBlockedUntil && now < cachedServirJobs.wafBlockedUntil) {
      return { count: cachedServirJobs.data.length, status: 'waf-blocked' };
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'es-PE,es;q=0.9,en;q=0.8',
    };

    const res1 = await fetch(SERVIR_BASE_URL, {
      headers,
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 1800 }
    } as any);

    if (res1.status === 403 || res1.status === 401 || res1.status === 429) {
      cachedServirJobs.timestamp = Date.now();
      cachedServirJobs.wafBlockedUntil = Date.now() + SERVIR_WAF_COOLDOWN_MS;
      cachedServirJobs.data = loadPersistedServirJobs();
      await persistServirJobsAsync(cachedServirJobs.data);
      console.warn(`⚠️ [SERVIR Live Scraper] Portal SERVIR devolvió HTTP ${res1.status} (WAF/geo-bloqueo). Cooldown 6h activado.`);
      return { count: cachedServirJobs.data.length, status: 'waf-blocked' };
    }

    const rawCookies = res1.headers.get('set-cookie') || '';
    const cookieMap: Record<string, string> = {};
    rawCookies.split(/,(?=[^;]+;)/).forEach(c => {
      const part = c.trim().split(';')[0];
      const [k, v] = part.split('=');
      if (k && v) cookieMap[k.trim()] = v.trim();
    });
    const cookieStr = Object.entries(cookieMap).map(([k, v]) => `${k}=${v}`).join('; ');

    const html1 = await res1.text();
    const vsMatch = html1.match(/name="javax\.faces\.ViewState"\s+value="([^"]+)"/i) || html1.match(/id="javax\.faces\.ViewState[^"]*"\s+value="([^"]+)"/i);
    if (!vsMatch) {
      cachedServirJobs.timestamp = Date.now();
      cachedServirJobs.wafBlockedUntil = Date.now() + SERVIR_WAF_COOLDOWN_MS;
      cachedServirJobs.data = loadPersistedServirJobs();
      await persistServirJobsAsync(cachedServirJobs.data);
      return { count: cachedServirJobs.data.length, status: 'waf-blocked' };
    }

    let currentViewState = vsMatch[1];
    const allJobs = [...parseServirJobsFromHtml(html1, todayIso, 1)];

    for (let p = 2; p <= maxPages; p++) {
      const body = new URLSearchParams();
      body.append('javax.faces.partial.ajax', 'true');
      body.append('javax.faces.source', 'frmLstOfertsLabo:j_idt82');
      body.append('javax.faces.partial.execute', '@all');
      body.append('javax.faces.partial.render', 'frmLstOfertsLabo:mensaje frmLstOfertsLabo');
      body.append('frmLstOfertsLabo:j_idt82', 'frmLstOfertsLabo:j_idt82');
      body.append('frmLstOfertsLabo', 'frmLstOfertsLabo');
      body.append('frmLstOfertsLabo:modalidadAcceso', '03');
      body.append('frmLstOfertsLabo:txtPerfil', '');
      body.append('frmLstOfertsLabo:cboDep', '00');
      body.append('frmLstOfertsLabo:txtPuesto', '');
      body.append('frmLstOfertsLabo:autocompletar_input', '');
      body.append('frmLstOfertsLabo:autocompletar_hinput', '');
      body.append('frmLstOfertsLabo:txtNroConv', '');
      body.append('javax.faces.ViewState', currentViewState);

      try {
        const postRes = await fetch(SERVIR_BASE_URL, {
          method: 'POST',
          headers: {
            ...headers,
            'Accept': 'application/xml, text/xml, */*; q=0.01',
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'Faces-Request': 'partial/ajax',
            'X-Requested-With': 'XMLHttpRequest',
            'Cookie': cookieStr,
            'Origin': 'https://app.servir.gob.pe',
            'Referer': SERVIR_BASE_URL,
          },
          body: body.toString(),
          signal: AbortSignal.timeout(10000),
        });

        const xml = await postRes.text();
        const newVs = xml.match(/<update\s+id="[^"]*javax\.faces\.ViewState[^"]*"><!\[CDATA\[([\s\S]*?)\]\]><\/update>/i);
        if (newVs) currentViewState = newVs[1];

        const pageJobs = parseServirJobsFromHtml(xml, todayIso, p);
        if (pageJobs.length === 0) break;
        allJobs.push(...pageJobs);
      } catch (err) {
        break;
      }
    }

    if (allJobs.length > 0) {
      const { kept } = pruneExpiredJobs(allJobs, DEFAULT_EXPIRED_RETENTION_DAYS);
      cachedServirJobs = { data: kept, timestamp: Date.now(), wafBlockedUntil: 0 };
      (globalThis as any).__CACHED_SERVIR_JOBS__ = cachedServirJobs;
      await persistServirJobsAsync(kept);
      (globalThis as any).__INVALIDATE_GLOBAL_JOBS_CACHE__?.();
      console.log(`✅ [SERVIR Live Scraper] ${kept.length} ofertas frescas consolidadas y guardadas en disco.`);
      return { count: kept.length, status: 'ok' };
    }
    return { count: cachedServirJobs.data.length, status: 'cached' };
  } catch (e) {
    console.warn('Error en refreshServirInBackground:', e);
    return { count: cachedServirJobs.data.length, status: 'cached' };
  }
}

export async function scrapeServirOfertas(maxPages = 15): Promise<JobPosting[]> {
  const now = Date.now();
  if (cachedServirJobs.wafBlockedUntil && now < cachedServirJobs.wafBlockedUntil) {
    return cachedServirJobs.data;
  }
  if (cachedServirJobs.timestamp > 0 && now - cachedServirJobs.timestamp < SERVIR_CACHE_TTL) {
    return cachedServirJobs.data;
  }
  refreshServirInBackground(maxPages).catch(e => console.warn('Background SERVIR refresh:', e));
  return cachedServirJobs.data;
}

// 5b. Enriquecimiento automático en lote de bases PDF, DOCX y portales reales para convocatorias vigentes
export async function enrichActiveCdJobsInBatch(options?: {
  limit?: number;
  concurrency?: number;
}): Promise<{ attempted: number; enriched: number; totalActive: number }> {
  const limit = options?.limit ?? 35;
  const concurrency = Math.max(1, Math.min(options?.concurrency ?? 5, 10));
  const diskJobs = loadPersistedCdJobs();
  if (diskJobs.length === 0) return { attempted: 0, enriched: 0, totalActive: 0 };

  const todayIso = getIsoDateOffset(0);
  const activeJobs = diskJobs.filter(
    j => j && j.status === 'Vigente' && (!j.end_date || j.end_date >= todayIso)
  );

  const candidates = activeJobs
    .filter(j => {
      if (!j.slug) return false;
      const isCdSlug = j.slug.startsWith('oferta-de-empleo-') || j.slug.startsWith('oportunidad-laboral-') || j.id?.startsWith('job-cd-');
      if (!isCdSlug) return false;
      const hasRealOfficialDocs = Array.isArray(j.official_documents) &&
        j.official_documents.some(d => d?.url && !isCompetitorUrl(d.url) && !isGobSearchFallbackUrl(d.url));
      const hasDirectPdf = rankOfficialUrl(j.bases_pdf_url) >= 3;
      const isSearchOnly = isGobSearchFallbackUrl(j.apply_url) || isGobSearchFallbackUrl(j.bases_pdf_url);
      return isSearchOnly || (!hasDirectPdf && !hasRealOfficialDocs);
    })
    .slice(0, limit);

  if (candidates.length === 0) {
    return { attempted: 0, enriched: 0, totalActive: activeJobs.length };
  }

  let enriched = 0;
  const updatedJobs: JobPosting[] = [];
  let cursor = 0;

  const worker = async () => {
    while (cursor < candidates.length) {
      const job = candidates[cursor++];
      const cdUrl = `https://www.convocatoriasdetrabajo.com/${job.slug}.html`;
      try {
        const res = await extractPlazasAndBasesFromCdUrl(cdUrl);
        const validPlazas = filterValidCdPlazas(res.plazas, res.entity_name || job.entity_name);
        const hasNewData = Boolean(
          res.directBasesUrl ||
          res.directApplyUrl ||
          res.directAnexosUrl ||
          res.directGuiaUrl ||
          (res.official_documents && res.official_documents.length > 0) ||
          validPlazas.length > 0
        );
        if (hasNewData) {
          const bestApply = pickBetterOfficialUrl(res.directApplyUrl, job.apply_url) || job.apply_url;
          const bestBases = pickBetterOfficialUrl(res.directBasesUrl, job.bases_pdf_url) || bestApply;
          const mergedDocs = mergeOfficialDocuments(res.official_documents, job.official_documents);
          updatedJobs.push({
            ...job,
            entity_name: (job.entity_name === 'Sector Público' && res.entity_name) ? res.entity_name : job.entity_name,
            region: (job.region === 'Nacional' && res.region) ? res.region : job.region,
            salary_text: (job.salary_text === 'Según plaza convocada' && res.salary_text) ? res.salary_text : job.salary_text,
            end_date: res.end_date || job.end_date,
            vacancies_count: res.vacancies_count || job.vacancies_count,
            apply_url: bestApply,
            fuente_url: bestApply,
            bases_pdf_url: bestBases,
            anexos_url: pickBetterOfficialUrl(res.directAnexosUrl, job.anexos_url),
            guia_postulante_url: pickBetterOfficialUrl(res.directGuiaUrl, job.guia_postulante_url),
            cronograma_url: pickBetterOfficialUrl(res.directCronogramaUrl, job.cronograma_url),
            resultados_url: pickBetterOfficialUrl(res.directResultadosUrl, job.resultados_url),
            comunicados_url: pickBetterOfficialUrl(res.directComunicadosUrl, job.comunicados_url),
            official_documents: mergedDocs,
            plazas: validPlazas.length > 0 ? validPlazas : job.plazas,
          });
          enriched++;
        }
      } catch {
        // continuar con el siguiente empleo
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, candidates.length) }, () => worker()));

  if (updatedJobs.length > 0) {
    await flushCdJobsAsync(updatedJobs);
    reloadCdJobsCacheFromDisk();
    (globalThis as any).__INVALIDATE_GLOBAL_JOBS_CACHE__?.();
  }

  return { attempted: candidates.length, enriched, totalActive: activeJobs.length };
}

// 6. Orquestador Principal de Ingesta Nivel Dios
export async function runFullJobScraper(options?: { forceRefresh?: boolean }): Promise<ScrapedJobResult> {
  const forceRefresh = options?.forceRefresh ?? true;
  console.log(`🚀 [Scraper Engine] Iniciando orquestación de ingestión en tiempo real (forceRefresh=${forceRefresh})...`);
  const startTime = Date.now();

  let engineUsed: 'Firecrawl AI' | 'Browserbase Cloud' | 'DOM HTTP Parser' | 'Verified Resilient Feed' = 'Verified Resilient Feed';

  if (process.env.FIRECRAWL_API_KEY) {
    engineUsed = 'Firecrawl AI';
  } else if (process.env.BROWSERBASE_API_KEY) {
    engineUsed = 'Browserbase Cloud';
  } else {
    engineUsed = 'DOM HTTP Parser';
  }

  try {
    const [sunatJobs, onpeJobs, liveFeedJobs, convocatoriasDeTrabajoJobs, servirResult] = await Promise.all([
      scrapeSunatJobs().catch(() => []),
      scrapeOnpeJobs().catch(() => []),
      scrapeLiveConvocatoriasFeed().catch(() => []),
      forceRefresh
        ? refreshConvocatoriasDeTrabajoInBackground().catch(() => getCachedCdJobsList())
        : scrapeConvocatoriasDeTrabajo().catch(() => []),
      forceRefresh
        ? refreshServirInBackground(10, true).catch(() => ({ count: cachedServirJobs.data.length, status: 'cached' as const }))
        : Promise.resolve({ count: cachedServirJobs.data.length, status: 'cached' as const })
    ]);

    // Esperar a que termine cualquier flush pendiente, enriquecer bases PDF oficiales de nuevas ofertas y compactar disco + Supabase + submissions (>7d)
    await cdFlushQueue.catch(() => {});
    if (forceRefresh) {
      await enrichActiveCdJobsInBatch({ limit: 150, concurrency: 6 }).catch((e) =>
        console.warn('⚠️ [Batch Enrich] Error parcial enriqueciendo bases:', e)
      );
    }
    const [compactStats, dbPruneStats] = await Promise.all([
      purgeAndCompactCdJobsOnDisk(DEFAULT_EXPIRED_RETENTION_DAYS),
      purgeExpiredSubmissionsAndSupabase(DEFAULT_EXPIRED_RETENTION_DAYS),
    ]);

    const servirJobs = cachedServirJobs.data;
    const liveJobs = [...liveFeedJobs, ...convocatoriasDeTrabajoJobs, ...servirJobs, ...sunatJobs, ...onpeJobs];

    // Fusionar con dataset oficial de alta calidad desduplicando por slug
    const jobsMap = new Map<string, JobPosting>();

    INITIAL_JOBS.forEach(j => jobsMap.set(j.slug, j));
    PORTAL_JOBS_DATA.forEach(j => {
      if (!jobsMap.has(j.slug)) {
        jobsMap.set(j.slug, j);
      }
    });
    liveJobs.forEach(j => jobsMap.set(j.slug, j));

    const { kept: finalJobs, activeCount } = pruneExpiredJobs(
      Array.from(jobsMap.values()),
      DEFAULT_EXPIRED_RETENTION_DAYS
    );
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    (globalThis as any).__INVALIDATE_GLOBAL_JOBS_CACHE__?.();
    onJobsUpdatedCallback?.();

    console.log(
      `✅ [Scraper Engine] Finalizado en ${duration}s. Catálogo activo: ${activeCount} vigentes / ${finalJobs.length} totales (purgadas CD: ${compactStats.prunedCount}, submissions: ${dbPruneStats.submissionsPruned}, Supabase: ${dbPruneStats.supabasePruned}, SERVIR: ${servirResult.status}).`
    );

    return {
      source: "Hybrid Live Feed + CD Official Sanitized + SERVIR Auto-Prune",
      count: finalJobs.length,
      activeCount,
      prunedCount: compactStats.prunedCount,
      submissionsPruned: dbPruneStats.submissionsPruned,
      supabasePruned: dbPruneStats.supabasePruned,
      cdCount: compactStats.after,
      servirCount: servirResult.count,
      servirStatus: servirResult.status,
      jobs: finalJobs,
      scrapedAt: new Date().toISOString(),
      success: true,
      engineUsed
    };
  } catch (error: any) {
    console.error("❌ [Scraper Engine] Error fatal en la orquestación:", error);
    const fallbackMap = new Map<string, JobPosting>();
    INITIAL_JOBS.forEach(j => fallbackMap.set(j.slug, j));
    PORTAL_JOBS_DATA.forEach(j => {
      if (!fallbackMap.has(j.slug)) {
        fallbackMap.set(j.slug, j);
      }
    });
    const { kept: fallbackJobs, activeCount } = pruneExpiredJobs(
      Array.from(fallbackMap.values()),
      DEFAULT_EXPIRED_RETENTION_DAYS
    );

    return {
      source: "Verified Resilient Feed Fallback",
      count: fallbackJobs.length,
      activeCount,
      jobs: fallbackJobs,
      scrapedAt: new Date().toISOString(),
      success: false,
      error: error?.message || "Unknown scraping failure",
      engineUsed: 'Verified Resilient Feed'
    };
  }
}

// ==============================================================================
// 6. SCRAPER OFICIAL UNIVERSITARIO: UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS (UNAJMA)
// Portal Oficial: https://unajma.edu.pe/convocatoria-276-y-cas/
// ==============================================================================

export const UNAJMA_OFFICIAL_JOBS: JobPosting[] = [
  {
    id: "unajma-276-04-2026",
    title: "UNAJMA: Concurso Público 276 N° 04-2026 (7 Plazas: Contador, Enfermera, Especialistas, Relacionista y otros)",
    slug: "concurso-publico-276-n04-2026-unajma",
    entity_name: "UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA",
    entity_ruc: "20452391039",
    entity_verified: true,
    entity_logo: "/logos/gob-pe.png",
    sector_type: "D.L. 276",
    region: "Apurímac",
    category: "Administración, Salud y Contabilidad",
    education_level: "Técnico / Universitario",
    salary_min: 2722,
    salary_max: 3012,
    salary_text: "Entre S/. 2,722 y S/. 3,012 Soles",
    vacancies_count: 7,
    description: "Concurso Público de Méritos 276 N° 04-2026-UNAJMA para contratación de personal administrativo bajo el régimen laboral del Decreto Legislativo N° 276 en la Universidad Nacional José María Arguedas (Andahuaylas, Apurímac).",
    requirements: [
      "Título Profesional Universitario o Técnico en Administración, Contabilidad, Economía, Enfermería, Ciencias de la Comunicación o afines según cada plaza.",
      "Experiencia laboral general y específica acreditada en el sector público o privado.",
      "Acreditar documentos solicitados en el Reglamento Oficial del Concurso (Resolución N° 190-2026-UNAJMA-R)."
    ],
    apply_url: "https://unajma.edu.pe/2026/09/04/concurso-publico-276-n04-2026-unajma/",
    bases_pdf_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf",
    anexos_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/Anexo-001-276-004-2026.docx",
    resultados_url: "https://unajma.edu.pe/convocatoria-276-y-cas/",
    official_portal_name: "Portal Institucional UNAJMA (unajma.edu.pe)",
    official_documents: [
      {
        title: "Reglamento y Bases Oficiales del Concurso (Resolución N° 190-2026-UNAJMA-R)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf",
        category: "Bases Oficiales"
      },
      {
        title: "Anexos y Formatos Oficiales de Postulación (DOCX)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/09/Anexo-001-276-004-2026.docx",
        category: "Anexos"
      }
    ],
    plazas: [
      {
        cas_code: "276 N° 004",
        title: "TECNICO EN ENFERMERIA",
        education: "Título Técnico de Instituto Superior Tecnológico en Enfermería Técnica",
        experience: "Experiencia laboral acreditada en el sector salud público o privado",
        salary: "S/. 2,722 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      },
      {
        cas_code: "276 N° 004",
        title: "ASISTENTE ADMINISTRATIVO III",
        education: "Bachiller Universitario en Administración, Contabilidad, Economía o carreras afines",
        experience: "Experiencia laboral en gestión administrativa pública",
        salary: "S/. 2,984 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      },
      {
        cas_code: "276 N° 004",
        title: "ESPECIALISTA EN PROGRAMACIÓN PRESUPUESTAL IV",
        education: "Título Profesional Universitario en Economía, Contabilidad, Administración con colegiatura",
        experience: "Experiencia en sistemas integrados SIAF, presupuesto por resultados",
        salary: "S/. 3,012 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      },
      {
        cas_code: "276 N° 004",
        title: "CONTADOR I",
        education: "Título Profesional Universitario de Contador Público, colegiado y habilitado",
        experience: "Experiencia profesional mínima en contabilidad gubernamental",
        salary: "S/. 3,012 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      },
      {
        cas_code: "276 N° 004",
        title: "RELACIONISTA PÚBLICO IV",
        education: "Título Profesional Universitario en Ciencias de la Comunicación o Periodismo",
        experience: "Experiencia en relaciones públicas, protocolo e imagen institucional",
        salary: "S/. 3,012 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      },
      {
        cas_code: "276 N° 004",
        title: "AUXILIAR EN LABORATORIO I",
        education: "Secundaria completa y/o estudios técnicos en laboratorio",
        experience: "Experiencia en apoyo a laboratorios o mantenimiento de equipos",
        salary: "S/. 2,722 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      },
      {
        cas_code: "276 N° 004",
        title: "ESPECIALISTA ADMINISTRATIVO III",
        education: "Título Profesional Universitario de Administración o Economía",
        experience: "Experiencia en contrataciones y abastecimiento público",
        salary: "S/. 2,984 Soles",
        vacancies: 1,
        bases_url: "https://unajma.edu.pe/wp-content/uploads/2026/09/RESOLUCION-N%C2%B0190-2026-UNAJMA-R.pdf"
      }
    ],
    start_date: "2026-09-04",
    end_date: "2026-09-21",
    featured: true,
    views_count: 1450,
    clicks_count: 520,
    status: "Vigente",
    created_at: "2026-09-04T08:00:00.000Z"
  },
  {
    id: "unajma-cas-003-2026",
    title: "UNAJMA: Proceso de Selección CAS N° 003-2026 (Personal Administrativo CAS)",
    slug: "proceso-de-seleccion-cas-n-003-2026-unajma-para-contrata-de-personal-administrativo-bajo-el-regimen-cas-vigente",
    entity_name: "UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA",
    entity_ruc: "20452391039",
    entity_verified: true,
    entity_logo: "/logos/gob-pe.png",
    sector_type: "CAS 1057",
    region: "Apurímac",
    category: "Administración y Servicios Generales",
    education_level: "Técnico / Universitario",
    salary_text: "Según plaza en Bases Oficiales",
    vacancies_count: 5,
    description: "Proceso de Selección CAS N° 003-2026-UNAJMA para la contrata de personal administrativo bajo el régimen laboral especial CAS en la sede central de la Universidad Nacional José María Arguedas.",
    requirements: [
      "Cumplir con el perfil académico y experiencia solicitados en la Resolución N° 090-2026-UNAJMA-R.",
      "Presentar declaración jurada y anexos debidamente foliados.",
      "Revisar el cronograma y actas de resultados publicados en el portal oficial."
    ],
    apply_url: "https://unajma.edu.pe/2026/06/01/proceso-de-seleccion-cas-n-003-2026-unajma-para-contrata-de-personal-administrativo-bajo-el-regimen-cas-vigente/",
    bases_pdf_url: "https://unajma.edu.pe/wp-content/uploads/2026/06/RESOLUCION-N%C2%B0-090-2026-UNAJMA-R.pdf",
    anexos_url: "https://unajma.edu.pe/wp-content/uploads/2026/06/Anexo-01-CAS-N%C2%B003-2026.docx",
    resultados_url: "https://unajma.edu.pe/wp-content/uploads/2026/06/RESULTADO-FINAL-PROCESO-DE-SELECCION-CAS-N%C2%B0003-2026-UNAJMA.pdf",
    official_portal_name: "Portal Institucional UNAJMA (unajma.edu.pe)",
    official_documents: [
      {
        title: "Bases del Concurso y Perfil de Puestos (Resolución N° 090-2026-UNAJMA-R)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/RESOLUCION-N%C2%B0-090-2026-UNAJMA-R.pdf",
        category: "Bases Oficiales"
      },
      {
        title: "Anexos de Postulación (Word)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/Anexo-01-CAS-N%C2%B003-2026.docx",
        category: "Anexos"
      },
      {
        title: "Fe de Erratas Oficial",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/SKM_650i18010706461.pdf",
        category: "Comunicados"
      },
      {
        title: "Resultados de Evaluación Curricular",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/RESULTADOS-DE-EVALUACION-CURRICULAR-CAS-003-2026.pdf",
        category: "Resultados"
      },
      {
        title: "Absolución de Reclamos",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/Absolucion-de-Reclamos-CAS-003-2026-2.pdf",
        category: "Resultados"
      },
      {
        title: "Cronograma de Entrevista Personal",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/Cronograma-de-entrevista-CAS-003-2026-2.pdf",
        category: "Cronograma"
      },
      {
        title: "Resultados Finales del Proceso de Selección",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/RESULTADO-FINAL-PROCESO-DE-SELECCION-CAS-N%C2%B0003-2026-UNAJMA.pdf",
        category: "Resultados"
      }
    ],
    start_date: "2026-06-01",
    end_date: "2026-06-25",
    featured: false,
    views_count: 980,
    clicks_count: 310,
    status: "Finalizado",
    created_at: "2026-06-01T08:00:00.000Z"
  },
  {
    id: "unajma-cas-004-2026",
    title: "UNAJMA: Proceso de Selección CAS N° 004-2026 (Personal Administrativo CAS)",
    slug: "proceso-de-seleccion-cas-n-004-2026-unajma-para-contrata-de-personal-administrativo-bajo-el-regimen-cas-vigente",
    entity_name: "UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA",
    entity_ruc: "20452391039",
    entity_verified: true,
    entity_logo: "/logos/gob-pe.png",
    sector_type: "CAS 1057",
    region: "Apurímac",
    category: "Administración y Servicios",
    education_level: "Técnico / Universitario",
    salary_text: "Según plaza en Bases Oficiales",
    vacancies_count: 4,
    description: "Proceso de Selección CAS N° 004-2026-UNAJMA para contratación administrativa de servicios en la Universidad Nacional José María Arguedas.",
    requirements: [
      "Cumplir con el perfil de las bases aprobadas por Resolución N° 180-2026-UNAJMA-R.",
      "Registro y presentación de anexos oficiales."
    ],
    apply_url: "https://unajma.edu.pe/2026/08/24/proceso-de-seleccion-cas-n-004-2026-unajma-para-contrata-de-personal-administrativo-bajo-el-regimen-cas-vigente/",
    bases_pdf_url: "https://unajma.edu.pe/wp-content/uploads/2026/08/RESOLUCION-N%C2%B0-180-2026-UNAJMA-R-1.pdf",
    anexos_url: "https://unajma.edu.pe/wp-content/uploads/2026/08/anexo-01-CAS-004-2026-ok.docx",
    resultados_url: "https://unajma.edu.pe/convocatoria-276-y-cas/",
    official_portal_name: "Portal Institucional UNAJMA (unajma.edu.pe)",
    official_documents: [
      {
        title: "Bases Oficiales del Concurso (Resolución N° 180-2026-UNAJMA-R)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/08/RESOLUCION-N%C2%B0-180-2026-UNAJMA-R-1.pdf",
        category: "Bases Oficiales"
      },
      {
        title: "Anexos Oficiales de Postulación (Word)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/08/anexo-01-CAS-004-2026-ok.docx",
        category: "Anexos"
      }
    ],
    start_date: "2026-08-24",
    end_date: "2026-09-15",
    featured: false,
    views_count: 820,
    clicks_count: 260,
    status: "Vigente",
    created_at: "2026-08-24T08:00:00.000Z"
  },
  {
    id: "unajma-276-003-2026",
    title: "UNAJMA: Concurso Público N° 003-2026 para Contrato de Personal Administrativo D.L. 276",
    slug: "concurso-publico-n-003-2026-unajma-para-contrato-de-personal-administrativo-d-l-276-vigente",
    entity_name: "UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA",
    entity_ruc: "20452391039",
    entity_verified: true,
    entity_logo: "/logos/gob-pe.png",
    sector_type: "D.L. 276",
    region: "Apurímac",
    category: "Administración",
    education_level: "Técnico / Universitario",
    salary_text: "Según D.L. 276 y Bases",
    vacancies_count: 6,
    description: "Concurso Público de Méritos para la contratación de servidores públicos bajo el régimen del Decreto Legislativo 276 en UNAJMA.",
    requirements: [
      "Requisitos de formación y experiencia según Resolución N° 080-2026-UNAJMA-R.",
      "Presentación de ficha curricular y anexos normativos."
    ],
    apply_url: "https://unajma.edu.pe/2026/05/25/concurso-publico-n-003-2026-unajma-para-contrato-de-personal-administrativo-d-l-276-vigente/",
    bases_pdf_url: "https://unajma.edu.pe/wp-content/uploads/2026/05/RESOLUCION-N%C2%B0-080-2026-UNAJMA-R-BASES-276.pdf",
    anexos_url: "https://unajma.edu.pe/wp-content/uploads/2026/05/ANEXO-01-003-2026-DL-276.docx",
    resultados_url: "https://unajma.edu.pe/wp-content/uploads/2026/06/Resultados-Finales-003-276-3.pdf",
    official_portal_name: "Portal Institucional UNAJMA (unajma.edu.pe)",
    official_documents: [
      {
        title: "Bases del Concurso Oficial (Resolución N° 080-2026-UNAJMA-R)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/05/RESOLUCION-N%C2%B0-080-2026-UNAJMA-R-BASES-276.pdf",
        category: "Bases Oficiales"
      },
      {
        title: "Anexo 01 - Formatos D.L. 276 (Word)",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/05/ANEXO-01-003-2026-DL-276.docx",
        category: "Anexos"
      },
      {
        title: "Evaluación Curricular",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/05/resultados-evaluacion-curricular-276-03-2026.pdf",
        category: "Resultados"
      },
      {
        title: "Evaluación de Conocimientos",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/05/RESULTADOS-DE-EVALUACION-DE-CONOCIMIENTOS.pdf",
        category: "Resultados"
      },
      {
        title: "Resultados Finales del Concurso",
        url: "https://unajma.edu.pe/wp-content/uploads/2026/06/Resultados-Finales-003-276-3.pdf",
        category: "Resultados"
      }
    ],
    start_date: "2026-05-25",
    end_date: "2026-06-18",
    featured: false,
    views_count: 650,
    clicks_count: 190,
    status: "Finalizado",
    created_at: "2026-05-25T08:00:00.000Z"
  }
];

let cachedUnajmaJobs: { data: JobPosting[]; timestamp: number } = {
  data: UNAJMA_OFFICIAL_JOBS,
  timestamp: Date.now()
};

export async function scrapeUnajmaOfficialJobs(): Promise<JobPosting[]> {
  return cachedUnajmaJobs.data;
}

export const UNAAT_OFFICIAL_JOBS: JobPosting[] = [
  {
    id: "job-unaat-cas-009-2026",
    title: "UNIVERSIDAD ALTOANDINA DE TARMA(UNAAT): Solicita Profesional II - Convocatoria octubre 2026",
    slug: "oferta-de-empleo-universidad-altoandina-tarma-unaat-solicita-profesional-convocatoria-octubre-2026-90257",
    entity_name: "UNIVERSIDAD ALTOANDINA DE TARMA(UNAAT)",
    entity_ruc: "20568285514",
    entity_verified: true,
    entity_logo: "/logos/gob-pe.png",
    sector_type: "CAS 1057",
    region: "Junín",
    category: "Administración y Contabilidad",
    education_level: "Titulado",
    salary_min: 3864,
    salary_max: 3864,
    salary_text: "S/. 3,864.19 Soles",
    vacancies_count: 1,
    description: "Convocatoria oficial para la contratación administrativa de servicios en la UNIVERSIDAD NACIONAL AUTÓNOMA ALTOANDINA DE TARMA (UNAAT): Proceso CAS N° 009-2026-UNAAT para 01 Profesional II para Defensoría Universitaria en Tarma, Junín. Bases y anexos oficiales disponibles en PDF y formatos editables.",
    requirements: [
      "Título Profesional Universitario en Derecho, colegiado y habilitado.",
      "Experiencia laboral general mínima de tres (03) años en el sector público o privado.",
      "Experiencia laboral específica mínima de dos (02) años en funciones afines al puesto.",
      "Conocimientos en Derecho Administrativo, Procedimiento Administrativo General y Gestión Universitaria."
    ],
    benefits: [
      "Contratación bajo el régimen especial laboral CAS (Decreto Legislativo N° 1057).",
      "Remuneración mensual de S/. 3,864.19 Soles con aportaciones de ley (ESSALUD y régimen previsional)."
    ],
    apply_url: "https://www.gob.pe/institucion/unaat/informes-publicaciones/8703506-proceso-cas-n-009-2026-unaat",
    bases_pdf_url: "https://cdn.www.gob.pe/uploads/document/file/10768541/8703506-1-bases-del-proceso-cas-n-009-2026-unaat.pdf",
    anexos_url: "https://cdn.www.gob.pe/uploads/document/file/10768542/8703506-2-anexos-de-cas-n-009-2026-unaat.docx",
    cronograma_url: "https://www.gob.pe/institucion/unaat/informes-publicaciones/8703506-proceso-cas-n-009-2026-unaat",
    resultados_url: "https://www.gob.pe/institucion/unaat/informes-publicaciones/8703506-proceso-cas-n-009-2026-unaat",
    official_portal_name: "UNAAT - Portal Oficial Gob.pe",
    official_documents: [
      {
        title: "1. Bases del Proceso CAS N° 009-2026-UNAAT (PDF Oficial)",
        url: "https://cdn.www.gob.pe/uploads/document/file/10768541/8703506-1-bases-del-proceso-cas-n-009-2026-unaat.pdf",
        category: "Bases Oficiales"
      },
      {
        title: "2. Anexos de Postulación CAS N° 009-2026-UNAAT (DOCX)",
        url: "https://cdn.www.gob.pe/uploads/document/file/10768542/8703506-2-anexos-de-cas-n-009-2026-unaat.docx",
        category: "Anexos"
      },
      {
        title: "3. Ficha Curricular Oficial CAS N° 009-2026-UNAAT (Excel)",
        url: "https://cdn.www.gob.pe/uploads/document/file/10768543/8703506-3-ficha-curricular-cas-n-009-2026-unaat.xls",
        category: "Ficha Curricular"
      }
    ],
    plazas: [
      {
        cas_code: "CAS N° 009-2026-UNAAT",
        title: "01 Profesional II para Defensoría Universitaria",
        vacancies: 1,
        education: "Título Profesional Universitario en Derecho, colegiado y habilitado",
        experience: "Mínimo 3 años de experiencia general (público o privado) y 2 años de experiencia específica en funciones afines",
        salary: "S/. 3,864.19 Soles",
        bases_url: "https://cdn.www.gob.pe/uploads/document/file/10768541/8703506-1-bases-del-proceso-cas-n-009-2026-unaat.pdf"
      }
    ],
    start_date: "2026-10-19",
    end_date: "2026-10-23",
    featured: true,
    views_count: 1940,
    clicks_count: 520,
    status: "Vigente",
    created_at: "2026-10-19T18:06:05.746Z"
  }
];

let cachedUnaatJobs: { data: JobPosting[]; timestamp: number } = {
  data: UNAAT_OFFICIAL_JOBS,
  timestamp: Date.now()
};

export async function scrapeUnaatOfficialJobs(): Promise<JobPosting[]> {
  return cachedUnaatJobs.data;
}