import { NextResponse } from 'next/server';
import {
  resolveEntityCanonicalPortal,
  isCompetitorUrl,
  isGobSearchFallbackUrl,
  sanitizeOfficialUrl,
  decodeHtmlEntities,
  cleanEntityDisplayName,
  resolveRealServirAndEntityBases,
  getJobPostingBySlug,
  fetchGovText
} from '@atpdev/database';
import { getPeruYear } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

interface OfficialDoc {
  title: string;
  url: string;
  category: string;
}

function cleanTitle(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/^\[PDF\]\s*/i, '')
    .replace(/\.pdf$/i, '')
    .replace(/\s*-\s*Informes\s+y\s+publicaciones.*$/i, '')
    .replace(/\s*-\s*Gob\.pe$/i, '')
    .replace(/\s*-\s*Plataforma\s+del\s+Estado\s+Peruano$/i, '')
    .replace(/\s*-\s*Presidencia\s+de\s+la\s+República.*/i, '')
    .replace(/\s*-\s*Ministerio\s+de\s+Educación.*/i, '')
    .trim();
}

function extractTargetYear(startDate?: string, endDate?: string, title?: string): number {
  if (endDate) {
    const m = endDate.match(/\b(202[4-9]|203\d)\b/);
    if (m) return parseInt(m[1], 10);
  }
  if (startDate) {
    const m = startDate.match(/\b(202[4-9]|203\d)\b/);
    if (m) return parseInt(m[1], 10);
  }
  if (title) {
    const m = title.match(/\b(202[4-9]|203\d)\b/);
    if (m) return parseInt(m[1], 10);
  }
  return getPeruYear();
}

function isAncientOrMismatchYear(text: string, targetYear: number): boolean {
  const minValidYear = Math.min(2024, targetYear - 2);
  const yearMatches = text.match(/\b(19\d{2}|20\d{2})\b/g);
  if (!yearMatches) return false;

  let hasAncient = false;
  let hasValid = false;

  for (const ym of yearMatches) {
    const y = parseInt(ym, 10);
    if (y === 1057 || y === 276 || y === 728) continue;
    if (y >= 1990 && y <= targetYear + 1) {
      if (y >= minValidYear) {
        hasValid = true;
      } else {
        hasAncient = true;
      }
    }
  }

  return hasAncient && !hasValid;
}

function isAcademicOrIrrelevantUrl(url: string): boolean {
  const low = url.toLowerCase();
  if (low.includes('aplicativo.pj.gob.pe/repositoriopsep')) return false;
  if (low.includes('archivos.mpfn.gob.pe/convoca/anexo-archivo/')) return false;

  const badUrlTokens = [
    'repositorio.', 'tesis.', 'cybertesis', 'bitstream', 'bitstreams',
    '/handle/', 'dspace', 'scielo', 'dialnet', 'redalyc', 'alicia.concytec',
    'pei-', 'poi-', 'rof-', 'mof-', 'tupa-', 'silabo', 'malla-curricular',
    'pedagogico', 'instituto-pedagogico', 'balotario', 'materia', 'curso',
    'investigacion', 'revista.', 'revistas.', 'articulos', 'academic',
    'conflictividad', 'willaqniki', 'jurisprudencia', 'sentencia',
    'ordenanza', 'adjudicacion', 'adjudicación', 'licitacion', 'licitación', 'subasta'
  ];
  return badUrlTokens.some(token => low.includes(token));
}

