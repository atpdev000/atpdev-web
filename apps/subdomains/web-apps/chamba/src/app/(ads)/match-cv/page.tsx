'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  MapPin,
  ExternalLink,
  Briefcase,
  GraduationCap,
  Clock,
  ShieldCheck,
  Search,
  ArrowRight,
  SlidersHorizontal,
  RefreshCw,
  FilePlus2,
  X,
} from 'lucide-react';
import { EntityLogo } from '@/components/EntityLogo';
import { AdBannerSlot } from '@/components/AdBannerSlot';

interface MatchedItem {
  job: {
    id: string;
    title: string;
    slug: string;
    entity_name: string;
    entity_logo?: string;
    entity_verified?: boolean;
    sector_type: string;
    region: string;
    salary_text: string;
    vacancies_count: number;
    end_date: string;
    apply_url: string;
    bases_pdf_url?: string;
    education_level: string;
  };
  score: number;
  matchReasons: string[];
  educationFit: string;
  careerMatch: boolean;
  regionMatch: boolean;
}

interface CandidateProfile {
  educationLevel: string;
  detectedCareer: string;
  experienceYears: number;
  detectedRegion: string;
  topKeywords: string[];
}

const PERU_REGIONS = [
  'Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca', 'Callao',
  'Cusco', 'Huancavelica', 'Huánuco', 'Ica', 'Junín', 'La Libertad', 'Lambayeque',
  'Lima', 'Loreto', 'Madre de Dios', 'Moquegua', 'Pasco', 'Piura', 'Puno',
  'San Martín', 'Tacna', 'Tumbes', 'Ucayali', 'Nacional / Remoto',
];

const SAMPLE_PROFILES = [
  {
    label: 'Contabilidad (Bachiller · 3 años)',
    text: `Bachiller en Contabilidad con 3 años de experiencia en el sector público y privado. Manejo del sistema SIAF, conciliaciones bancarias, liquidación de impuestos y declaraciones juradas ante SUNAT. Radico en Lima.`,
  },
  {
    label: 'Ing. de Sistemas / TI',
    text: `Titulado en Ingeniería de Sistemas e Informática. 4 años de experiencia en desarrollo web, administración de bases de datos SQL y soporte técnico en entidades gubernamentales. Conocimientos en ciberseguridad y gestión de redes. Resido en Lima.`,
  },
  {
    label: 'Derecho / Abogado',
    text: `Abogado colegiado con 2 años de experiencia en derecho administrativo, contrataciones con el Estado (OSCE) y elaboración de informes jurídicos. Experiencia en municipalidades y ministerios. Resido en Arequipa.`,
  },
  {
    label: 'Conductor Profesional (A-III)',
    text: `Conductor con licencia de conducir categoría A-IIIb con 5 años de experiencia en transporte de personal y comisiones de servicio para instituciones del Estado. Récord de conductor impecable sin infracciones graves. Radico en Lima.`,
  },
];

const SCAN_STAGES = [
  {
    title: 'Leyendo documento y contenido del CV',
    detail: 'Procesando texto limpio y secciones clave',
  },
  {
    title: 'Identificando formación, especialidad y experiencia',
    detail: 'Detectando grado académico, carrera y años laborados',
  },
  {
    title: 'Comparando contra las convocatorias vigentes',
    detail: 'Cotejando plazas CAS 1057, D.L. 728, 276 y sector privado',
  },
  {
    title: 'Ordenando las mejores opciones para tu perfil',
    detail: 'Priorizando compatibilidad curricular y región',
  },
];

function matchPeruRegion(rawCity?: string): string {
  if (!rawCity) return '';
  const norm = rawCity.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const reg of PERU_REGIONS) {
    const cleanReg = reg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (norm.includes(cleanReg)) return reg;
  }
  return '';
}

