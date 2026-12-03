'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  FileText,
  Trash2,
} from 'lucide-react';
import type { CvData, CvTemplateId } from './types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  templateId: CvTemplateId;
  templateLabel: string;
  currentData: CvData;
  isUsingSampleData: boolean;
  onApplyData: (updated: CvData, summaryMessage: string) => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const SAMPLE_SPOKEN_TEXT =
  'Hola, me llamo Carla Mendoza Quispe, vivo en Arequipa, mi DNI es 47852190, celular 984 512 309 y correo carla.mendoza@gmail.com. Soy Bachiller en Contabilidad de la Universidad Nacional de San Agustín, egresé en 2020. Trabajé 3 años en el Gobierno Regional de Arequipa como Analista Contable viendo SIAF, conciliaciones bancarias, control previo y ejecución presupuestal. Antes trabajé 2 años en la Municipalidad Provincial de Arequipa como Asistente Administrativo realizando trámite documentario y apoyo en tesorería. Tengo un diplomado en Gestión Pública y SIAF de 120 horas y un curso de Contrataciones del Estado OSCE de 90 horas. Manejo Excel avanzado, SIAF, SIGA, SEACE y tengo inglés intermedio.';

const GUIDE_CHIPS = [
  '1. Nombre, ciudad, DNI y contacto',
  '2. Grado, carrera y universidad',
  '3. Dónde trabajaste y qué hacías',
  '4. Cursos, habilidades e idiomas',
];

function mergeCvData(existing: CvData, incoming: CvData, mode: 'replace' | 'merge'): CvData {
  if (mode === 'replace') {
    return {
      ...incoming,
      personal: {
        ...incoming.personal,
        photoUrl: existing.personal.photoUrl || incoming.personal.photoUrl || '',
      },
    };
  }

  return {
    personal: {
      fullName: existing.personal.fullName?.trim() || incoming.personal.fullName,
      headline: existing.personal.headline?.trim() || incoming.personal.headline,
      dni: existing.personal.dni?.trim() || incoming.personal.dni,
      ruc: existing.personal.ruc?.trim() || incoming.personal.ruc,
      phone: existing.personal.phone?.trim() || incoming.personal.phone,
      email: existing.personal.email?.trim() || incoming.personal.email,
      address: existing.personal.address?.trim() || incoming.personal.address,
      city: existing.personal.city?.trim() || incoming.personal.city,
      colegiatoria: existing.personal.colegiatoria?.trim() || incoming.personal.colegiatoria,
      linkedin: existing.personal.linkedin?.trim() || incoming.personal.linkedin,
      website: existing.personal.website?.trim() || incoming.personal.website,
      photoUrl: existing.personal.photoUrl || incoming.personal.photoUrl || '',
    },
    profileSummary: existing.profileSummary?.trim() || incoming.profileSummary,
    education: existing.education.length > 0 ? existing.education : incoming.education,
    courses: existing.courses.length > 0 ? existing.courses : incoming.courses,
    experiences: existing.experiences.length > 0 ? existing.experiences : incoming.experiences,
    skills:
      existing.skills.length > 0
        ? Array.from(new Set([...existing.skills, ...incoming.skills])).slice(0, 14)
        : incoming.skills,
    languages: existing.languages.length > 0 ? existing.languages : incoming.languages,
    swornStatementAccepted: true,
  };
}