function isAcademicOrIrrelevantTitle(title: string): boolean {
  const low = title.toLowerCase();
  const badTitleWords = [
    'tesis', 'grado académico', 'grado academico', 'para optar el grado',
    'maestro en', 'maestría en', 'maestria en', 'doctor en', 'doctorado',
    'licenciatura en', 'licenciado en', 'proyecto educativo institucional',
    'plan estratégico', 'plan estrategico', 'plan operativo institucional',
    'reglamento de organización', 'reglamento de organizacion', 'manual de organización',
    'manual de organizacion', 'tupa', 'texto único de procedimientos',
    'texto unico de procedimientos', 'memoria anual', 'rendición de cuentas',
    'rendicion de cuentas', 'silabo', 'malla curricular', 'examen de admisión',
    'examen de admision', 'balotario', 'instituto de educación superior pedagógico',
    'conflictividad', 'willaqniki', 'dialogo y prevencion', 'diálogo y prevención',
    'boletin', 'boletín', 'revista', 'informe mensual', 'diferencias, controversias',
    'conflicto social', 'conflictos sociales', 'observatorio', 'censo', 'anuario',
    'ley de presupuesto', 'proyecto de ley', 'sentencia',
    'ordenanza', 'ordenanza municipal', 'resolución de alcaldía', 'resolucion de alcaldia',
    'resolución ministerial', 'resolucion ministerial', 'resolución directoral', 'resolucion directoral',
    'resolución de gerencia', 'resolucion de gerencia', 'directiva administrativa',
    'adquisición de bienes', 'adquisicion de bienes', 'adjudicación simplificada', 'adjudicacion simplificada',
    'licitación pública', 'licitacion publica', 'subasta inversa'
  ];
  return badTitleWords.some(w => low.includes(w));
}

function categorizeDocument(title: string, url: string): string {
  const low = (title + ' ' + url).toLowerCase();
  if (low.includes('anexo') || low.includes('formato') || low.includes('declaracion') || low.includes('declaración')) {
    return 'Anexos Oficiales (PDF)';
  }
  if (low.includes('perfil') || low.includes('tdr')) {
    return 'Perfil del Puesto / TDR (PDF)';
  }
  if (low.includes('cronograma') || low.includes('etapa')) {
    return 'Cronograma Oficial (PDF)';
  }
  if (low.includes('cuadro') || low.includes('plaza')) {
    return 'Cuadro de Plazas (PDF)';
  }
  if (low.includes('resultado') || low.includes('evaluacion') || low.includes('evaluación') || low.includes('apto') || low.includes('merito')) {
    return 'Resultados Oficiales (PDF)';
  }
  if (low.includes('comunicado') || low.includes('fe de errata')) {
    return 'Comunicado Oficial (PDF)';
  }
  return 'Bases Oficiales (PDF)';
}

function extractCleanJobRole(title: string, entityName?: string): string {
  let role = decodeHtmlEntities(title || '').trim();
  role = role.replace(/^[^:]+:\s*/, '');

  if (entityName) {
    const rawClean = cleanEntityDisplayName(entityName).replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
    const escapedEntity = rawClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (escapedEntity) {
      role = role.replace(new RegExp(`^${escapedEntity}\\s*`, 'i'), '');
      role = role.replace(new RegExp(`\\b${escapedEntity}\\b`, 'gi'), '');
    }
  }

  role = role
    .replace(/^convocatoria\s+(?:de\s+trabajo\s+|cas\s+|publica\s+|pública\s+)?/i, '')
    .replace(/^proceso\s+cas\s+n[ºo°]?\s*\d+\s*-?\s*\d*\s*(?::\s*)?/i, '')
    .replace(/^cas\s+n[ºo°]?\s*\d+\s*(?:[-–]\s*\d+)?\s*(?::\s*)?/i, '')
    .replace(/\(\d+\)\s*/g, '')
    .trim();

  return role.slice(0, 60).trim();
}

function extractCasCode(title: string): string | null {
  const match = title.match(/\bCAS\s*(?:N[°º]?\s*)?(\d+(?:-\d+)?(?:-(?:202[4-9]|203\d))?)\b/i);
  return match ? match[0].trim() : null;
}

/**
 * Rastreo directo en Gob.pe solo dentro de la institución correspondiente (sin inventar ni redactar textos)
 */
