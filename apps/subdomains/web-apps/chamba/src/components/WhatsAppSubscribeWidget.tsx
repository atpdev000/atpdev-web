'use client';

import { useState, type FormEvent } from 'react';
import { Send, BellRing, CheckCircle2, AlertCircle, Loader2, MessageCircle } from 'lucide-react';

interface WhatsAppSubscribeWidgetProps {
  whatsappEnabled?: boolean;
  telegramEnabled?: boolean;
  whatsappUrl?: string;
  telegramUrl?: string;
}

const REGIONS = [
  { value: 'Nacional', label: 'Todas las Regiones' },
  { value: 'Lima', label: 'Lima y Callao' },
  { value: 'Arequipa', label: 'Arequipa' },
  { value: 'Cusco', label: 'Cusco' },
  { value: 'La Libertad', label: 'La Libertad' },
  { value: 'Piura', label: 'Piura' },
  { value: 'Junín', label: 'Junín' },
  { value: 'Puno', label: 'Puno' },
  { value: 'Lambayeque', label: 'Lambayeque' },
  { value: 'Áncash', label: 'Áncash' },
  { value: 'Cajamarca', label: 'Cajamarca' },
  { value: 'Ayacucho', label: 'Ayacucho' },
  { value: 'Ica', label: 'Ica' },
  { value: 'Remoto', label: 'Remoto / Nacional' },
];

const CAREERS = [
  'Todas las Carreras',
  'Administración y Contabilidad',
  'Salud y Medicina',
  'Ingeniería y Construcción',
  'Educación y Capacitación',
  'Derecho y Asesoría',
  'Tecnología e Informática',
  'Auxiliar / Secundaria / Chofer',
  'Prácticas Pre y Profesionales',
];

function hasConfiguredWhatsapp(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('51987654321')) return false;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
  const digits = trimmed.replace(/[^0-9]/g, '');
  return digits.length >= 9 && digits !== '51987654321' && digits !== '987654321';
}

function hasConfiguredTelegram(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('chambapro_peru')) return false;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
  const handle = trimmed.replace(/^@/, '');
  return handle.length >= 4;
}

export default function WhatsAppSubscribeWidget({
  whatsappEnabled = true,
  telegramEnabled = true,
  whatsappUrl,
  telegramUrl,
}: WhatsAppSubscribeWidgetProps) {
  const [selectedRegion, setSelectedRegion] = useState('Nacional');
  const [selectedCareer, setSelectedCareer] = useState('Todas las Carreras');
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const showWhatsappButton = whatsappEnabled && hasConfiguredWhatsapp(whatsappUrl);
  const showTelegramButton = telegramEnabled && hasConfiguredTelegram(telegramUrl);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) {
      setStatus('error');
      setFeedback('Ingresa tu correo electrónico o celular WhatsApp (9 dígitos).');
      return;
    }

    setStatus('loading');
    setFeedback('');

    try {
      const res = await fetch('/api/alerts/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: contact.trim(),
          region: selectedRegion,
          career: selectedCareer,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setStatus('error');
        setFeedback(data.error || 'No se pudo activar tu alerta. Verifica el dato ingresado.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || '¡Alerta activada correctamente!');
      setContact('');
    } catch {
      setStatus('error');
      setFeedback('Error de conexión. Intenta nuevamente en unos segundos.');
    }
  };

  const handleJoinWhatsApp = () => {
    if (!whatsappUrl) return;
    const trimmed = whatsappUrl.trim();
    if (trimmed.startsWith('http')) {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
      return;
    }
    const cleanNumber = trimmed.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `Hola Convocatorias Perú, deseo recibir alertas de empleo para ${selectedCareer} en ${selectedRegion}.`
    );
    window.open(`https://wa.me/${cleanNumber}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleJoinTelegram = () => {
    if (!telegramUrl) return;
    const trimmed = telegramUrl.trim();
    const targetUrl =
      trimmed.startsWith('http')
        ? trimmed
        : `https://t.me/${trimmed.replace(/^@/, '')}`;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/8">
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white">
              Alertas gratuitas según tu carrera y región
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              Filtra por especialidad y departamento. Recibe convocatorias vigentes del Estado (CAS, 728, 276) con acceso directo a sus bases oficiales.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
            {showWhatsappButton && (
              <button
                type="button"
                onClick={handleJoinWhatsApp}
                className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle size={14} />
                <span>Canal WhatsApp</span>
              </button>
            )}
            {showTelegramButton && (
              <button
                type="button"
                onClick={handleJoinTelegram}
                className="px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send size={13} />
                <span>Canal Telegram</span>
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubscribe}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-1"
        >
          <div className="lg:col-span-3">
            <label htmlFor="subscribe-region-select" className="sr-only">
              Seleccionar región
            </label>
            <select
              id="subscribe-region-select"
              aria-label="Seleccionar región para alertas de convocatorias"
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {REGIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="subscribe-career-select" className="sr-only">
              Seleccionar carrera o área
            </label>
            <select
              id="subscribe-career-select"
              aria-label="Seleccionar carrera o área profesional"
              value={selectedCareer}
              onChange={(e) => setSelectedCareer(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {CAREERS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label htmlFor="subscribe-contact-input" className="sr-only">
              Correo electrónico o número de WhatsApp
            </label>
            <input
              id="subscribe-contact-input"
              type="text"
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder="Tu correo o WhatsApp (ej. 987654321)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full h-full px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {status === 'loading' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <BellRing size={14} />
              )}
              <span>{status === 'loading' ? 'Guardando...' : 'Activar Alerta'}</span>
            </button>
          </div>
        </form>

        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2 text-xs font-medium px-3.5 py-2.5 rounded-xl border ${status === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
          >
            {status === 'success' ? (
              <CheckCircle2 size={15} className="shrink-0" />
            ) : (
              <AlertCircle size={15} className="shrink-0" />
            )}
            <span>{feedback}</span>
          </div>
        )}
      </div>
    </div>
  );
}
