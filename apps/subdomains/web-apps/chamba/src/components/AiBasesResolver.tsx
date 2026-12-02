'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Download,
  RefreshCw,
  Globe,
  FileSpreadsheet,
  BookOpen
} from 'lucide-react';
import { isCompetitorUrl, decodeHtmlEntities, cleanEntityDisplayName } from '@/lib/entityUtils';

interface OfficialDoc {
  title: string;
  url: string;
  category?: string;
}

interface AiBasesResolverProps {
  slug?: string;
  jobTitle: string;
  entityName: string;
  region?: string;
  startDate?: string;
  endDate?: string;
  initialDocuments?: OfficialDoc[];
  canonicalPortalUrl?: string;
  canonicalPortalName?: string;
}

function isGobSearchUrl(url?: string): boolean {
  return Boolean(url && url.toLowerCase().includes('gob.pe/busquedas'));
}

function getCleanHostname(url: string): string {
  if (url.startsWith('/api/')) return 'servir.gob.pe (Archivo oficial)';
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./i, '');
  } catch {
    return 'Portal Oficial';
  }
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
  return 2026;
}

function isLegitimateOfficialDoc(d: OfficialDoc, entityName?: string, targetYear?: number): boolean {
  if (!d || !d.url) return false;
  if (d.url.startsWith('/plantillas-anexos')) return false;
  if (d.url.startsWith('/api/bases-doc/')) {
    return d.url.includes('format=docx');
  }
  if (!d.url.startsWith('http') || isCompetitorUrl(d.url)) return false;

  const lowUrl = d.url.toLowerCase();
  const lowTitle = (d.title || '').toLowerCase();

  if (lowUrl.includes('aplicativo.pj.gob.pe/repositoriopsep')) return true;
  if (lowUrl.includes('archivos.mpfn.gob.pe/convoca/anexo-archivo/')) return true;
  if (lowUrl.includes('portal.mpfn.gob.pe/convoca/')) return true;

  const badUrlTokens = [
    'repositorio.', 'tesis.', 'cybertesis', 'bitstream', 'bitstreams',
    '/handle/', 'dspace', 'scielo', 'dialnet', 'redalyc', 'alicia.concytec',
    'pei-', 'poi-', 'rof-', 'mof-', 'tupa-', 'silabo', 'pedagogico', 'conflictividad'
  ];
  if (badUrlTokens.some(t => lowUrl.includes(t))) return false;

  const badTitleWords = [
    'tesis', 'grado académico', 'grado academico', 'para optar el grado',
    'maestro en', 'maestría en', 'maestria en', 'doctor en', 'doctorado',
    'licenciatura en', 'proyecto educativo', 'plan estratégico', 'plan estrategico',
    'plan operativo', 'manual de organización', 'tupa', 'silabo', 'balotario',
    'conflictividad', 'willaqniki', 'dialogo y prevencion', 'diálogo y prevención',
    'boletin', 'boletín', 'revista', 'informe mensual'
  ];
  if (badTitleWords.some(w => lowTitle.includes(w))) return false;

  const year = targetYear || 2026;
  const minValidYear = Math.min(2024, year - 2);
  const yearMatches = (lowTitle + ' ' + lowUrl).match(/\b(19\d{2}|20\d{2})\b/g);
  if (yearMatches) {
    let hasAncient = false;
    let hasValid = false;
    for (const ym of yearMatches) {
      const y = parseInt(ym, 10);
      if (y === 1057 || y === 276 || y === 728) continue;
      if (y >= 1990 && y <= year + 1) {
        if (y >= minValidYear) hasValid = true;
        else hasAncient = true;
      }
    }
    if (hasAncient && !hasValid) return false;
  }

  const isUniv = Boolean(
    entityName && (
      entityName.toUpperCase().includes('UNIVERSIDAD') ||
      /\b(UNI|UNMSM|UNAJMA|UNAAT|UNCP|UNAS|UNALM|UNT|UNSA|UNSAAC|UNSCH|UNP|UNAP|UNC|UNAC|UNSM)\b/.test(entityName.toUpperCase())
    )
  );
  if (!isUniv && lowUrl.includes('.edu.pe')) return false;

  return true;
}

