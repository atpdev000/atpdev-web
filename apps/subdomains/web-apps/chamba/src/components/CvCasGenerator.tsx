'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Printer,
  Copy,
  Check,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Eye,
  ZoomIn,
  ZoomOut,
  Maximize2,
  FileText,
  Info,
  ArrowRight,
  X,
  Search,
  MoreHorizontal,
  ChevronDown,
  Mic,
} from 'lucide-react';
import { CvData, CvTemplateId } from './cv/types';
import { SAMPLE_CV_DATA } from './cv/sampleData';
import { CvTemplateSelector } from './cv/CvTemplateSelector';
import { CvForm } from './cv/CvForm';
import { CvVoiceAssistantModal } from './cv/CvVoiceAssistantModal';
import { TemplateServirCas } from './cv/templates/TemplateServirCas';
import { TemplateModernExecutive } from './cv/templates/TemplateModernExecutive';
import { TemplateMinimalAts } from './cv/templates/TemplateMinimalAts';
import { TemplateTechCreative } from './cv/templates/TemplateTechCreative';
import { generatePlainResumeText } from './cv/textExport';
import { downloadCvAsWord } from './cv/wordExport';

const STORAGE_KEY_DATA = 'chamba_pro_cv_data_v2';
const STORAGE_KEY_TEMPLATE = 'chamba_pro_cv_template_v2';

const TEMPLATE_LABELS: Record<CvTemplateId, string> = {
  'servir-cas': 'Ficha Resumen SERVIR',
  'modern-executive': 'Moderno Ejecutivo',
  'minimal-ats': 'Harvard ATS',
  'tech-creative': 'Tech & Contemporáneo',
};