export function CvVoiceAssistantModal({
  isOpen,
  onClose,
  templateId,
  templateLabel,
  currentData,
  isUsingSampleData,
  onApplyData,
}: Props) {
  const [narrative, setNarrative] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [applyMode, setApplyMode] = useState<'replace' | 'merge'>('replace');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const hasCustomData =
    !isUsingSampleData &&
    Boolean(
      currentData.personal.fullName?.trim() ||
        currentData.experiences.length > 0 ||
        currentData.education.length > 0
    );

  useEffect(() => {
    if (isOpen) {
      setApplyMode(hasCustomData ? 'merge' : 'replace');
      setErrorMsg(null);
    } else {
      stopListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => {
      shouldKeepListeningRef.current = false;
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopListening();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const stopListening = () => {
    shouldKeepListeningRef.current = false;
    setIsListening(false);
    setInterimText('');
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
  };

  const startListening = () => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechSupported(false);
      setErrorMsg('Tu navegador no permite dictado por voz. Escribe o pega tu perfil abajo.');
      return;
    }

    setErrorMsg(null);
    try {
      const recognition = new Ctor();
      recognition.lang = 'es-PE';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalChunk += `${piece.trim()} `;
          } else {
            interimChunk += piece;
          }
        }
        if (finalChunk.trim()) {
          setNarrative((prev) => {
            const sep = prev.trim() && !prev.trim().endsWith('.') ? '. ' : prev ? ' ' : '';
            return `${prev.trim()}${sep}${finalChunk.trim()}`;
          });
        }
        setInterimText(interimChunk);
      };

      recognition.onerror = (event: { error: string }) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMsg(
            'No diste permiso al micrófono. Actívalo en el ícono de candado del navegador o escribe tu perfil abajo.'
          );
          stopListening();
        } else if (event.error === 'no-speech') {
          // keep listening silently
        } else if (event.error !== 'aborted') {
          setErrorMsg('Se pausó el micrófono. Puedes volver a activarlo o completar escribiendo.');
          stopListening();
        }
      };

      recognition.onend = () => {
        if (shouldKeepListeningRef.current) {
          try {
            recognition.start();
          } catch {
            setIsListening(false);
            shouldKeepListeningRef.current = false;
          }
        } else {
          setIsListening(false);
          setInterimText('');
        }
      };

      recognitionRef.current = recognition;
      shouldKeepListeningRef.current = true;
      setIsListening(true);
      recognition.start();
    } catch {
      setErrorMsg('No se pudo iniciar el micrófono. Verifica permisos o escribe tu perfil abajo.');
      stopListening();
    }
  };

  const handleImportOldCvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('El archivo supera 10 MB. Sube solo tu CV resumen (1 a 10 páginas).');
      return;
    }

    stopListening();
    setErrorMsg(null);
    setIsReadingFile(true);

    try {
      let text = '';
      if (file.name.toLowerCase().endsWith('.txt')) {
        text = await file.text();
      } else {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/ai/extract-cv-text', { method: 'POST', body: fd });
        const data = (await res.json()) as { success?: boolean; text?: string; error?: string };
        if (!res.ok || !data.success || !data.text) {
          throw new Error(data.error || 'No se pudo leer el archivo.');
        }
        text = data.text;
      }
      setNarrative(text.trim());
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al importar el documento.'
      );
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleGenerate = async () => {
    stopListening();
    const combined = `${narrative} ${interimText}`.trim();
    if (combined.length < 20) {
      setErrorMsg(
        'Dicta o escribe al menos tu nombre o carrera y experiencia (mínimo 20 caracteres).'
      );
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/ai/parse-cv-narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          narrative: combined,
          templateId,
        }),
      });

      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        cvData?: CvData;
        summary?: {
          educationCount: number;
          experienceCount: number;
          courseCount: number;
          skillsCount: number;
        };
      };

      if (!res.ok || !data.success || !data.cvData) {
        throw new Error(data.error || 'No se pudo estructurar tu CV.');
      }

      const merged = mergeCvData(currentData, data.cvData, applyMode);
      const parts: string[] = [];
      if (data.summary?.educationCount) parts.push(`${data.summary.educationCount} formación`);
      if (data.summary?.experienceCount) parts.push(`${data.summary.experienceCount} exp.`);
      if (data.summary?.courseCount) parts.push(`${data.summary.courseCount} cursos`);
      if (data.summary?.skillsCount) parts.push(`${data.summary.skillsCount} habilidades`);

      const summaryMsg =
        parts.length > 0
          ? `CV rellenado (${parts.join(', ')}) para ${templateLabel}`
          : `CV completado para ${templateLabel}`;

      onApplyData(merged, summaryMsg);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Ocurrió un error al completar el CV.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-cv-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs print:hidden"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3
              id="voice-cv-title"
              className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-white"
            >
              Llena tu CV dictando por voz o escribiendo libremente
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ordenamos tus datos y redactamos el perfil adaptado a tu plantilla activa:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">{templateLabel}</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Cerrar asistente"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Guided 4 tips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {GUIDE_CHIPS.map((tip) => (
              <div
                key={tip}
                className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 leading-snug"
              >
                {tip}
              </div>
            ))}
          </div>

          {/* Voice Recorder Control */}
          <div
            className={`p-4 rounded-2xl border transition-colors flex flex-col sm:flex-row items-center justify-between gap-3 ${
              isListening
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-700'
                : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  {isListening
                    ? 'Escuchando tu voz (Español Perú)...'
                    : speechSupported
                    ? 'Dictado rápido por micrófono'
                    : 'Dictado no disponible en este navegador'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isListening
                    ? 'Habla con calma; lo que digas aparecerá abajo en tiempo real.'
                    : speechSupported
                    ? 'Cuéntanos tu nombre, carrera, experiencia y cursos como si mandaras un audio.'
                    : 'Puedes escribir tu historia abajo o importar tu CV anterior en PDF/Word.'}
                </p>
              </div>
            </div>

            {speechSupported && (
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {isListening ? <MicOff size={15} /> : <Mic size={15} />}
                <span>{isListening ? 'Detener voz' : 'Empezar a dictar'}</span>
              </button>
            )}
          </div>

          {/* Textarea + Quick Import / Sample Controls */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label
                htmlFor="cv-voice-narrative"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                Tu relato o datos libres (editable):
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleImportOldCvFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  disabled={isReadingFile}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isReadingFile ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Upload size={12} />
                  )}
                  <span>Importar PDF/Word</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopListening();
                    setErrorMsg(null);
                    setNarrative(SAMPLE_SPOKEN_TEXT);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <FileText size={12} />
                  <span>Probar ejemplo</span>
                </button>
                {narrative && (
                  <button
                    type="button"
                    onClick={() => {
                      setNarrative('');
                      setInterimText('');
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Limpiar texto"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="cv-voice-narrative"
              rows={6}
              value={interimText ? `${narrative}${narrative ? ' ' : ''}${interimText}` : narrative}
              onChange={(e) => {
                setInterimText('');
                setNarrative(e.target.value);
              }}
              placeholder="Ej: Me llamo Juan Pérez, vivo en Lima, celular 987654321, correo juan@gmail.com. Soy Ingeniero de Sistemas de la UNI. Trabajé 3 años en el MINEDU como analista de sistemas viendo SQL y soporte técnico. Tengo diplomado en gestión pública de 120 horas e inglés intermedio..."
              className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 resize-y"
            />
          </div>

          {/* Merge vs Replace choice (only shown when user already edited custom data) */}
          {hasCustomData && (
            <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                ¿Cómo aplicar estos datos?
              </span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="radio"
                  name="cv-apply-mode"
                  checked={applyMode === 'merge'}
                  onChange={() => setApplyMode('merge')}
                  className="accent-emerald-700"
                />
                <span>Solo completar campos vacíos</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="radio"
                  name="cv-apply-mode"
                  checked={applyMode === 'replace'}
                  onChange={() => setApplyMode('replace')}
                  className="accent-emerald-700"
                />
                <span>Reemplazar todo el borrador</span>
              </label>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Luego podrás revisar y editar cada campo libremente.</span>
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  onClose();
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isSubmitting || isReadingFile || (!narrative.trim() && !interimText.trim())}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Armando tu CV...</span>
                  </>
                ) : (
                  <>
                    <span>Rellenar mi CV ahora</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

