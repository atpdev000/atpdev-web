import React, { useState } from 'react';
import {
  X,
  Crown,
  Check,
  Smartphone,
  KeyRound,
  MessageCircle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../utils/mobileBridge';

export default function UpgradeModal({
  reason = null, // 'region_limit' | 'photo_limit' | 'watermark' | null
  regionName = '',
  user,
  billingConfig,
  onRequireLogin,
  onLicenseActivated,
  onClose,
}) {
  const plans = billingConfig?.plans || {
    lifetime: { id: 'lifetime', name: 'Pase Viajero De Por Vida', badge: 'Pago único', pricePen: 69, priceUsd: 18.99 },
    annual: { id: 'annual', name: 'Viajero Pro Anual', badge: 'Ahorra 45%', pricePen: 99, priceUsd: 24.99 },
    monthly: { id: 'monthly', name: 'Viajero Pro Mensual', badge: 'Mensual', pricePen: 14.9, priceUsd: 3.99 },
  };

  const [selectedCycle, setSelectedCycle] = useState('lifetime');
  const [payTab, setPayTab] = useState('yape'); // 'yape' | 'license'
  const [yapeMethod, setYapeMethod] = useState('yape');
  const [operationCode, setOperationCode] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [licenseCode, setLicenseCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const activePlan = plans[selectedCycle] || plans.lifetime;
  const whatsappNumber = billingConfig?.whatsappNumber || '51987006572';

  const reasonBanner =
    reason === 'region_limit'
      ? 'Alcanzaste las 5 regiones gratuitas con fotos. Activa Viajero Pro para llenar las 25 regiones del Perú y los 177 países del mundo.'
      : reason === 'photo_limit'
        ? `Alcanzaste el máximo de 3 fotos en ${regionName || 'este destino'} del Plan Gratuito. Pasa a Viajero Pro para subir fotos ilimitadas por departamento y distrito.`
        : reason === 'watermark'
          ? 'Exporta tu Cuadro de Perú, Story y Mapa Mundial en Ultra HD sin marca de agua y sin anuncios.'
          : null;

  const handleYapeSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiFetch('/api/billing/yape-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planCycle: selectedCycle,
          method: yapeMethod,
          operationCode: operationCode.trim(),
          payerPhone: payerPhone.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'No se pudo registrar el comprobante.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: `${data.message} Código de orden: ${data.order?.orderCode}`,
      });
      setOperationCode('');
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión con el servidor.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLicenseSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiFetch('/api/billing/redeem-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: licenseCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Código de licencia inválido.' });
        return;
      }
      onLicenseActivated(data.user, data.limits);
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hola ATP Dev, quiero activar ${activePlan.name} (S/ ${activePlan.pricePen}) en MapaVivo (viajes.atpdev.dev). Mi correo es ${user?.email || ''}.`
  )}`;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-5 bg-[#141923] text-white flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B58A4A]/25 text-[#F6E2B3] text-[11px] font-semibold mb-1.5">
              <Crown size={12} />
              <span>MapaVivo Viajero Pro</span>
            </div>
            <h2 className="font-serif text-2xl font-semibold leading-tight">
              Tu mapa del Perú y el mundo sin límites
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Sin tope de departamentos, fotos ilimitadas por distrito, cero anuncios y cuadros HD listos para imprimir.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-6 space-y-5">
          {reasonBanner && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-medium leading-relaxed">
              {reasonBanner}
            </div>
          )}

          {/* Free vs Pro Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-[#F7F6F2] border border-slate-200 space-y-2">
              <div className="font-bold text-slate-700">Plan Gratuito (Actual)</div>
              <ul className="space-y-1.5 text-slate-600">
                <li>• Hasta 5 regiones/países con fotos</li>
                <li>• Máximo 3 fotos por departamento</li>
                <li>• Incluye banners publicitarios</li>
                <li>• Exportación con marca viajes.atpdev.dev</li>
              </ul>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
              <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                <Crown size={14} className="text-[#B58A4A]" /> Plan Viajero Pro
              </div>
              <ul className="space-y-1.5 text-emerald-900 font-medium">
                <li className="flex items-center gap-1.5">
                  <Check size={13} className="text-[#147D5C] shrink-0" /> 25 regiones del Perú + 177 países ilimitados
                </li>
                <li className="flex items-center gap-1.5">
                  <Check size={13} className="text-[#147D5C] shrink-0" /> Fotos ilimitadas por departamento y distrito
                </li>
                <li className="flex items-center gap-1.5">
                  <Check size={13} className="text-[#147D5C] shrink-0" /> 0 anuncios en toda la plataforma
                </li>
                <li className="flex items-center gap-1.5">
                  <Check size={13} className="text-[#147D5C] shrink-0" /> Cuadro 2400×3120 y Story HD sin marca de agua
                </li>
              </ul>
            </div>
          </div>

          {/* Plan Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {['lifetime', 'monthly', 'annual'].map((key) => {
              const p = plans[key];
              if (!p) return null;
              const selected = selectedCycle === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCycle(key)}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    selected
                      ? 'border-[#141923] bg-[#141923] text-white shadow-md'
                      : 'border-slate-200 bg-white hover:border-slate-400 text-[#141923]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${selected ? 'bg-[#B58A4A] text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {p.badge}
                    </span>
                  </div>
                  <div className="font-bold text-xs mt-1">{p.name}</div>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="font-serif text-xl font-bold">S/ {p.pricePen}</span>
                    <span className={`text-[11px] ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                      (${p.priceUsd} USD)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Login Guard before Payment */}
          {!user ? (
            <div className="p-5 rounded-2xl bg-[#F7F6F2] border border-slate-200 text-center space-y-3">
              <p className="text-xs font-semibold text-[#141923]">
                Inicia sesión con Google o correo para vincular tu licencia Viajero Pro a tu cuenta.
              </p>
              <button
                type="button"
                onClick={onRequireLogin}
                className="px-5 py-2.5 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                Iniciar sesión con Google / Correo
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Payment Method Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <button
                  type="button"
                  onClick={() => setPayTab('yape')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    payTab === 'yape'
                      ? 'bg-[#742284] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Smartphone size={14} /> Yape / Plin QR (Perú)
                </button>
                <button
                  type="button"
                  onClick={() => setPayTab('license')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    payTab === 'license'
                      ? 'bg-[#141923] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <KeyRound size={14} /> Tengo un código de licencia
                </button>
              </div>

              {feedback && (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {feedback.type === 'success' && <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />}
                  <span>{feedback.text}</span>
                </div>
              )}

              {payTab === 'yape' && (
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 items-start">
                  <div className="p-3 rounded-2xl bg-[#F7F6F2] border border-slate-200 text-center space-y-2">
                    <img
                      src={billingConfig?.yapeQrUrl || '/yape-qr.jpg'}
                      alt="QR Yape Plin ATP Dev"
                      className="w-36 h-36 mx-auto rounded-xl object-cover border border-slate-200"
                    />
                    <div className="text-xs font-bold text-[#141923]">
                      {billingConfig?.yapePhoneDisplay || '987 006 572'}
                    </div>
                    <div className="text-[10px] text-slate-500 leading-tight">
                      {billingConfig?.yapeHolder || 'Percy Acha Taipe (ATP Dev Perú)'}
                    </div>
                  </div>

                  <form onSubmit={handleYapeSubmit} className="space-y-3">
                    <div className="text-xs text-slate-600 leading-relaxed">
                      1. Escanea el QR o yapea/plinea <strong className="text-[#141923]">S/ {activePlan.pricePen}</strong> por{' '}
                      <strong className="text-[#141923]">{activePlan.name}</strong>.<br />
                      2. Ingresa tu número de operación aquí para activar tu cuenta <strong className="text-[#141923]">{user.email}</strong>.
                    </div>

                    <div className="flex gap-2">
                      {['yape', 'plin'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setYapeMethod(m)}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-bold uppercase border transition ${
                            yapeMethod === m
                              ? 'bg-[#742284] text-white border-[#742284]'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={operationCode}
                        onChange={(e) => setOperationCode(e.target.value)}
                        placeholder="N° de operación (ej. 048291)"
                        className="px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#742284]"
                      />
                      <input
                        type="tel"
                        value={payerPhone}
                        onChange={(e) => setPayerPhone(e.target.value)}
                        placeholder="Tu celular (opcional)"
                        className="px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#742284]"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        {submitting && <Loader2 size={14} className="animate-spin" />}
                        <span>Confirmar pago S/ {activePlan.pricePen}</span>
                      </button>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                      >
                        <MessageCircle size={14} /> WhatsApp
                      </a>
                    </div>
                  </form>
                </div>
              )}

              {payTab === 'license' && (
                <form onSubmit={handleLicenseSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    value={licenseCode}
                    onChange={(e) => setLicenseCode(e.target.value)}
                    placeholder="Ingresa tu código de licencia (ej. VIAJERO-PRO-...)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs uppercase font-mono focus:outline-none focus:border-[#141923]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                  >
                    {submitting && <Loader2 size={14} className="animate-spin" />}
                    <span>Activar licencia</span>
                  </button>
                </form>
              )}

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                <ShieldCheck size={14} className="text-[#147D5C]" />
                <span>Cuenta vinculada: {user.email} · Activación verificada por ATP Dev</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

