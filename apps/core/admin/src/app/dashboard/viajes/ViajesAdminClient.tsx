'use client';

import { useMemo, useState } from 'react';
import type { SubdomainConfig } from '@atpdev/database';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Crown,
  ExternalLink,
  Globe,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  approveViajesOrderAction,
  fetchViajesAdminSnapshotAction,
  rejectViajesOrderAction,
  saveViajesConfigAction,
  setViajesUserPlanAction,
  ViajesAdminSnapshot,
} from './actions';

export default function ViajesAdminClient({
  initialConfig,
  initialSnapshot,
}: {
  initialConfig: SubdomainConfig;
  initialSnapshot: ViajesAdminSnapshot;
}) {
  const [config, setConfig] = useState<SubdomainConfig>(initialConfig);
  const [snap, setSnap] = useState<ViajesAdminSnapshot>(initialSnapshot);
  const [tab, setTab] = useState<'orders' | 'users' | 'cms'>('orders');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [savingCms, setSavingCms] = useState(false);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'paid' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  async function refreshData() {
    setRefreshing(true);
    try {
      const next = await fetchViajesAdminSnapshotAction();
      setSnap(next);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleApprove(orderId: string) {
    setBusyId(orderId);
    try {
      const res = await approveViajesOrderAction(orderId);
      if (!res.ok) return notify(res.error, 'error');
      notify('Orden aprobada y Plan Viajero Pro activado');
      await refreshData();
    } finally {
      setBusyId('');
    }
  }

  async function handleReject(orderId: string) {
    setBusyId(orderId);
    try {
      const res = await rejectViajesOrderAction(orderId);
      if (!res.ok) return notify(res.error, 'error');
      notify('Orden marcada como rechazada');
      await refreshData();
    } finally {
      setBusyId('');
    }
  }

  async function handleSetPlan(
    userId: string,
    plan: 'free' | 'pro',
    cycle: 'lifetime' | 'monthly' | 'annual' | null
  ) {
    setBusyId(userId);
    try {
      const res = await setViajesUserPlanAction(userId, plan, cycle);
      if (!res.ok) return notify(res.error, 'error');
      notify(plan === 'pro' ? 'Usuario actualizado a Viajero Pro' : 'Usuario cambiado a plan Free');
      await refreshData();
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveCms(e: React.FormEvent) {
    e.preventDefault();
    setSavingCms(true);
    try {
      const res = await saveViajesConfigAction(config);
      if (!res.ok) return notify(res.error || 'Error guardando', 'error');
      setConfig(res.config);
      notify('Configuración CMS y SEO de Viajes Pro guardada');
    } finally {
      setSavingCms(false);
    }
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snap.orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.userEmail.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.operationCode.toLowerCase().includes(q)
      );
    });
  }, [snap.orders, orderFilter, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snap.users.filter((u) => {
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [snap.users, search]);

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

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-sky-950/60 via-slate-900 to-emerald-950/40 border border-sky-500/30 shadow-2xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-xs font-mono font-bold border border-sky-500/30">
            <Compass size={13} />
            <span>MAPAVIVO / VIAJES PRO — VIAJES.ATPDEV.DEV • API PUERTO 3013</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">Viajes Pro (MapaVivo) CMS & Pagos</h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Gestión de órdenes Yape/Plin, activación de Viajero Pro (De Por Vida / Mensual / Anual), cuentas Google/Email y configuración SEO.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
              snap.apiOnline
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${snap.apiOnline ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            {snap.apiOnline ? `API Online (${snap.apiLatencyMs ?? 0} ms)` : 'API Offline'}
          </span>
          <button
            type="button"
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-white/10 cursor-pointer"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Actualizar</span>
          </button>
          <a
            href="https://viajes.atpdev.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs"
          >
            <ExternalLink size={14} />
            <span>Abrir MapaVivo</span>
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
            <Users size={14} className="text-sky-400" /> Usuarios Totales
          </p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{snap.stats.totalUsers}</p>
          <p className="text-[11px] text-emerald-400 font-semibold">{snap.stats.proUsers} Viajero Pro</p>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <p className="text-xs font-semibold text-slate-400">Órdenes Pendientes</p>
          <p className="mt-1 text-2xl font-black text-amber-400 tabular-nums">{snap.stats.pendingOrders}</p>
          <p className="text-[11px] text-slate-400">Por verificar Yape/Plin</p>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <p className="text-xs font-semibold text-slate-400">Órdenes Pagadas</p>
          <p className="mt-1 text-2xl font-black text-emerald-400 tabular-nums">{snap.stats.paidOrders}</p>
          <p className="text-[11px] text-slate-400">Aprobadas</p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-emerald-950/50 to-[#111622] border border-emerald-500/30 p-4">
          <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
            <Crown size={14} className="text-emerald-400" /> Ingresos (S/)
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-300 tabular-nums">
            S/ {snap.stats.revenuePen.toFixed(2)}
          </p>
          <p className="text-[11px] text-emerald-400/80">Ref. US$ {snap.stats.revenueUsd.toFixed(2)}</p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-indigo-400" /> Licencias Canjeadas
          </p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{snap.redeemedLicenses.length}</p>
          <p className="text-[11px] text-slate-400">
            {snap.dataFileFound ? 'DB viajes-db.json activa' : 'Sin registros aún'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              tab === 'orders'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Órdenes Yape/Plin</span>
            {snap.stats.pendingOrders > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                {snap.stats.pendingOrders}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              tab === 'users'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users size={14} />
            <span>Usuarios ({snap.users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cms')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              tab === 'cms'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings2 size={14} />
            <span>SEO, Textos & CMS</span>
          </button>
        </div>

        {tab !== 'cms' && (
          <div className="relative min-w-[220px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar usuario, orden o código..."
              className="w-full rounded-xl bg-[#0b0f19] border border-gray-800 py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-sky-500"
            />
          </div>
        )}
      </div>

      {tab === 'orders' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'paid', 'rejected'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOrderFilter(f)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  orderFilter === f
                    ? 'bg-sky-600 text-white'
                    : 'bg-[#111622] border border-gray-800 text-slate-400 hover:text-white'
                }`}
              >
                {f === 'all' ? 'Todas' : f === 'pending' ? 'Pendientes' : f === 'paid' ? 'Pagadas' : 'Rechazadas'}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-800 bg-[#111622] p-8 text-center text-xs text-slate-400">
              Aún no hay órdenes registradas en este filtro.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl bg-[#111622] border border-gray-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-white">{o.orderCode}</span>
                      <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-bold text-sky-300">
                        {o.planName}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-black uppercase text-[10px] ${
                          o.status === 'paid'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : o.status === 'rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <p className="text-slate-300">
                      {o.userName} ({o.userEmail}) ·{' '}
                      <strong className="text-emerald-400">S/ {Number(o.amountPen || 0).toFixed(2)}</strong> ·{' '}
                      {String(o.method || '').toUpperCase()} Op: <code>{o.operationCode}</code>
                    </p>
                  </div>
                  {o.status === 'pending' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => void handleApprove(o.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-bold text-white cursor-pointer"
                      >
                        <Check size={13} /> Aprobar Pro
                      </button>
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => void handleReject(o.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 px-3 py-1.5 font-bold text-rose-300 cursor-pointer"
                      >
                        <X size={13} /> Rechazar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-2.5">
          {filteredUsers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-800 bg-[#111622] p-8 text-center text-xs text-slate-400">
              Aún no hay usuarios registrados en MapaVivo.
            </div>
          ) : (
            filteredUsers.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl bg-[#111622] border border-gray-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-white">{u.name}</span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
                        u.plan === 'pro'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {u.plan === 'pro' ? `PRO (${u.planCycle || 'lifetime'})` : 'FREE'}
                    </span>
                  </div>
                  <p className="text-slate-400">
                    {u.email} · Proveedores: {(u.authProviders || ['email']).join(', ')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => void handleSetPlan(u.id, 'pro', 'lifetime')}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Pro De Por Vida
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => void handleSetPlan(u.id, 'pro', 'monthly')}
                    className="rounded-lg bg-sky-600/20 border border-sky-500/30 hover:bg-sky-600/30 px-2.5 py-1.5 font-bold text-sky-300 cursor-pointer"
                  >
                    Pro 30 días
                  </button>
                  {u.plan === 'pro' && (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => void handleSetPlan(u.id, 'free', null)}
                      className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 font-bold text-slate-300 cursor-pointer"
                    >
                      Pasar a Free
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'cms' && (
        <form onSubmit={handleSaveCms} className="rounded-2xl bg-[#111622] border border-gray-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sky-300">
            <Globe size={16} />
            <h3 className="text-sm font-black text-white">SEO, Branding y Monetización de Viajes Pro</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Meta Title (Google)</label>
              <input
                type="text"
                value={config.seo.meta_title}
                onChange={(e) => setConfig((c) => ({ ...c, seo: { ...c.seo, meta_title: e.target.value } }))}
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">URL Canónica</label>
              <input
                type="text"
                value={config.seo.canonical_url}
                onChange={(e) => setConfig((c) => ({ ...c, seo: { ...c.seo, canonical_url: e.target.value } }))}
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="sm:col-span-2">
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
              <label className="mb-1 block text-xs font-semibold text-slate-300">WhatsApp Soporte</label>
              <input
                type="text"
                value={config.contact.whatsapp}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, contact: { ...c.contact, whatsapp: e.target.value } }))
                }
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Google AdSense Client ID</label>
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
          <button
            type="submit"
            disabled={savingCms}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Save size={14} />
            <span>{savingCms ? 'Guardando...' : 'Guardar cambios'}</span>
          </button>
        </form>
      )}
    </div>
  );
}

