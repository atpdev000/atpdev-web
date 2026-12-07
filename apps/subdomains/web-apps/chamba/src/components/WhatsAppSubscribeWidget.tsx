'use client';

import { useState, type FormEvent } from 'react';
import { BellRing, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

function WhatsAppOfficialIcon({ className = 'w-[18px] h-[18px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.031 2C6.506 2 2.01 6.495 2.01 12.02c0 1.766.461 3.49 1.337 5.01L2 22l5.107-1.339a9.97 9.97 0 0 0 4.924 1.258h.004c5.524 0 10.02-4.496 10.02-10.02A9.96 9.96 0 0 0 19.12 4.93 9.95 9.95 0 0 0 12.031 2Zm5.828 14.132c-.246.693-1.437 1.326-1.992 1.409-.51.076-1.155.108-1.864-.117-.43-.136-.982-.319-1.691-.624-2.976-1.285-4.92-4.291-5.069-4.49-.148-.198-1.21-1.61-1.21-3.072 0-1.461.766-2.18 1.038-2.477.272-.297.594-.371.792-.371.198 0 .396.002.569.01.183.009.428-.07.669.51.247.594.841 2.056.915 2.205.075.149.124.322.025.52-.099.198-.149.322-.297.495-.148.174-.312.388-.445.521-.149.148-.304.31-.13.607.173.297.77 1.27 1.653 2.058 1.136 1.013 2.094 1.327 2.391 1.476.297.148.47.124.644-.074.173-.198.742-.867.94-1.164.198-.297.396-.248.668-.149.272.1 1.733.818 2.03.966.297.149.495.223.569.347.074.124.074.718-.172 1.411Z" />
    </svg>
  );
}

function TelegramOfficialIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.665 3.717 2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434Z" />
    </svg>
  );
}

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

  const resolvedWhatsappHref = (() => {
    if (!whatsappUrl) return '';
    const trimmed = whatsappUrl.trim();
    if (trimmed.startsWith('http')) return trimmed;
    const cleanNumber = trimmed.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `Hola Convocatorias Perú, deseo recibir alertas de empleo para ${selectedCareer} en ${selectedRegion}.`
    );
    return `https://wa.me/${cleanNumber}?text=${text}`;
  })();

  const resolvedTelegramHref = (() => {
    if (!telegramUrl) return '';
    const trimmed = telegramUrl.trim();
    return trimmed.startsWith('http')
      ? trimmed
      : `https://t.me/${trimmed.replace(/^@/, '')}`;
  })();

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

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5">
            {showWhatsappButton && (
              <a
                href={resolvedWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group px-4 py-2.5 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs sm:text-[13px] rounded-xl shadow-sm hover:shadow-md transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-[#16a34a]/40"
              >
                <span className="w-6 h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-xs ring-1 ring-white/30 transition-transform duration-150 group-hover:scale-105">
                  <WhatsAppOfficialIcon className="w-4 h-4" />
                </span>
                <span>Canal WhatsApp</span>
              </a>
            )}
            {showTelegramButton && (
              <a
                href={resolvedTelegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group px-4 py-2.5 bg-[#0369a1] hover:bg-[#075985] text-white font-bold text-xs sm:text-[13px] rounded-xl shadow-sm hover:shadow-md transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-[#38bdf8]/40"
              >
                <span className="w-6 h-6 rounded-full bg-[#26A5E4] text-white flex items-center justify-center shrink-0 shadow-xs ring-1 ring-white/30 transition-transform duration-150 group-hover:scale-105">
                  <TelegramOfficialIcon className="w-4 h-4" />
                </span>
                <span>Canal Telegram</span>
              </a>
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