function buildRealOfficialList(
  externalDocs: OfficialDoc[],
  cleanEntity: string,
  canonicalPortalUrl?: string,
  canonicalPortalName?: string
): OfficialDoc[] {
  const list: OfficialDoc[] = [];

  for (const d of externalDocs) {
    const cleanUrl = (d.url || '').trim();
    if (!cleanUrl) continue;
    if (!list.some(x => x.url.toLowerCase() === cleanUrl.toLowerCase())) {
      list.push({ ...d, url: cleanUrl });
    }
  }

  if (canonicalPortalUrl && !isCompetitorUrl(canonicalPortalUrl)) {
    const cleanPortal = canonicalPortalUrl.trim();
    const exists = list.some(d => d.url.toLowerCase() === cleanPortal.toLowerCase());
    if (!exists) {
      const isSearch = isGobSearchUrl(cleanPortal);
      list.push({
        title: isSearch
          ? `Publicaciones oficiales 2026 en Gob.pe — ${cleanEntity}`
          : `Portal Oficial de Convocatorias — ${decodeHtmlEntities(canonicalPortalName) || cleanEntity}`,
        url: cleanPortal,
        category: isSearch ? 'Búsqueda Oficial Gob.pe' : 'Portal Oficial de Convocatoria'
      });
    }
  }

  // Nunca mezclar búsqueda genérica gob.pe/busquedas si ya existen enlaces oficiales reales
  const hasRealOfficial = list.some(d => !isGobSearchUrl(d.url));
  return hasRealOfficial ? list.filter(d => !isGobSearchUrl(d.url)) : list;
}