export default function MatchCvPage() {
  const [cvText, setCvText] = useState('');
  const [preferredRegion, setPreferredRegion] = useState('');
  const [preferredSector, setPreferredSector] = useState('');
  const [loading, setLoading] = useState(false);
  const [extractingFile, setExtractingFile] = useState(false);
  const [scanStage, setScanStage] = useState(0);
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [sourceBanner, setSourceBanner] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [recommendations, setRecommendations] = useState<MatchedItem[]>([]);
  const [totalEvaluated, setTotalEvaluated] = useState<number>(0);
  const [scoreFilter, setScoreFilter] = useState<'all' | 'high' | 'medium'>('all');

  const resultsRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasAutoImportedRef = useRef(false);

  const MAX_FILE_SIZE_MB = 10;
  const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
  const isScanning = extractingFile || loading;

  const handleCancelScan = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setExtractingFile(false);
    setLoading(false);
    setScanStage(0);
    setErrorMsg('Análisis cancelado. Puedes subir un CV más ligero (máx. 10 MB) o pegar tu perfil abajo.');
  };

  const runAnalysis = useCallback(
    async (
      textToAnalyze: string,
      opts?: { region?: string; sector?: string; label?: string; startFromStage?: number }
    ) => {
      const clean = textToAnalyze.trim();
      if (!clean || clean.length < 15) {
        setErrorMsg('Ingresa o sube un CV con tu formación y experiencia (mínimo 15 caracteres).');
        return;
      }

      const regionToUse = opts?.region !== undefined ? opts.region : preferredRegion;
      const sectorToUse = opts?.sector !== undefined ? opts.sector : preferredSector;

      setErrorMsg(null);
      setLoading(true);
      if (opts?.label) setActiveFileName(opts.label);

      const initialStage = opts?.startFromStage ?? 1;
      setScanStage(initialStage);

      const stageTimers: number[] = [];
      stageTimers.push(window.setTimeout(() => setScanStage(2), 420));
      stageTimers.push(window.setTimeout(() => setScanStage(3), 860));

      const startedAt = Date.now();

      try {
        const res = await fetch('/api/ai/match-cv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cvText: clean,
            preferredRegion: regionToUse || undefined,
            preferredSector: sectorToUse || undefined,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Ocurrió un error al analizar el CV.');
        }

        // Mantener un ritmo fluido y legible de la animación (~1.25s mínimo)
        const elapsed = Date.now() - startedAt;
        const minDuration = 1250;
        if (elapsed < minDuration) {
          await new Promise((r) => setTimeout(r, minDuration - elapsed));
        }

        setScanStage(3);
        setProfile(data.candidateProfile);
        setRecommendations(data.recommendations || []);
        setTotalEvaluated(data.totalEvaluated || 0);
        setScoreFilter('all');

        window.setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } catch (err: unknown) {
        console.error('Error matching CV:', err);
        const message =
          err instanceof Error ? err.message : 'No se pudo conectar con el buscador de compatibilidad.';
        setErrorMsg(message);
      } finally {
        stageTimers.forEach((t) => window.clearTimeout(t));
        setLoading(false);
      }
    },
    [preferredRegion, preferredSector]
  );

  // Detectar llegada directa desde /crear-cv-cas (?from=cv-builder)
  useEffect(() => {
    if (hasAutoImportedRef.current) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const rawPayload = sessionStorage.getItem('chamba_cv_builder_payload');
      if (params.get('from') === 'cv-builder' && rawPayload) {
        hasAutoImportedRef.current = true;
        const parsed = JSON.parse(rawPayload) as {
          cvText?: string;
          fullName?: string;
          region?: string;
        };
        sessionStorage.removeItem('chamba_cv_builder_payload');

        if (parsed.cvText && parsed.cvText.trim().length >= 15) {
          const detectedReg = matchPeruRegion(parsed.region);
          setCvText(parsed.cvText);
          if (detectedReg) setPreferredRegion(detectedReg);
          const ownerLabel = parsed.fullName?.trim()
            ? `CV creado para ${parsed.fullName.trim()}`
            : 'CV creado en el Generador';
          setSourceBanner(ownerLabel);
          setActiveFileName(ownerLabel);
          runAnalysis(parsed.cvText, {
            region: detectedReg,
            label: ownerLabel,
            startFromStage: 1,
          });
        }
      }
    } catch {
      // Ignore malformed storage payload
    }
  }, [runAnalysis]);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setSourceBanner(null);
    setScanNotice(null);

    const lowerName = file.name.toLowerCase();
    if (
      !lowerName.endsWith('.pdf') &&
      !lowerName.endsWith('.docx') &&
      !lowerName.endsWith('.txt')
    ) {
      if (lowerName.endsWith('.doc')) {
        setErrorMsg(
          'El formato .doc antiguo no es compatible. Guárdalo como PDF o Word (.docx) de hasta 10 MB, o pega el texto abajo.'
        );
      } else {
        setErrorMsg(
          `Formato no compatible (${file.name}). Solo se admiten archivos PDF, Word (.docx) o Texto (.txt) de hasta ${MAX_FILE_SIZE_MB} MB.`
        );
      }
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setErrorMsg(
        `Tu archivo pesa ${sizeMb} MB y supera el límite de ${MAX_FILE_SIZE_MB} MB. Si es un CV documentado con certificados escaneados, sube solo las primeras páginas de tu Hoja de Vida / Ficha Resumen, o pega el texto abajo.`
      );
      setShowTextEditor(true);
      return;
    }

    setActiveFileName(file.name);
    setExtractingFile(true);
    setScanStage(0);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      let extractedText = '';

      if (lowerName.endsWith('.txt')) {
        extractedText = (await file.text()).trim();
      } else {
        const formPayload = new FormData();
        formPayload.append('file', file);

        const res = await fetch('/api/ai/extract-cv-text', {
          method: 'POST',
          body: formPayload,
          signal: controller.signal,
        });

        let data: {
          success?: boolean;
          text?: string;
          error?: string;
          totalPages?: number;
          pagesScanned?: number;
          truncated?: boolean;
        } = {};
        try {
          data = await res.json();
        } catch {
          if (res.status === 413) {
            throw new Error(
              `El archivo supera el tamaño permitido (${MAX_FILE_SIZE_MB} MB). Sube solo tu CV resumen sin certificados escaneados.`
            );
          }
          throw new Error('El servidor tardó demasiado en leer el documento.');
        }

        if (!res.ok || !data.success) {
          throw new Error(data.error || 'No se pudo leer el contenido del archivo.');
        }

        extractedText = (data.text || '').trim();
        if (data.truncated && data.totalPages && data.pagesScanned) {
          setScanNotice(
            `Detectamos un documento extenso (${data.totalPages} páginas). Para mayor rapidez analizamos las primeras ${data.pagesScanned} páginas donde figura tu perfil y experiencia.`
          );
        }
      }

      if (extractedText.length < 15) {
        throw new Error(
          'El archivo parece ser una imagen escaneada sin texto seleccionable. Pega tu resumen abajo para evaluarlo.'
        );
      }

      setCvText(extractedText);
      setExtractingFile(false);

      // Disparar automáticamente la búsqueda contra convocatorias vigentes
      await runAnalysis(extractedText, {
        label: file.name,
        startFromStage: 1,
      });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMsg(
          'La lectura del documento tomó demasiado tiempo (posiblemente muchas hojas o imágenes pesadas). Sube solo tu CV resumen (1 a 8 páginas, máx. 10 MB) o pega el texto abajo.'
        );
      } else {
        console.error('Error al procesar archivo:', err);
        const msg = err instanceof Error ? err.message : 'Error al procesar el archivo.';
        setErrorMsg(`${msg} También puedes pegar tu trayectoria manualmente.`);
      }
      setShowTextEditor(true);
      setExtractingFile(false);
    } finally {
      window.clearTimeout(timeoutId);
      abortControllerRef.current = null;
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isScanning) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleSampleClick = (sample: { label: string; text: string }) => {
    setSourceBanner(null);
    setCvText(sample.text);
    setActiveFileName(`Ejemplo: ${sample.label}`);
    runAnalysis(sample.text, {
      label: `Ejemplo: ${sample.label}`,
      startFromStage: 1,
    });
  };

  const handleReset = () => {
    setProfile(null);
    setRecommendations([]);
    setTotalEvaluated(0);
    setActiveFileName(null);
    setSourceBanner(null);
    setErrorMsg(null);
  };

  const filteredRecommendations = recommendations.filter((item) => {
    if (scoreFilter === 'high') return item.score >= 70;
    if (scoreFilter === 'medium') return item.score >= 50 && item.score < 70;
    return true;
  });

  const progressPercent = extractingFile
    ? 22
    : scanStage === 1
    ? 48
    : scanStage === 2
    ? 78
    : 96;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 pb-24 sm:pb-14">
      {/* Clean Editorial Header (div avoids globals.css light-mode site-header box override) */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <h1 className="text-2xl sm:text-4xl font-bold font-display text-slate-900 dark:text-white tracking-tight leading-tight">
          Busca convocatorias compatibles con tu CV
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Sube tu currículum en PDF o Word y lo comparamos al instante con todas las plazas vigentes del Estado y sector privado.
        </p>
        <div className="pt-1">
          <Link
            href="/crear-cv-cas"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            <FilePlus2 size={15} />
            <span>¿Aún no tienes CV formato SERVIR? Créalo gratis aquí</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Incoming CV Builder Banner */}
      {sourceBanner && (
        <div className="max-w-3xl mx-auto px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium truncate">
              {sourceBanner} — comparando con las convocatorias vigentes.
            </span>
          </div>
          <Link
            href="/crear-cv-cas"
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
          >
            Volver al editor
          </Link>
        </div>
      )}

      {/* Main Upload / Animated Scanner Card */}
      <section className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {isScanning ? (
          /* Animated CV Scanner & Live Progress Panel */
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
              {/* Miniature Stylized CV Sheet with Sweeping Scan Beam */}
              <div className="relative w-32 h-40 shrink-0 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden p-3.5 flex flex-col justify-between select-none">
                {/* Document Header Lines */}
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900/50 border border-emerald-300 dark:border-emerald-700 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2 rounded-full bg-slate-300 dark:bg-slate-700 w-full animate-cv-line" />
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 w-3/4 animate-cv-line" />
                  </div>
                </div>

                {/* Body Skeleton Lines */}
                <div className="space-y-2 pt-2">
                  <div className="h-1.5 rounded-full bg-emerald-500/40 w-1/2" />
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 w-full animate-cv-line" />
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 w-11/12 animate-cv-line" />
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 w-4/5 animate-cv-line" />
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="h-1.5 rounded-full bg-emerald-500/40 w-2/5" />
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 w-full animate-cv-line" />
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 w-5/6 animate-cv-line" />
                </div>

                {/* Animated Emerald Scan Beam */}
                <div className="animate-cv-scan absolute inset-x-0 top-0 pointer-events-none">
                  <div className="h-7 bg-gradient-to-b from-transparent via-emerald-500/20 to-emerald-500/35" />
                  <div className="h-0.5 bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.9)]" />
                </div>
              </div>

              {/* Live 4-Stage Progress Tracker */}
              <div className="flex-1 w-full space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                      {activeFileName || 'Analizando tu perfil profesional'}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                        {progressPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelScan}
                        className="text-[11px] font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-500 ease-out"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <ol className="space-y-2.5">
                  {SCAN_STAGES.map((stage, idx) => {
                    const isDone = idx < scanStage;
                    const isCurrent = idx === scanStage;
                    return (
                      <li
                        key={stage.title}
                        className={`flex items-start gap-2.5 text-xs transition-opacity duration-300 ${
                          isDone || isCurrent ? 'opacity-100' : 'opacity-40'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
                          ) : isCurrent ? (
                            <span className="block w-3.5 h-3.5 rounded-full border-2 border-emerald-600 dark:border-emerald-400 border-t-transparent animate-spin" />
                          ) : (
                            <span className="block w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`font-semibold leading-snug ${
                              isCurrent
                                ? 'text-slate-900 dark:text-white'
                                : isDone
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {stage.title}
                          </p>
                          {isCurrent && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {stage.detail}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>
        ) : (
          /* Clean Dropzone + Filters + Optional Text Paste */
          <div className="p-5 sm:p-7 space-y-5">
            {/* Drag & Drop Upload Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative rounded-2xl border-2 border-dashed p-7 sm:p-9 text-center transition-all cursor-pointer group ${
                isDragging
                  ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 scale-[1.01]'
                  : 'border-slate-300 dark:border-slate-700 hover:border-emerald-600 dark:hover:border-emerald-500 bg-slate-50/60 dark:bg-slate-950/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <div className="flex flex-col items-center justify-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Upload size={22} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Sube tu CV en PDF o Word para buscar al instante
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Haz clic o arrastra tu archivo aquí — la búsqueda comienza automáticamente.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                  <span>Formatos: <strong>PDF, Word (.docx), TXT</strong></span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span>Máximo <strong>{MAX_FILE_SIZE_MB} MB</strong> (recomendado: CV resumen de 1 a 10 páginas)</span>
                </div>
                {activeFileName && profile && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-medium">
                    <FileText size={13} />
                    <span>Último archivo: {activeFileName}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Optional Preferences Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="match-region"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Región de preferencia (opcional)
                </label>
                <select
                  id="match-region"
                  value={preferredRegion}
                  onChange={(e) => setPreferredRegion(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                >
                  <option value="">Detectar automáticamente de mi CV</option>
                  {PERU_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="match-sector"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Régimen laboral (opcional)
                </label>
                <select
                  id="match-sector"
                  value={preferredSector}
                  onChange={(e) => setPreferredSector(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                >
                  <option value="">Cualquier régimen (Estado y Privado)</option>
                  <option value="CAS 1057">CAS 1057 (Sector Público)</option>
                  <option value="D.L. 728">D.L. 728 (Planilla Pública)</option>
                  <option value="D.L. 276">D.L. 276 (Carrera Pública)</option>
                  <option value="Prácticas">Prácticas Pre / Profesionales</option>
                  <option value="Privado">Sector Privado</option>
                </select>
              </div>
            </div>

            {/* Toggle / Collapsible Manual Text Area */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowTextEditor((prev) => !prev)}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText size={14} />
                  <span>
                    {showTextEditor || cvText
                      ? 'Ocultar texto del CV'
                      : '¿Prefieres pegar el texto de tu CV manualmente?'}
                  </span>
                </button>
                {cvText && (
                  <button
                    type="button"
                    onClick={() => {
                      setCvText('');
                      setActiveFileName(null);
                    }}
                    className="text-xs text-slate-500 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X size={13} />
                    <span>Limpiar texto</span>
                  </button>
                )}
              </div>

              {(showTextEditor || cvText) && (
                <div className="space-y-3">
                  <textarea
                    rows={5}
                    value={cvText}
                    onChange={(e) => setCvText(e.target.value)}
                    placeholder="Ejemplo: Bachiller en Contabilidad con 3 años de experiencia en SIAF, gestión pública y presupuesto en Lima..."
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 transition-colors resize-y"
                  />

                  <button
                    type="button"
                    onClick={() => runAnalysis(cvText, { startFromStage: 1 })}
                    disabled={!cvText.trim()}
                    className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-colors shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Search size={17} />
                    <span>Buscar convocatorias compatibles</span>
                  </button>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
                <AlertCircle size={17} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Quick Sample Profiles + Privacy Note */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Probar con un ejemplo:
                </span>
                {SAMPLE_PROFILES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleSampleClick(sample)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-emerald-300 text-xs font-medium transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Tu archivo se procesa en memoria y no se guarda en nuestros servidores (Ley N° 29733 ·{' '}
                  <Link href="/politica-de-privacidad" className="underline hover:text-emerald-700 dark:hover:text-emerald-400">
                    Privacidad
                  </Link>
                  ).
                </span>
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Results Section */}
      {profile && !isScanning && (
        <div ref={resultsRef} className="space-y-6 pt-2 scroll-mt-24">
          {scanNotice && (
            <div className="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <FileText size={15} className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{scanNotice}</span>
            </div>
          )}
          {/* Detected Profile Bar */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-white">
                  {recommendations.length > 0
                    ? `${recommendations.length} convocatorias vigentes compatibles con tu perfil`
                    : 'Perfil analizado'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {totalEvaluated > 0
                    ? `Revisamos ${totalEvaluated.toLocaleString('es-PE')} convocatorias activas en todo el Perú.`
                    : 'Resultados ordenados de mayor a menor afinidad con tu CV.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Evaluar otro CV</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Nivel académico
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">
                  {profile.educationLevel}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Área detectada
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
                  {profile.detectedCareer}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Experiencia estimada
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">
                  {profile.experienceYears} {profile.experienceYears === 1 ? 'año' : 'años'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Región prioritaria
                </span>
                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 block truncate">
                  {profile.detectedRegion}
                </span>
              </div>
            </div>
          </div>

          {/* Segmented Compatibility Filter */}
          {recommendations.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <SlidersHorizontal size={14} />
                <span>Filtrar por nivel de afinidad:</span>
              </div>
              <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setScoreFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    scoreFilter === 'all'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Todas ({recommendations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScoreFilter('high')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    scoreFilter === 'high'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Alta 70%+ ({recommendations.filter((r) => r.score >= 70).length})
                </button>
                <button
                  type="button"
                  onClick={() => setScoreFilter('medium')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    scoreFilter === 'medium'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Media ({recommendations.filter((r) => r.score >= 50 && r.score < 70).length})
                </button>
              </div>
            </div>
          )}

          {/* Ad Slot */}
          <AdBannerSlot type="in-feed" className="my-2" />

          {/* Results Grid */}
          {filteredRecommendations.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <p className="text-base font-bold text-slate-900 dark:text-white">
                No encontramos plazas en este rango de afinidad
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Prueba seleccionando &quot;Todas&quot;, quitando el filtro de región o explorando el catálogo completo de convocatorias vigentes.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                {scoreFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setScoreFilter('all')}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white text-xs font-semibold cursor-pointer"
                  >
                    Ver todas las coincidencias
                  </button>
                )}
                <Link
                  href="/empleos"
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Explorar todas las convocatorias</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRecommendations.map((item, idx) => {
                const { job, score, matchReasons } = item;
                const isHigh = score >= 70;
                const isMed = score >= 50 && score < 70;

                return (
                  <article
                    key={job.id}
                    style={{ animationDelay: `${Math.min(idx, 10) * 45}ms` }}
                    className="animate-cv-card-enter p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 transition-colors flex flex-col justify-between gap-4 shadow-xs"
                  >
                    <div className="space-y-3">
                      {/* Header: Entity + Match Score */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityLogo
                            entityName={job.entity_name}
                            logoUrl={job.entity_logo}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate block">
                              {job.entity_name}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {job.sector_type}
                            </span>
                          </div>
                        </div>

                        <div
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums shrink-0 ${
                            isHigh
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                              : isMed
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {score}% afinidad
                        </div>
                      </div>

                      {/* Job Title */}
                      <h3 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white leading-snug line-clamp-2">
                        <Link
                          href={`/empleos/${job.slug}`}
                          className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                        >
                          {job.title}
                        </Link>
                      </h3>

                      {/* Key Meta */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <span className="salary-pill px-2 py-0.5 rounded-md font-semibold text-[11px]">
                          {job.salary_text}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} className="text-slate-400" />
                          {job.region}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GraduationCap size={12} className="text-slate-400" />
                          {job.education_level}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} className="text-slate-400" />
                          Hasta {job.end_date}
                        </span>
                      </div>

                      {/* Match Reasons */}
                      {matchReasons.length > 0 && (
                        <ul className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                          {matchReasons.map((reason, rIdx) => (
                            <li key={rIdx} className="flex items-start gap-1.5">
                              <CheckCircle2
                                size={13}
                                className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                              />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Link
                        href={`/empleos/${job.slug}`}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs text-center transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <Briefcase size={13} />
                        <span>Ver plaza y bases</span>
                      </Link>
                      <a
                        href={job.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors inline-flex items-center justify-center gap-1"
                        title="Abrir portal oficial de la entidad"
                      >
                        <span>Oficial</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
