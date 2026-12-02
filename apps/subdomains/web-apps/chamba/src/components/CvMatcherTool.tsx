'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  Upload,
  Loader2,
  UserCheck,
  Sparkles,
  FileText,
} from 'lucide-react';

interface CvMatcherToolProps {
  requirements: string[];
  jobTitle?: string;
  entityName?: string;
  educationLevel?: string;
}

interface RequirementResult {
  requirement: string;
  matched: boolean;
  matchedTerms: string[];
  missingTerms: string[];
}

const STOPWORDS = new Set([
  'para', 'como', 'sobre', 'entre', 'desde', 'hasta', 'segun', 'conforme',
  'minimo', 'minima', 'sector', 'publico', 'privado', 'puesto', 'cargo',
  'bases', 'oficiales', 'perfil', 'requerido', 'requerida', 'acreditado',
  'acreditada', 'dentro', 'plazo', 'presentacion', 'hoja', 'vida', 'ficha',
  'documentada', 'declaraciones', 'juradas', 'otros', 'afines', 'nivel',
  'laboral', 'general', 'especifica', 'experiencia', 'formacion', 'academica',
  'cumplir', 'grado', 'titulo', 'estudios', 'cursos', 'conocimientos', 'donde',
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywords(text: string): string[] {
  const norm = normalizeText(text);
  const words = norm.split(' ').filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

export function CvMatcherTool({
  requirements,
  jobTitle,
  entityName,
  educationLevel,
}: CvMatcherToolProps) {
  const [cvText, setCvText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [analyzed, setAnalyzed] = useState(false);
  const [score, setScore] = useState<number>(0);
  const [breakdown, setBreakdown] = useState<RequirementResult[]>([]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setExtracting(true);
    try {
      if (file.name.toLowerCase().endsWith('.txt')) {
        const txt = await file.text();
        setCvText(txt.trim());
        setAnalyzed(false);
        return;
      }
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/ai/extract-cv-text', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.text) {
        throw new Error(data.error || 'No se pudo leer el archivo. Pega el texto de tu CV.');
      }
      setCvText(String(data.text).trim());
      setAnalyzed(false);
    } catch (err: any) {
      setUploadError(err?.message || 'Error al procesar el archivo.');
    } finally {
      setExtracting(false);
      e.target.value = '';
    }
  };

  const handleAnalyze = () => {
    if (!cvText.trim()) return;
    const normCv = normalizeText(cvText);
    const cvTokens = new Set(normCv.split(' '));
    const effectiveReqs =
      requirements && requirements.length > 0
        ? requirements
        : [
            educationLevel ? `Formación académica: ${educationLevel}` : 'Formación académica acorde al puesto',
            jobTitle ? `Experiencia en funciones de ${jobTitle}` : 'Experiencia laboral acreditada',
          ];

    const results: RequirementResult[] = effectiveReqs.map((req) => {
      const kws = extractKeywords(req);
      if (kws.length === 0) {
        const hasDegree =
          /titulad|bachiller|egresad|tecnic|secundaria|maestria|colegiad|licenciad|ingenier|abogad|contador/.test(
            normCv
          );
        const hasExp = /anos|ano|experiencia|sector|entidad|empresa|municipalidad|ministerio/.test(normCv);
        return {
          requirement: req,
          matched: hasDegree || hasExp || normCv.length > 140,
          matchedTerms: [],
          missingTerms: [],
        };
      }

      const matchedTerms: string[] = [];
      const missingTerms: string[] = [];

      for (const kw of kws) {
        const root = kw.length > 6 ? kw.slice(0, 6) : kw;
        const found = cvTokens.has(kw) || normCv.includes(root);
        if (found) matchedTerms.push(kw);
        else missingTerms.push(kw);
      }

      const ratio = matchedTerms.length / kws.length;
      return {
        requirement: req,
        matched: ratio >= 0.35 || matchedTerms.length >= 2,
        matchedTerms: matchedTerms.slice(0, 5),
        missingTerms: missingTerms.slice(0, 4),
      };
    });

    // Bonus ligero si coincide el puesto o nivel educativo
    const titleKeywords = jobTitle ? extractKeywords(jobTitle) : [];
    const titleHits = titleKeywords.filter((k) => normCv.includes(k.length > 6 ? k.slice(0, 6) : k)).length;
    const titleBonus = titleKeywords.length > 0 ? Math.round((titleHits / titleKeywords.length) * 18) : 8;

    const matchedCount = results.filter((r) => r.matched).length;
    const baseRatio = Math.round((matchedCount / (results.length || 1)) * 82);
    const calculatedScore = Math.min(98, Math.max(22, baseRatio + titleBonus));

    setBreakdown(results);
    setScore(calculatedScore);
    setAnalyzed(true);
  };

  const interviewHref = `/simulador-entrevista-ia${
    jobTitle || entityName
      ? `?puesto=${encodeURIComponent(jobTitle || '')}&entidad=${encodeURIComponent(entityName || '')}`
      : ''
  }`;

  return (
    <div
      id="evaluar-cv-plaza"
      className="scroll-mt-24 p-5 sm:p-6 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-slate-900 space-y-4 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <FileCheck2 size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Evaluador de CV para esta Plaza
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                <Sparkles size={10} />
                <span>Cotejo Real</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sube tu CV (PDF/Word) o pega tu perfil para comprobar requisito por requisito antes de postular.
            </p>
          </div>
        </div>

        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer shrink-0">
          {extracting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span>{extracting ? 'Leyendo CV...' : 'Subir CV (PDF/DOCX)'}</span>
          <input
            type="file"
            accept=".pdf,.docx,.doc,.txt"
            onChange={handleFileUpload}
            className="hidden"
            disabled={extracting}
          />
        </label>
      </div>

      {uploadError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <div className="space-y-3">
        <textarea
          rows={4}
          placeholder="Sube tu CV arriba o pega aquí tu formación académica, años de experiencia, cursos (SIAF, SIGA, Office, etc.) y colegiatura..."
          value={cvText}
          onChange={(e) => {
            setCvText(e.target.value);
            if (analyzed) setAnalyzed(false);
          }}
          className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
        />

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={!cvText.trim() || extracting}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-2"
          >
            <FileText size={15} />
            <span>Comparar mi CV con esta Plaza</span>
          </button>

          <Link
            href={interviewHref}
            className="py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5"
          >
            <UserCheck size={15} />
            <span>Practicar Entrevista IA</span>
          </Link>
        </div>
      </div>

      {analyzed && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700">
            <div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                Nivel de Compatibilidad Estimado
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {score >= 75
                  ? 'Alta afinidad con el perfil convocado — ¡Postula!'
                  : score >= 50
                  ? 'Afinidad media — refuerza palabras clave y sustento en tu CV.'
                  : 'Afinidad baja — revisa los requisitos mínimos obligatorios en las bases.'}
              </span>
            </div>
            <span
              className={`text-2xl font-black font-mono shrink-0 ${
                score >= 75
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : score >= 50
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {score}%
            </span>
          </div>

          {/* Requirement-by-requirement checklist */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Desglose por Requisito de la Convocatoria:
            </p>
            {breakdown.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                  item.matched
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
                }`}
              >
                <div className="flex items-start gap-2">
                  {item.matched ? (
                    <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <span className="text-slate-800 dark:text-slate-200 leading-relaxed">
                    {item.requirement}
                  </span>
                </div>
                {item.matchedTerms.length > 0 && (
                  <div className="pl-6 flex flex-wrap gap-1">
                    {item.matchedTerms.map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-mono text-[10px]"
                      >
                        ✓ {t}
                      </span>
                    ))}
                  </div>
                )}
                {!item.matched && item.missingTerms.length > 0 && (
                  <div className="pl-6 flex flex-wrap gap-1 items-center">
                    <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                      Menciona en tu CV:
                    </span>
                    {item.missingTerms.map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-mono text-[10px]"
                      >
                        + {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