export function CvCasGenerator() {
  const router = useRouter();
  const [data, setData] = useState<CvData>(SAMPLE_CV_DATA);
  const [templateId, setTemplateId] = useState<CvTemplateId>('servir-cas');
  const [copied, setCopied] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(85);
  const [showPrintTips, setShowPrintTips] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');
  const [showClearModal, setShowClearModal] = useState(false);
  const [showExampleModal, setShowExampleModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const showToast = (message: string) => {
    setToast({ message });
    setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
        setShowMoreMenu(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleBeforePrint = () => setIsPrinting(true);
    const handleAfterPrint = () => setIsPrinting(false);

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  useEffect(() => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY_DATA);
      if (savedData) {
        setData(JSON.parse(savedData));
      }
      const savedTemplate = localStorage.getItem(STORAGE_KEY_TEMPLATE) as CvTemplateId;
      if (savedTemplate) {
        setTemplateId(savedTemplate);
      }
    } catch (err) {
      console.warn('Error reading CV data from localStorage:', err);
    }
  }, []);

  const handleDataChange = (updated: CvData) => {
    setData(updated);
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(updated));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  };

  const handleTemplateChange = (id: CvTemplateId) => {
    setTemplateId(id);
    try {
      localStorage.setItem(STORAGE_KEY_TEMPLATE, id);
    } catch (e) {
      console.warn('LocalStorage template save failed:', e);
    }
  };

  const handleCopyText = () => {
    const text = generatePlainResumeText(data);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setShowMoreMenu(false);
    showToast('Texto plano copiado al portapapeles');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadWord = () => {
    showToast('Generando documento Word (.doc)...');
    downloadCvAsWord(data, templateId);
  };

  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 60);
  };

  const handleFindMatchingJobs = () => {
    const hasBasicInfo = Boolean(
      data.personal.fullName?.trim() ||
        data.profileSummary?.trim() ||
        data.education.length > 0 ||
        data.experiences.length > 0
    );

    if (!hasBasicInfo) {
      showToast('Completa al menos tu perfil o experiencia antes de buscar plazas');
      return;
    }

    const cvText = generatePlainResumeText(data);
    try {
      sessionStorage.setItem(
        'chamba_cv_builder_payload',
        JSON.stringify({
          cvText,
          fullName: data.personal.fullName || '',
          region: data.personal.city || '',
        })
      );
    } catch {
      // ignore storage errors
    }

    router.push('/match-cv?from=cv-builder');
  };

  const handleLoadFilledExample = () => {
    setShowMoreMenu(false);
    const isMostlyEmpty =
      !data.personal.fullName || (data.experiences.length === 0 && data.education.length === 0);
    if (isMostlyEmpty) {
      handleDataChange(SAMPLE_CV_DATA);
      showToast('Modelo de ejemplo cargado');
    } else {
      setShowExampleModal(true);
    }
  };

  const handleClearAll = () => {
    const emptyData: CvData = {
      personal: {
        fullName: '',
        headline: '',
        dni: '',
        ruc: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        colegiatoria: '',
        linkedin: '',
        website: '',
        photoUrl: '',
      },
      profileSummary: '',
      education: [],
      courses: [],
      experiences: [],
      skills: [],
      languages: [],
      swornStatementAccepted: true,
    };
    handleDataChange(emptyData);
    setShowClearModal(false);
    showToast('Formulario vaciado para nuevo CV');
  };

  const handleExportJson = () => {
    setShowMoreMenu(false);
    const jsonStr = JSON.stringify({ templateId, data }, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CV_CHAMBA_PRO_${data.personal.dni || 'BORRADOR'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.data) {
          handleDataChange(parsed.data);
          if (parsed.templateId) handleTemplateChange(parsed.templateId);
          showToast('Respaldo JSON cargado correctamente');
        } else {
          showToast('El archivo JSON no contiene datos válidos de CV.');
        }
      } catch {
        showToast('Archivo JSON no válido.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setShowMoreMenu(false);
  };

  const renderTemplate = () => {
    switch (templateId) {
      case 'servir-cas':
        return <TemplateServirCas data={data} />;
      case 'modern-executive':
        return <TemplateModernExecutive data={data} />;
      case 'minimal-ats':
        return <TemplateMinimalAts data={data} />;
      case 'tech-creative':
        return <TemplateTechCreative data={data} />;
      default:
        return <TemplateServirCas data={data} />;
    }
  };

  return (
    <div className="space-y-5">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportJson}
        accept=".json"
        className="hidden"
      />

      {/* Clean Unified Studio Bar (Template Selector + Clear Actions) */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs print:hidden space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Left: Simple status + quick helpers */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
              <Check size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>Guardado automático</span>
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              type="button"
              onClick={handleLoadFilledExample}
              className="text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 font-medium transition-colors cursor-pointer"
            >
              Ver ejemplo
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button
              type="button"
              onClick={() => setShowClearModal(true)}
              className="text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 font-medium transition-colors cursor-pointer"
            >
              Empezar en blanco
            </button>

            {/* Clean dropdown for backup & secondary utilities */}
            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors cursor-pointer"
              >
                <MoreHorizontal size={14} />
                <span>Opciones</span>
                <ChevronDown size={12} />
              </button>

              {showMoreMenu && (
                <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 z-30 text-xs">
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    <span>Copiar texto plano</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Download size={14} />
                    <span>Guardar respaldo (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Upload size={14} />
                    <span>Importar respaldo (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPrintTips((prev) => !prev);
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer border-t border-slate-100 dark:border-slate-800 mt-1 pt-2"
                  >
                    <Info size={14} />
                    <span>Ayuda para guardar PDF</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Clear Labeled Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowVoiceModal(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Mic size={14} />
              <span>Llenar con voz o texto</span>
            </button>

            <button
              type="button"
              onClick={handleFindMatchingJobs}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Search size={14} />
              <span>Buscar empleos con este CV</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadWord}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <FileText size={14} />
              <span>Word (.doc)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Printer size={14} />
              <span>Descargar PDF</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Template Picker */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <CvTemplateSelector selectedId={templateId} onSelect={handleTemplateChange} />
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden flex items-center p-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold print:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('editor')}
          className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            mobileTab === 'editor'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <FileText size={14} />
          <span>1. Editar datos</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileTab('preview');
            if (typeof window !== 'undefined' && window.innerWidth < 640 && zoomLevel > 50) {
              setZoomLevel(45);
            }
          }}
          className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            mobileTab === 'preview'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Eye size={14} />
          <span>2. Vista previa A4</span>
        </button>
      </div>

      {/* Main Split Workspace: Left 5 cols Form + Right 7 cols Sticky A4 Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Editor */}
        <div className={`lg:col-span-5 print:hidden ${mobileTab === 'editor' ? 'block' : 'hidden lg:block'}`}>
          <CvForm
            data={data}
            onChange={handleDataChange}
            onSearchJobs={handleFindMatchingJobs}
          />
        </div>

        {/* Right Sticky Live A4 Document Canvas */}
        <div className={`lg:col-span-7 lg:sticky lg:top-20 self-start ${mobileTab === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <button
            type="button"
            onClick={() => setMobileTab('editor')}
            className="lg:hidden mb-3 w-full py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer print:hidden"
          >
            <FileText size={14} />
            <span>Volver al formulario</span>
          </button>

          {/* Unified Preview Container (Header + Desk Mat fused seamlessly) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden print:border-none print:shadow-none print:rounded-none print:overflow-visible">
            {/* Preview Control Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 print:hidden text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Eye size={14} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  Vista previa A4
                </span>
                <span className="text-slate-400 hidden sm:inline">·</span>
                <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                  {TEMPLATE_LABELS[templateId]}
                </span>
              </div>

              {/* Clean Zoom Controls */}
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setZoomLevel(Math.max(40, zoomLevel - 10))}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Alejar"
                  aria-label="Alejar vista previa"
                >
                  <ZoomOut size={13} />
                </button>

                {[75, 85, 100].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setZoomLevel(level)}
                    className={`px-2 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                      zoomLevel === level
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {level}%
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setZoomLevel(Math.min(115, zoomLevel + 10))}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Acercar"
                  aria-label="Acercar vista previa"
                >
                  <ZoomIn size={13} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  className="ml-1 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Pantalla completa"
                  aria-label="Abrir vista previa en pantalla completa"
                >
                  <Maximize2 size={13} />
                </button>
              </div>
            </div>

            {/* Clean Desk Mat & A4 Sheet Stage (protected from html.light overrides) */}
            <div className="cv-desk-mat w-full overflow-x-auto p-4 sm:p-6 flex flex-col items-center print:bg-transparent print:p-0 print:overflow-visible">
              <div
                id="cv-print-area"
                style={{
                  transform: isPrinting ? 'none' : `scale(${zoomLevel / 100})`,
                  transformOrigin: 'top center',
                  transition: isPrinting ? 'none' : 'transform 0.15s ease-out',
                }}
                className="w-full max-w-[820px] print:max-w-none print:w-full print:transform-none shadow-lg rounded-xs"
              >
                {renderTemplate()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State Helper */}
      {data.experiences.length === 0 && data.education.length === 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Mic size={18} />
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-sm">
                ¿Prefieres dictar tu CV en 30 segundos?
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                Habla por micrófono, escribe tu experiencia libremente o importa tu PDF anterior y llenamos los 6 pasos por ti.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowVoiceModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Mic size={14} />
              <span>Dictar o pegar CV</span>
            </button>
            <button
              type="button"
              onClick={handleLoadFilledExample}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Eye size={14} />
              <span>Ver ejemplo</span>
            </button>
          </div>
        </div>
      )}

      {/* Optional PDF Help Banner */}
      {showPrintTips && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs space-y-2 print:hidden">
          <div className="flex items-center justify-between font-bold text-amber-900 dark:text-amber-200">
            <span>Consejos para guardar el PDF sin errores en Windows / Mac</span>
            <button
              type="button"
              onClick={() => setShowPrintTips(false)}
              className="text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
          <ul className="list-disc list-inside space-y-1 text-amber-900/90 dark:text-amber-100/90 leading-relaxed">
            <li>
              En la ventana de impresión selecciona destino <strong>Guardar como PDF</strong> o <strong>Microsoft Print to PDF</strong>.
            </li>
            <li>
              Verifica que la orientación sea <strong>Vertical</strong> en tamaño <strong>A4</strong> y marca la opción <strong>Gráficos de fondo</strong>.
            </li>
            <li>
              Si necesitas editar manualmente tablas o márgenes, usa el botón <strong>Word (.doc)</strong> para descargarlo al instante.
            </li>
          </ul>
        </div>
      )}

      {/* Clean Bottom Next-Step Card: Match Jobs + Download */}
      <div className="p-5 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white">
            ¿Tu CV está listo? Postula hoy mismo
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl">
            Descarga tu hoja de vida en PDF A4 o Word, o usa este mismo CV para encontrar al instante las convocatorias vigentes donde encaja tu perfil.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleFindMatchingJobs}
            className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <Search size={16} />
            <span>Buscar convocatorias para este CV</span>
            <ArrowRight size={15} />
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer size={16} />
            <span>Guardar PDF</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadWord}
            className="px-4 py-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText size={16} />
            <span>Word (.doc)</span>
          </button>
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs print:hidden">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  ¿Vaciar todo el formulario?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Se iniciará un CV completamente en blanco.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Si quieres conservar tus datos actuales antes de borrar, descarga primero una copia en formato JSON.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="mr-auto px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={13} />
                <span>Guardar JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Sí, vaciar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Load Example Confirmation Modal */}
      {showExampleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs print:hidden">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
              ¿Cargar modelo de ejemplo?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Esto reemplazará los campos actuales por un CV completo de muestra. Puedes guardar una copia JSON antes si deseas conservar tu borrador.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="mr-auto px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={13} />
                <span>Guardar JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setShowExampleModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDataChange(SAMPLE_CV_DATA);
                  setShowExampleModal(false);
                  showToast('Modelo de ejemplo cargado');
                }}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
              >
                Cargar ejemplo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Bottom Bar */}
      <div className="lg:hidden fixed bottom-3 left-3 right-3 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 p-2 rounded-2xl shadow-lg flex items-center justify-between gap-1.5 print:hidden">
        <button
          type="button"
          onClick={() => {
            const next = mobileTab === 'editor' ? 'preview' : 'editor';
            setMobileTab(next);
            if (next === 'preview' && typeof window !== 'undefined' && window.innerWidth < 640 && zoomLevel > 50) {
              setZoomLevel(45);
            }
          }}
          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          {mobileTab === 'editor' ? <Eye size={14} /> : <FileText size={14} />}
          <span>{mobileTab === 'editor' ? 'Ver A4' : 'Editar'}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowVoiceModal(true)}
            className="px-2.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            title="Llenar CV con voz o texto"
          >
            <Mic size={13} />
            <span>Voz</span>
          </button>
          <button
            type="button"
            onClick={handleFindMatchingJobs}
            className="px-2.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Search size={13} />
            <span>Empleos</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Printer size={13} />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col print:hidden">
          <div className="h-14 px-4 sm:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                Vista previa A4 · {TEMPLATE_LABELS[templateId]}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFindMatchingJobs}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 font-semibold text-xs items-center gap-1.5 cursor-pointer"
              >
                <Search size={13} />
                <span>Buscar empleos</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadWord}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <FileText size={13} />
                <span className="hidden sm:inline">Word</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer size={13} />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Cerrar pantalla completa"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center items-start cv-desk-mat">
            <div
              style={{
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'top center',
              }}
              className="w-full max-w-[820px] shadow-xl rounded-xs my-2"
            >
              {renderTemplate()}
            </div>
          </div>
        </div>
      )}

      {/* Voice & Free-Text Smart CV Filler Modal */}
      <CvVoiceAssistantModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        templateId={templateId}
        templateLabel={TEMPLATE_LABELS[templateId]}
        currentData={data}
        isUsingSampleData={
          data.personal.fullName === SAMPLE_CV_DATA.personal.fullName &&
          data.personal.dni === SAMPLE_CV_DATA.personal.dni
        }
        onApplyData={(updated, summaryMessage) => {
          handleDataChange(updated);
          showToast(summaryMessage);
        }}
      />

      {/* Clean Micro-Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
          <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-medium text-xs shadow-lg flex items-center gap-2 border border-slate-700">
            <Check size={14} className="text-emerald-400 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