async function scrapeGobPeInstitutionDocuments(
  cleanEntity: string,
  cleanRole: string,
  casCode: string | null,
  portalUrl?: string,
  targetYear = getPeruYear()
): Promise<OfficialDoc[]> {
  const docs: OfficialDoc[] = [];

  try {
    const instSlug = portalUrl?.match(/\/institucion\/([^\/?#]+)/i)?.[1];
    if (!instSlug) return docs;

    const queryTerm = `${cleanEntity} ${casCode || cleanRole} convocatoria CAS ${targetYear}`.trim();
    const searchUrl = `https://www.gob.pe/busquedas?contenido[]=publicaciones&term=${encodeURIComponent(queryTerm)}`;

    const targetUrlsToInspect: string[] = [];
    if (portalUrl && portalUrl.includes(`/institucion/${instSlug}/informes-publicaciones/`)) {
      targetUrlsToInspect.push(portalUrl);
    }

    const searchRes = await fetchGovText(searchUrl, { timeoutMs: 5000 });
    if (searchRes && searchRes.status === 200) {
      const pubLinks = [
        ...searchRes.text.matchAll(
          new RegExp(`href=["']((?:https:\\/\\/www\\.gob\\.pe)?\\/institucion\\/${instSlug}\\/informes-publicaciones\\/\\d+-[^"']+)["']`, 'gi')
        )
      ];
      for (const m of pubLinks.slice(0, 3)) {
        const fullUrl = m[1].startsWith('http') ? m[1] : `https://www.gob.pe${m[1]}`;
        if (!isAncientOrMismatchYear(fullUrl, targetYear) && !targetUrlsToInspect.includes(fullUrl)) {
          targetUrlsToInspect.push(fullUrl);
        }
      }
    }

    for (const pageUrl of targetUrlsToInspect.slice(0, 2)) {
      const pageRes = await fetchGovText(pageUrl, { timeoutMs: 5000 });
      if (!pageRes || pageRes.status !== 200) continue;

      const pdfMatches = [
        ...pageRes.text.matchAll(
          /<a[^>]+href=["'](https:\/\/cdn\.www\.gob\.pe\/uploads\/document\/file\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
        )
      ];
      for (const pm of pdfMatches.slice(0, 8)) {
        const pdfUrl = pm[1].trim();
        const rawText = pm[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        const docTitle = cleanTitle(rawText || `Bases Oficiales (${cleanEntity})`);
        if (isAcademicOrIrrelevantUrl(pdfUrl) || isAcademicOrIrrelevantTitle(docTitle)) continue;
        if (isAncientOrMismatchYear(docTitle + ' ' + pdfUrl, targetYear)) continue;

        if (!docs.some(d => d.url === pdfUrl)) {
          docs.push({
            title: docTitle,
            url: pdfUrl,
            category: categorizeDocument(docTitle, pdfUrl)
          });
        }
      }
    }
  } catch {
    // ignore
  }

  return docs;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const slug = body.slug;
    const title = body.title;
    const entity_name = body.entity_name || body.entityName || body.entity;
    const region = body.region || body.department;
    const start_date = body.start_date;
    const end_date = body.end_date;
    const forceRefresh = Boolean(body.forceRefresh);

    if (!entity_name && !title) {
      return NextResponse.json({ error: 'Faltan parámetros de búsqueda (título o entidad)' }, { status: 400 });
    }

    const cleanEntity = cleanEntityDisplayName(entity_name) || decodeHtmlEntities(entity_name) || 'Entidad del Estado';
    const cleanJobTitle = decodeHtmlEntities(title) || 'Convocatoria Pública';
    const targetYear = extractTargetYear(start_date, end_date, cleanJobTitle);
    const canonicalPortal = resolveEntityCanonicalPortal(cleanEntity);
    const safePortalUrl = sanitizeOfficialUrl(canonicalPortal.url, undefined, cleanEntity);

    // 0. Consultar primero la ficha real del empleo (que extrae y cachea los enlaces PDF/DOCX/Portal oficiales reales de la convocatoria)
    const officialDocuments: OfficialDoc[] = [];
    const officialPages: OfficialDoc[] = [];
    let resolvedPortalUrl = safePortalUrl;
    let resolvedPortalName = canonicalPortal.portalName;

    const pushUniqueDoc = (target: OfficialDoc[], item: OfficialDoc) => {
      if (!item?.url) return;
      const cleanUrl = item.url.trim();
      if (!cleanUrl || isCompetitorUrl(cleanUrl)) return;
      if (!target.some(x => x.url.toLowerCase() === cleanUrl.toLowerCase())) {
        target.push({ ...item, url: cleanUrl, title: decodeHtmlEntities(item.title) || item.title });
      }
    };

    const isFileUrl = (u: string) => {
      const low = u.toLowerCase();
      return (
        /\.(pdf|docx?|xlsx?|zip|rar)(\?|$)/i.test(low) ||
        low.includes('drive.google.com') ||
        low.includes('docs.google.com') ||
        low.includes('archivos.mpfn.gob.pe') ||
        low.includes('/anexo-archivo/') ||
        low.includes('descargar_bases') ||
        low.includes('descargar_tdr') ||
        low.includes('format=docx')
      );
    };

    if (slug) {
      try {
        const job = await getJobPostingBySlug(decodeURIComponent(slug));
        if (job) {
          if (job.apply_url && !isCompetitorUrl(job.apply_url) && !isGobSearchFallbackUrl(job.apply_url)) {
            resolvedPortalUrl = job.apply_url.trim();
            resolvedPortalName = job.official_portal_name || canonicalPortal.portalName || cleanEntity;
          }
          if (Array.isArray(job.official_documents)) {
            for (const d of job.official_documents) {
              if (!d?.url || isCompetitorUrl(d.url) || isGobSearchFallbackUrl(d.url)) continue;
              const targetList = isFileUrl(d.url) ? officialDocuments : officialPages;
              pushUniqueDoc(targetList, {
                title: d.title || 'Documento Oficial',
                url: d.url,
                category: d.category || (isFileUrl(d.url) ? 'Bases Oficiales (PDF)' : 'Portal Oficial de Convocatoria')
              });
            }
          }
          if (job.bases_pdf_url && !isCompetitorUrl(job.bases_pdf_url) && !isGobSearchFallbackUrl(job.bases_pdf_url)) {
            pushUniqueDoc(isFileUrl(job.bases_pdf_url) ? officialDocuments : officialPages, {
              title: isFileUrl(job.bases_pdf_url) ? `Bases Oficiales — ${cleanEntity}` : `Portal Oficial de las Bases — ${cleanEntity}`,
              url: job.bases_pdf_url,
              category: isFileUrl(job.bases_pdf_url) ? 'Bases Oficiales (PDF)' : 'Portal Oficial de Convocatoria'
            });
          }
          if (job.anexos_url && !isCompetitorUrl(job.anexos_url) && !isGobSearchFallbackUrl(job.anexos_url)) {
            pushUniqueDoc(officialDocuments, {
              title: `Anexos y Declaraciones Juradas — ${cleanEntity}`,
              url: job.anexos_url,
              category: 'Anexos y Declaraciones Juradas'
            });
          }
          if (job.guia_postulante_url && !isCompetitorUrl(job.guia_postulante_url) && !isGobSearchFallbackUrl(job.guia_postulante_url)) {
            pushUniqueDoc(officialDocuments, {
              title: `Guía del Postulante / Instructivo — ${cleanEntity}`,
              url: job.guia_postulante_url,
              category: 'Guía del Postulante (PDF)'
            });
          }
          if (job.cronograma_url && !isCompetitorUrl(job.cronograma_url) && !isGobSearchFallbackUrl(job.cronograma_url)) {
            pushUniqueDoc(isFileUrl(job.cronograma_url) ? officialDocuments : officialPages, {
              title: `Cronograma Oficial — ${cleanEntity}`,
              url: job.cronograma_url,
              category: 'Cronograma Oficial'
            });
          }
          if (Array.isArray(job.plazas)) {
            for (const p of job.plazas.slice(0, 6)) {
              if (p.bases_url && !isCompetitorUrl(p.bases_url) && !isGobSearchFallbackUrl(p.bases_url) && isFileUrl(p.bases_url)) {
                pushUniqueDoc(officialDocuments, {
                  title: `Bases / Perfil ${p.cas_code ? `${p.cas_code}: ` : ''}${p.title}`,
                  url: p.bases_url,
                  category: 'Bases Oficiales (PDF)'
                });
              }
            }
          }
        }
      } catch {
        // continuar con extracción SERVIR/Gob.pe
      }
    }

    // 1. Si aún no tenemos archivos PDF/DOCX reales (o si es de SERVIR o se forzó recarga), complementar con SERVIR y el portal institucional
    const hasRealFilesAlready = officialDocuments.some(d => !d.url.startsWith('/api/') && !isGobSearchFallbackUrl(d.url));
    let realServirData: Awaited<ReturnType<typeof resolveRealServirAndEntityBases>> | null = null;
    if (!hasRealFilesAlready || forceRefresh || (slug && slug.startsWith('servir-'))) {
      realServirData = await resolveRealServirAndEntityBases({
        slug,
        title: cleanJobTitle,
        entityName: cleanEntity,
        region,
        applyUrl: resolvedPortalUrl,
        existingDocs: officialDocuments,
        forceRefresh
      });

      for (const d of realServirData.officialDocuments) {
        if (!isGobSearchFallbackUrl(d.url)) pushUniqueDoc(officialDocuments, d);
      }
      for (const p of realServirData.officialPages) {
        if (!isGobSearchFallbackUrl(p.url)) pushUniqueDoc(officialPages, p);
      }
      if (realServirData.primaryOfficialPageUrl && !isCompetitorUrl(realServirData.primaryOfficialPageUrl) && !isGobSearchFallbackUrl(realServirData.primaryOfficialPageUrl)) {
        if (isGobSearchFallbackUrl(resolvedPortalUrl)) {
          resolvedPortalUrl = realServirData.primaryOfficialPageUrl;
          resolvedPortalName = realServirData.primaryOfficialPageName || resolvedPortalName;
        }
      }
    }

    // 2. Si la institución publica en Gob.pe y aún no hay PDFs extraídos, buscar en la sección informes-publicaciones de esa misma institución
    const hasExternalPdf = officialDocuments.some(d => !d.url.startsWith('/api/'));
    if (!hasExternalPdf && resolvedPortalUrl.includes('gob.pe/institucion/')) {
      const cleanRole = extractCleanJobRole(cleanJobTitle, cleanEntity);
      const casCode = extractCasCode(cleanJobTitle);
      const gobDocs = await scrapeGobPeInstitutionDocuments(cleanEntity, cleanRole, casCode, resolvedPortalUrl, targetYear);
      for (const gd of gobDocs) {
        pushUniqueDoc(officialDocuments, gd);
      }
    }

    // Asegurar el portal oficial real si aún no figura
    if (resolvedPortalUrl && !isCompetitorUrl(resolvedPortalUrl)) {
      const isSearch = isGobSearchFallbackUrl(resolvedPortalUrl);
      const hasAnyReal = officialDocuments.length > 0 || officialPages.some(p => !isGobSearchFallbackUrl(p.url));
      if (!isSearch || !hasAnyReal) {
        pushUniqueDoc(officialPages, {
          title: isSearch
            ? `Publicaciones recientes ${targetYear} en Gob.pe — ${cleanEntity}`
            : `Portal Oficial de Convocatorias — ${resolvedPortalName || cleanEntity}`,
          url: resolvedPortalUrl,
          category: isSearch ? 'Búsqueda Oficial Gob.pe' : 'Portal Oficial de Convocatoria'
        });
      }
    }

    // Combinar únicamente documentos oficiales reales y las páginas oficiales reales donde se encuentran las bases (cero redacción IA)
    const combinedRealItems: OfficialDoc[] = [];
    for (const d of officialDocuments) {
      pushUniqueDoc(combinedRealItems, d);
    }
    for (const p of officialPages) {
      pushUniqueDoc(combinedRealItems, p);
    }

    const hasRealLink = combinedRealItems.some(x => !isGobSearchFallbackUrl(x.url));
    const finalItems = hasRealLink
      ? combinedRealItems.filter(x => !isGobSearchFallbackUrl(x.url))
      : combinedRealItems;

    const primaryPortalUrl = finalItems.find(x => !isFileUrl(x.url))?.url || resolvedPortalUrl;
    const primaryBasesUrl = officialDocuments.find(d => !d.url.startsWith('/api/'))?.url || realServirData?.directBasesPdfUrl || primaryPortalUrl;

    return NextResponse.json({
      success: true,
      found: finalItems.length > 0,
      official_documents: finalItems,
      directBasesUrl: primaryBasesUrl,
      portalName: resolvedPortalName || canonicalPortal.portalName,
      portalUrl: primaryPortalUrl,
      servirDetail: realServirData?.servirDetail,
      isSpecific: !isGobSearchFallbackUrl(primaryPortalUrl),
      message: hasRealLink
        ? `Enlaces oficiales reales verificados para ${cleanEntity}.`
        : `Se muestra el buscador oficial ${targetYear} en Gob.pe para ${cleanEntity}.`
    });
  } catch (err: any) {
    console.error('Error in /api/ai/resolve-bases:', err);
    return NextResponse.json(
      { error: err?.message || 'Error al localizar las bases oficiales reales' },
      { status: 500 }
    );
  }
}