export function AiBasesResolver({
  slug,
  jobTitle,
  entityName,
  region,
  startDate,
  endDate,
  initialDocuments = [],
  canonicalPortalUrl,
  canonicalPortalName
}: AiBasesResolverProps) {
  const cleanEntity = cleanEntityDisplayName(entityName) || decodeHtmlEntities(entityName) || entityName;
  const cleanJobTitle = decodeHtmlEntities(jobTitle) || jobTitle;
  const targetYear = extractTargetYear(startDate, endDate, cleanJobTitle);

  const safeInitialDocs = (initialDocuments || []).filter(d => isLegitimateOfficialDoc(d, cleanEntity, targetYear));
  const initialList = buildRealOfficialList(safeInitialDocs, cleanEntity, canonicalPortalUrl, canonicalPortalName);

  const [documents, setDocuments] = useState<OfficialDoc[]>(initialList);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const isMountedRef = useRef(false);
  const autoResolvedRef = useRef(false);
  const prevJobRef = useRef(cleanJobTitle);

  const handleResolveBases = async (isAuto = false) => {
    try {
      setLoading(true);
      if (!isAuto) setStatusMsg(null);

      const res = await fetch('/api/ai/resolve-bases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          title: cleanJobTitle,
          entity_name: cleanEntity,
          region,
          start_date: startDate,
          end_date: endDate,
          forceRefresh: !isAuto
        })
      });

      if (!res.ok) throw new Error('Error en la consulta');

      const data = await res.json();
      if (!isMountedRef.current) return;

      const verifiedDocs = (data.official_documents || []).filter((d: OfficialDoc) =>
        isLegitimateOfficialDoc(d, cleanEntity, targetYear)
      );
      const nextPortalUrl = data.portalUrl && !isCompetitorUrl(data.portalUrl) ? data.portalUrl : canonicalPortalUrl;
      const nextPortalName = decodeHtmlEntities(data.portalName) || canonicalPortalName || cleanEntity;

      const merged = buildRealOfficialList(verifiedDocs, cleanEntity, nextPortalUrl, nextPortalName);
      if (merged.length > 0) {
        setDocuments(merged);
      }
      if (!isAuto) {
        setStatusMsg(data.message || `Enlaces oficiales verificados para ${cleanEntity}.`);
      }
    } catch {
      if (isMountedRef.current && !isAuto) {
        setStatusMsg('Se muestran los enlaces oficiales directos disponibles de la entidad.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    const hasInitialDirectFiles = safeInitialDocs.some(d => {
      const low = d.url.toLowerCase();
      return (
        !isGobSearchUrl(low) && (
          low.includes('.pdf') ||
          low.includes('.docx') ||
          low.includes('.xlsx') ||
          low.includes('/anexo-archivo/') ||
          low.includes('format=docx') ||
          low.includes('drive.google.com') ||
          low.includes('descargar_bases')
        )
      );
    });
    const onlyHasSearchFallback = initialList.every(d => isGobSearchUrl(d.url));
    if ((!hasInitialDirectFiles || onlyHasSearchFallback) && !autoResolvedRef.current) {
      autoResolvedRef.current = true;
      handleResolveBases(true);
    }
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (prevJobRef.current !== cleanJobTitle) {
      prevJobRef.current = cleanJobTitle;
      autoResolvedRef.current = false;
      const nextSafeDocs = (initialDocuments || []).filter(d => isLegitimateOfficialDoc(d, cleanEntity, targetYear));
      setDocuments(buildRealOfficialList(nextSafeDocs, cleanEntity, canonicalPortalUrl, canonicalPortalName));
      setStatusMsg(null);
    }
  }, [slug, cleanJobTitle, cleanEntity, canonicalPortalUrl, canonicalPortalName, targetYear, initialDocuments]);

  const validDocuments = documents.filter(d => isLegitimateOfficialDoc(d, cleanEntity, targetYear));
  const realFilesCount = validDocuments.filter(d => !isGobSearchUrl(d.url)).length;

  return (
    <section
      id="documentos-oficiales"
      className="p-5 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-5 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="text-emerald-700 dark:text-emerald-400 shrink-0" size={20} />
            <span>Bases Oficiales y Documentos del Concurso</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Enlaces oficiales directos emitidos por <strong className="text-slate-900 dark:text-white">{cleanEntity}</strong> (PDF, anexos, guías y portal institucional).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-mono text-xs font-semibold tabular-nums">
            {validDocuments.length} {validDocuments.length === 1 ? 'enlace oficial' : 'enlaces oficiales'}
          </span>
          <button
            type="button"
            onClick={() => handleResolveBases(false)}
            disabled={loading}
            title="Volver a verificar enlaces oficiales en vivo"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Verificar enlaces oficiales"
          >
            {loading ? <Loader2 size={14} className="animate-spin text-emerald-600" /> : <RefreshCw size={14} />}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
          <ShieldCheck size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {loading && realFilesCount === 0 && (
        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs flex items-center gap-2">
          <Loader2 size={14} className="animate-spin text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Verificando archivos PDF, anexos y portal institucional en vivo...</span>
        </div>
      )}

      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/40 dark:bg-slate-950/40">
        {validDocuments.map((doc, dIdx) => {
          const lowDocUrl = doc.url.toLowerCase();
          const isSearch = isGobSearchUrl(lowDocUrl);
          const isServirWord = lowDocUrl.includes('format=docx');
          const isPdf =
            lowDocUrl.includes('.pdf') ||
            lowDocUrl.includes('/anexo-archivo/') ||
            lowDocUrl.includes('descargar_bases') ||
            lowDocUrl.includes('descargar_tdr') ||
            lowDocUrl.includes('drive.google.com') ||
            lowDocUrl.includes('docs.google.com');
          const isExcel = /\.(xlsx?)(\?|$)/i.test(lowDocUrl);
          const isWord = isServirWord || /\.(docx?)(\?|$)/i.test(lowDocUrl);
          const isFile = isPdf || isWord || isExcel;
          const hostLabel = getCleanHostname(doc.url);

          const badgeText = isPdf
            ? 'PDF'
            : isWord
              ? 'WORD'
              : isExcel
                ? 'EXCEL'
                : isSearch
                  ? 'GOB.PE 2026'
                  : 'PORTAL';

          const badgeClasses = isPdf
            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
            : isWord || isExcel
              ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';

          const ctaLabel = isPdf
            ? 'Abrir PDF Oficial'
            : isServirWord
              ? 'Descargar Word SERVIR'
              : isWord || isExcel
                ? 'Descargar Formato'
                : isSearch
                  ? 'Buscar en Gob.pe 2026'
                  : 'Abrir Portal Oficial';

          const ctaClasses = isPdf
            ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
            : isFile
              ? 'bg-sky-700 hover:bg-sky-800 text-white'
              : 'bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white';

          const RowIcon = isExcel ? FileSpreadsheet : isWord ? BookOpen : isFile ? Download : Globe;

          return (
            <div
              key={`${doc.url}-${dIdx}`}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 bg-white dark:bg-slate-900/80 hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`mt-0.5 px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold tracking-wide shrink-0 ${badgeClasses}`}
                >
                  {badgeText}
                </span>
                <div className="min-w-0">
                  <p className="text-slate-900 dark:text-white text-sm font-semibold leading-snug">
                    {decodeHtmlEntities(doc.title)}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {doc.category && <span>{doc.category}</span>}
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 truncate max-w-[260px]">
                      {hostLabel}
                    </span>
                  </div>
                </div>
              </div>

              <a
                href={doc.url}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer ${ctaClasses}`}
              >
                <RowIcon size={14} />
                <span>{ctaLabel}</span>
                <ExternalLink size={12} />
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
