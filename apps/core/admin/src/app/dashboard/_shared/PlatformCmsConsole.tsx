'use client';

import { useState } from 'react';
import type { SubdomainConfig } from '@atpdev/database';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  RefreshCw,
  Save,
  Settings2,
  Sliders,
} from 'lucide-react';
import {
  PlatformProbeResult,
  probePlatformEndpointsAction,
  saveGenericPlatformConfigAction,
} from './platform-actions';

interface PlatformCmsConsoleProps {
  subdomainId: string;
  dashboardPath: string;
  badgeText: string;
  title: string;
  description: string;
  publicUrl: string;
  accentGradient: string;
  accentBorder: string;
  endpoints: Array<{ label: string; url: string }>;
  moduleDefs: Array<{ key: string; label: string; desc: string }>;
  initialConfig: SubdomainConfig;
  initialProbes: PlatformProbeResult[];
}

export default function PlatformCmsConsole({
  subdomainId,
  dashboardPath,
  badgeText,
  title,
  description,
  publicUrl,
  accentGradient,
  accentBorder,
  endpoints,
  moduleDefs,
  initialConfig,
  initialProbes,
}: PlatformCmsConsoleProps) {
  const [config, setConfig] = useState<SubdomainConfig>(initialConfig);
  const [probes, setProbes] = useState<PlatformProbeResult[]>(initialProbes);
  const [keywordsStr, setKeywordsStr] = useState((initialConfig.seo?.keywords || []).join(', '));
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  async function handleRefreshHealth() {
    setChecking(true);
    try {
      const next = await probePlatformEndpointsAction(endpoints);
      setProbes(next);
      notify('Estado de servicios actualizado');
    } finally {
      setChecking(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextConfig: Partial<SubdomainConfig> = {
        ...config,
        seo: {
          ...config.seo,
          keywords: keywordsStr
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      };
      const res = await saveGenericPlatformConfigAction(subdomainId, dashboardPath, nextConfig);
      if (!res.ok) return notify(res.error || 'Error guardando', 'error');
      setConfig(res.config);
      notify(`Configuración de ${title} guardada`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {feedback && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl border text-sm font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-950 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-400" />
          ) : (
            <AlertTriangle size={16} className="text-rose-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Banner */}
      <div
        className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r ${accentGradient} border ${accentBorder} shadow-2xl`}
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 text-xs font-mono font-bold border border-white/15">
            <Activity size={13} />
            <span>{badgeText}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{title}</h1>
          <p className="text-xs sm:text-sm text-slate-300/80 max-w-2xl">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefreshHealth()}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-white/10 cursor-pointer"
          >
            <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
            <span>Verificar Salud</span>
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
          >
            <ExternalLink size={14} />
            <span>Abrir Plataforma</span>
          </a>
        </div>
      </div>

      {/* Live Service Probes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {probes.map((p) => (
          <div
            key={p.url}
            className={`rounded-2xl bg-[#111622] border p-4 flex items-center justify-between gap-3 ${
              p.online ? 'border-emerald-500/30' : 'border-rose-500/40'
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{p.label}</p>
              <p className="text-[11px] font-mono text-slate-400 truncate">{p.url}</p>
            </div>
            <div className="text-right shrink-0">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  p.online ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${p.online ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                {p.online ? `ONLINE (${p.statusCode})` : 'OFFLINE'}
              </span>
              {p.latencyMs !== null && (
                <p className="mt-0.5 text-[10px] text-slate-400 tabular-nums">{p.latencyMs} ms</p>
              )}
            </div>
          </div>
        ))}
        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-white">Sitemap & Indexación</p>
            <p className="text-[11px] text-slate-400">{publicUrl}/sitemap.xml</p>
          </div>
          <a
            href={`${publicUrl}/sitemap.xml`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-[11px] font-bold text-slate-200"
          >
            Ver XML
          </a>
        </div>
      </div>

      {/* CMS Form */}
      <form onSubmit={handleSave} className="space-y-4">
        {/* Modules */}
        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-indigo-300">
            <Sliders size={16} />
            <h2 className="text-sm font-black text-white">Módulos y Estado de la Plataforma</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {moduleDefs.map((m) => {
              const checked = Boolean(config.modules?.[m.key]);
              return (
                <label
                  key={m.key}
                  className="flex items-start justify-between gap-3 rounded-xl bg-[#0b0f19] border border-gray-800 p-3.5 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{m.label}</p>
                    <p className="text-[11px] text-slate-400">{m.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        modules: { ...(c.modules || {}), [m.key]: e.target.checked },
                      }))
                    }
                    className="mt-1 h-4 w-4 accent-indigo-500"
                  />
                </label>
              );
            })}
          </div>
        </div>

        {/* SEO & Monetization */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-[#111622] border border-gray-800 p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-300">
              <Globe size={16} />
              <h2 className="text-sm font-black text-white">SEO & Metadatos Google</h2>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Meta Title</label>
              <input
                type="text"
                value={config.seo.meta_title}
                onChange={(e) => setConfig((c) => ({ ...c, seo: { ...c.seo, meta_title: e.target.value } }))}
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Meta Description</label>
              <textarea
                rows={2}
                value={config.seo.meta_description}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, seo: { ...c.seo, meta_description: e.target.value } }))
                }
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Keywords (separadas por coma)
              </label>
              <input
                type="text"
                value={keywordsStr}
                onChange={(e) => setKeywordsStr(e.target.value)}
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#111622] border border-gray-800 p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-300">
              <Settings2 size={16} />
              <h2 className="text-sm font-black text-white">Branding, Contacto & AdSense</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Título del Sitio</label>
                <input
                  type="text"
                  value={config.branding.site_title}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, branding: { ...c.branding, site_title: e.target.value } }))
                  }
                  className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Estado</label>
                <select
                  value={config.status}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, status: e.target.value as SubdomainConfig['status'] }))
                  }
                  className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
                >
                  <option value="active">Activo (Producción)</option>
                  <option value="beta">Beta</option>
                  <option value="maintenance">Mantenimiento</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Email Contacto</label>
                <input
                  type="email"
                  value={config.contact.email}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, contact: { ...c.contact, email: e.target.value } }))
                  }
                  className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">AdSense Client ID</label>
                <input
                  type="text"
                  value={config.monetization?.adsense_client_id || ''}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      monetization: { ...(c.monetization || {}), adsense_client_id: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                <Save size={14} />
                <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

