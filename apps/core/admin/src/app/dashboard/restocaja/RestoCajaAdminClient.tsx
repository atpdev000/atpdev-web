'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  DatabaseBackup,
  Download,
  Edit3,
  ExternalLink,
  KeyRound,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  Store,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  createRestoCajaBackupAction,
  createRestoCajaTenantAction,
  deleteRestoCajaTenantAction,
  fetchRestoCajaBackupsAction,
  fetchRestoCajaOverviewAction,
  RestoCajaBackupSummary,
  RestoCajaOverviewSnapshot,
  RestoTenantOverview,
  RestoTenantStatus,
  saveRestoCajaPlatformSettingsAction,
  updateRestoCajaTenantAction,
} from './actions';

const PUBLIC_RESTO_ORIGIN = 'https://caja.atpdev.dev';
const PUBLIC_APK_URL = 'https://caja.atpdev.dev/app.apk';

const BRAND_SWATCHES = [
  { label: 'Índigo Pro', primary: '#4F46E5', accent: '#16A34A' },
  { label: 'Rojo Parrilla', primary: '#DC2626', accent: '#D97706' },
  { label: 'Azul Cevichería', primary: '#0284C7', accent: '#0D9488' },
  { label: 'Esmeralda Fresh', primary: '#059669', accent: '#2563EB' },
  { label: 'Naranja Pollería', primary: '#EA580C', accent: '#16A34A' },
  { label: 'Violeta Bar', primary: '#7C3AED', accent: '#EC4899' },
  { label: 'Negro Gourmet', primary: '#18181B', accent: '#D97706' },
  { label: 'Vino Bistro', primary: '#9F1239', accent: '#CA8A04' },
];

function slugifyTenant(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function generatePin4(): string {
  const blocked = new Set(['1111', '2026', '0000', '1234']);
  for (let i = 0; i < 30; i += 1) {
    const c = String(Math.floor(1000 + Math.random() * 9000));
    if (!blocked.has(c)) return c;
  }
  return '4829';
}

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

function formatPen(v: number): string {
  return `S/ ${Number(v || 0).toFixed(2)}`;
}

function getTenantUrl(slug: string, portal: 'admin' | 'mesero'): string {
  if (slug === 'default') return `${PUBLIC_RESTO_ORIGIN}/${portal}`;
  return `${PUBLIC_RESTO_ORIGIN}/r/${slug}/${portal}`;
}

export default function RestoCajaAdminClient({
  initialOverview,
  initialBackups,
}: {
  initialOverview: RestoCajaOverviewSnapshot;
  initialBackups: RestoCajaBackupSummary;
}) {
  const [overview, setOverview] = useState<RestoCajaOverviewSnapshot>(initialOverview);
  const [backups, setBackups] = useState<RestoCajaBackupSummary>(initialBackups);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [copiedApkLink, setCopiedApkLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'tenants' | 'settings'>('tenants');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busySlug, setBusySlug] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'expiring' | 'blocked'>('all');

  // Create tenant form
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [bizName, setBizName] = useState('');
  const [slugInput, setSlugInput] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [bizSubtitle, setBizSubtitle] = useState('Restaurante & Bar');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [planName, setPlanName] = useState('Plan Pro Mensual');
  const [monthlyPrice, setMonthlyPrice] = useState('79');
  const [statusInput, setStatusInput] = useState<RestoTenantStatus>('active');
  const [expiresAt, setExpiresAt] = useState(() => addDaysIso(30));
  const [adminPin, setAdminPin] = useState(() => generatePin4());
  const [template, setTemplate] = useState<'peru-starter' | 'blank'>('peru-starter');
  const [brandPrimary, setBrandPrimary] = useState('#4F46E5');
  const [brandAccent, setBrandAccent] = useState('#16A34A');
  const [notes, setNotes] = useState('');

  // Handover credentials card (after create or PIN reset)
  const [handover, setHandover] = useState<{
    action: 'created' | 'reset';
    slug: string;
    businessName: string;
    ownerName: string;
    ownerPhone: string;
    adminPin: string;
    planName: string;
    expiresAt: string;
  } | null>(null);
  const [copiedHandover, setCopiedHandover] = useState(false);
  const [copiedSlugKey, setCopiedSlugKey] = useState('');

  // Per-tenant inline reset / edit
  const [resetPinSlug, setResetPinSlug] = useState<string | null>(null);
  const [resetPinValue, setResetPinValue] = useState('');
  const [editSlug, setEditSlug] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    businessName: '',
    ownerName: '',
    ownerPhone: '',
    planName: '',
    monthlyPricePen: '79',
    expiresAt: '',
    notes: '',
  });

  // Platform settings
  const [cfgProviderName, setCfgProviderName] = useState(initialOverview.providerName || 'RestoCaja Pro');
  const [cfgSupportWa, setCfgSupportWa] = useState(initialOverview.supportWhatsapp || '');
  const [savingCfg, setSavingCfg] = useState(false);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  async function refreshOverview() {
    setIsRefreshing(true);
    try {
      const [next, nextBackups] = await Promise.all([
        fetchRestoCajaOverviewAction(),
        fetchRestoCajaBackupsAction(),
      ]);
      setOverview(next);
      setBackups(nextBackups);
      if (next.online) {
        setCfgProviderName(next.providerName);
        setCfgSupportWa(next.supportWhatsapp);
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleRunBackupNow() {
    setCreatingBackup(true);
    try {
      const res = await createRestoCajaBackupAction();
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      setBackups(res.summary);
      notify(`Backup creado: ${res.created.filename} (${res.created.tenantsCount} locales)`);
    } finally {
      setCreatingBackup(false);
    }
  }

  function buildHandoverMessage(h: NonNullable<typeof handover>): string {
    const adminUrl = getTenantUrl(h.slug, 'admin');
    const waiterUrl = getTenantUrl(h.slug, 'mesero');
    const title =
      h.action === 'reset'
        ? `🔑 *Restablecimiento de PIN — ${h.businessName}*`
        : `🚀 *¡Bienvenido a ${overview.providerName || 'RestoCaja Pro'}!*\nTu sistema de caja y ventas para *${h.businessName}* ya está activo:`;
    return [
      title,
      '',
      `👤 *Administrador:* ${h.ownerName || 'Admin'}`,
      `🔑 *PIN de Administrador:* ${h.adminPin}`,
      `🛡️ *Panel Admin (Dueño):* ${adminUrl}`,
      `🍽️ *Portal Meseros / Cajeros:* ${waiterUrl}`,
      `📲 *Descargar App Android (APK):* ${PUBLIC_APK_URL}`,
      `📱 *Código de local (App Android):* ${h.slug}`,
      h.expiresAt ? `📅 *Vigencia:* hasta ${h.expiresAt} (${h.planName})` : '',
      '',
      'Desde tu Panel Admin puedes subir tu logo, cambiar colores, cargar tus platos/bebidas y crear el PIN personal de cada mesero.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await createRestoCajaTenantAction({
        businessName: bizName.trim(),
        slug: slugInput.trim() || bizName.trim(),
        businessSubtitle: bizSubtitle.trim(),
        ownerName: ownerName.trim() || 'Admin',
        ownerPhone: ownerPhone.trim(),
        planName: planName.trim() || 'Plan Pro Mensual',
        monthlyPricePen: Number(monthlyPrice || 0),
        status: statusInput,
        expiresAt: expiresAt.trim(),
        adminPin: adminPin.trim(),
        brandPrimaryColor: brandPrimary,
        brandAccentColor: brandAccent,
        template,
        notes: notes.trim(),
      });
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      setHandover({
        action: 'created',
        slug: res.tenant.slug,
        businessName: res.tenant.businessName,
        ownerName: res.tenant.ownerName,
        ownerPhone: res.tenant.ownerPhone,
        adminPin: res.adminPin,
        planName: res.tenant.planName,
        expiresAt: res.tenant.expiresAt,
      });
      setShowCreate(false);
      setBizName('');
      setSlugInput('');
      setSlugTouched(false);
      setOwnerName('');
      setOwnerPhone('');
      setNotes('');
      setAdminPin(generatePin4());
      setExpiresAt(addDaysIso(30));
      notify(`Restaurante "${res.tenant.businessName}" creado con base de datos aislada`);
      await refreshOverview();
    } finally {
      setCreating(false);
    }
  }

  async function handleExtend30Days(t: RestoTenantOverview) {
    setBusySlug(t.slug);
    try {
      const res = await updateRestoCajaTenantAction(t.slug, { extendDays: 30 });
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      notify(`Alquiler de "${t.businessName}" renovado +30 días`);
      await refreshOverview();
    } finally {
      setBusySlug('');
    }
  }

  async function handleToggleSuspend(t: RestoTenantOverview) {
    const nextStatus: RestoTenantStatus = t.status === 'suspended' ? 'active' : 'suspended';
    if (
      nextStatus === 'suspended' &&
      !window.confirm(
        `¿Suspender el acceso de "${t.businessName}"? Sus datos permanecen seguros hasta que renueve.`
      )
    ) {
      return;
    }
    setBusySlug(t.slug);
    try {
      const res = await updateRestoCajaTenantAction(t.slug, { status: nextStatus });
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      notify(
        nextStatus === 'suspended'
          ? `"${t.businessName}" suspendido`
          : `"${t.businessName}" reactivado`
      );
      await refreshOverview();
    } finally {
      setBusySlug('');
    }
  }

  async function handleResetAdminPin(t: RestoTenantOverview) {
    setBusySlug(t.slug);
    const nextPin = resetPinValue.trim();
    try {
      const res = await updateRestoCajaTenantAction(t.slug, { resetAdminPin: nextPin });
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      setResetPinSlug(null);
      setResetPinValue('');
      setHandover({
        action: 'reset',
        slug: t.slug,
        businessName: t.businessName,
        ownerName: t.ownerName,
        ownerPhone: t.ownerPhone,
        adminPin: nextPin,
        planName: t.planName,
        expiresAt: t.expiresAt,
      });
      notify(`PIN de Administrador restablecido para "${t.businessName}"`);
      await refreshOverview();
    } finally {
      setBusySlug('');
    }
  }

  async function handleSaveEdit(slug: string) {
    setBusySlug(slug);
    try {
      const res = await updateRestoCajaTenantAction(slug, {
        businessName: editForm.businessName.trim(),
        ownerName: editForm.ownerName.trim(),
        ownerPhone: editForm.ownerPhone.trim(),
        planName: editForm.planName.trim(),
        monthlyPricePen: Number(editForm.monthlyPricePen || 0),
        expiresAt: editForm.expiresAt.trim(),
        notes: editForm.notes.trim(),
      });
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      setEditSlug(null);
      notify('Datos del restaurante actualizados');
      await refreshOverview();
    } finally {
      setBusySlug('');
    }
  }

  async function handleDelete(t: RestoTenantOverview) {
    if (
      !window.confirm(
        `¿Eliminar permanentemente "${t.businessName}" (${t.slug}) y su base de datos? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setBusySlug(t.slug);
    try {
      const res = await deleteRestoCajaTenantAction(t.slug);
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      notify(`Restaurante "${t.businessName}" eliminado`);
      await refreshOverview();
    } finally {
      setBusySlug('');
    }
  }

  async function handleSavePlatformSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const res = await saveRestoCajaPlatformSettingsAction({
        providerName: cfgProviderName.trim(),
        supportWhatsapp: cfgSupportWa.trim(),
      });
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      notify('Configuración de marca y cobranza guardada');
      await refreshOverview();
    } finally {
      setSavingCfg(false);
    }
  }

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (overview.tenants || []).filter((t) => {
      if (filterMode === 'active' && t.isBlocked) return false;
      if (filterMode === 'blocked' && !t.isBlocked) return false;
      if (filterMode === 'expiring' && (t.isBlocked || t.daysLeft === null || t.daysLeft > 7)) {
        return false;
      }
      if (!q) return true;
      return (
        t.businessName.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerPhone.includes(q) ||
        t.planName.toLowerCase().includes(q)
      );
    });
  }, [overview.tenants, search, filterMode]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Feedback Toast */}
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

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-emerald-950/40 border border-indigo-500/30 shadow-2xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-xs font-mono font-bold border border-indigo-500/30">
            <Store size={13} />
            <span>RESTOCAJA PRO SAAS — CAJA.ATPDEV.DEV • PUERTO 3014</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            RestoCaja Pro · Gestión Multi-Restaurante
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Crea, alquila, renueva o suspende restaurantes clientes con bases de datos 100 % aisladas, enlaces independientes y envío de accesos por WhatsApp desde tu panel central ATP DEV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('tenants');
              setShowCreate((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <Plus size={15} />
            <span>Nuevo Restaurante</span>
          </button>
          <button
            type="button"
            onClick={() => void refreshOverview()}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-white/10 transition cursor-pointer"
            title="Actualizar métricas en vivo"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            <span>Sincronizar</span>
          </button>
          <a
            href={PUBLIC_APK_URL}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-500/20"
            title="Descargar APK firmado de producción"
          >
            <Download size={14} />
            <span>APK Android</span>
          </a>
          <a
            href={PUBLIC_RESTO_ORIGIN}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-xs border border-white/10 transition"
          >
            <ExternalLink size={14} />
            <span>Abrir Caja</span>
          </a>
        </div>
      </div>

      {/* Offline / Connection warning */}
      {!overview.online && (
        <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="text-rose-400 shrink-0" />
            <div>
              <p className="font-bold">No se pudo conectar al servidor de RestoCaja Pro (:3014)</p>
              <p className="text-rose-300/80">{overview.error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refreshOverview()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold shrink-0 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* KPIs Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <Building2 size={14} className="text-indigo-400" />
            <span>Total Restaurantes</span>
          </div>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {overview.totals.totalTenants}
          </p>
          <p className="text-[11px] text-emerald-400 font-semibold">
            {overview.totals.activeTenants} activos ahora
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <AlertTriangle size={14} className="text-amber-400" />
            <span>Cobranza / Alertas</span>
          </div>
          <p className="mt-1.5 text-2xl font-black text-amber-400 tabular-nums">
            {overview.totals.expiringSoon}
          </p>
          <p className="text-[11px] text-rose-400 font-semibold">
            por vencer · {overview.totals.suspendedOrExpired} suspendidos
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-950/60 to-[#111622] border border-emerald-500/30 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <Crown size={14} className="text-emerald-400" />
            <span>Alquiler Mensual (MRR)</span>
          </div>
          <p className="mt-1.5 text-2xl font-black text-emerald-300 tabular-nums">
            {formatPen(overview.totals.mrrPen)}
          </p>
          <p className="text-[11px] text-emerald-400/80 font-medium">Clientes activos alquilados</p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-gray-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <TrendingUp size={14} className="text-blue-400" />
            <span>Ventas Hoy (Red)</span>
          </div>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {formatPen(overview.totals.platformTodaySales)}
          </p>
          <p className="text-[11px] text-slate-400">Procesado hoy en todos</p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-2xl bg-[#111622] border border-indigo-500/30 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
            <ShieldCheck size={14} className="text-indigo-400" />
            <span>Ventas Mes (Red)</span>
          </div>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {formatPen(overview.totals.platformMonthSales)}
          </p>
          <p className="text-[11px] text-slate-400">DB aislada por cliente</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('tenants')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === 'tenants'
              ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Store size={15} />
          <span>Restaurantes & Alquileres</span>
          <span className="px-1.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 text-[10px] font-black">
            {overview.tenants.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Settings2 size={15} />
          <span>Cobranza WhatsApp & Seguridad</span>
        </button>
      </div>

      {activeTab === 'tenants' && (
        <div className="space-y-4">
          {/* Handover Credentials Banner */}
          {handover && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-emerald-200">
                    {handover.action === 'reset'
                      ? `🔑 Nuevo PIN Admin listo para ${handover.businessName}`
                      : `🎉 Restaurante "${handover.businessName}" creado y listo para entregar`}
                  </p>
                  <p className="text-xs text-emerald-300/80">
                    Envía estos accesos al cliente por WhatsApp. Su base de datos y su portal ya están activos en vivo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHandover(null)}
                  className="p-1.5 rounded-lg text-emerald-300 hover:bg-emerald-900/50 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-xl bg-[#0b0f19] border border-emerald-500/20 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Panel Admin</p>
                  <p className="mt-0.5 truncate font-bold text-indigo-300">
                    {getTenantUrl(handover.slug, 'admin')}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0b0f19] border border-emerald-500/20 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Portal Meseros</p>
                  <p className="mt-0.5 truncate font-bold text-emerald-300">
                    {getTenantUrl(handover.slug, 'mesero')}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0b0f19] border border-emerald-500/20 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Código Local (APK)</p>
                  <p className="mt-0.5 font-mono text-sm font-black text-white">{handover.slug}</p>
                </div>
                <div className="rounded-xl bg-[#0b0f19] border border-emerald-500/20 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-400">PIN Admin</p>
                  <p className="mt-0.5 font-mono text-sm font-black text-emerald-300">{handover.adminPin}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(buildHandoverMessage(handover));
                    setCopiedHandover(true);
                    setTimeout(() => setCopiedHandover(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {copiedHandover ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{copiedHandover ? 'Accesos copiados' : 'Copiar mensaje completo'}</span>
                </button>
                <a
                  href={`https://wa.me/${handover.ownerPhone || ''}?text=${encodeURIComponent(
                    buildHandoverMessage(handover)
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white"
                >
                  <MessageCircle size={14} />
                  <span>Enviar accesos por WhatsApp</span>
                </a>
                <a
                  href={getTenantUrl(handover.slug, 'admin')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white"
                >
                  <ExternalLink size={14} />
                  <span>Abrir Panel Cliente</span>
                </a>
              </div>
            </div>
          )}

          {/* Create Form */}
          {showCreate && (
            <form
              onSubmit={handleCreateTenant}
              className="rounded-2xl bg-[#111622] border border-indigo-500/40 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-white">
                    Alta de Nuevo Restaurante (Alquiler SaaS)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Se crea al instante una base de datos independiente en caja.atpdev.dev/r/&lt;codigo&gt;.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Nombre del Restaurante *
                  </label>
                  <input
                    type="text"
                    required
                    value={bizName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBizName(val);
                      if (!slugTouched) setSlugInput(slugifyTenant(val));
                    }}
                    placeholder="Ej. Cevichería Mar Azul"
                    className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Código / Enlace único *
                  </label>
                  <div className="flex items-center rounded-xl bg-[#0b0f19] border border-gray-700 px-2.5 focus-within:border-indigo-500">
                    <span className="text-[11px] text-slate-500">/r/</span>
                    <input
                      type="text"
                      required
                      value={slugInput}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                      }}
                      placeholder="mar-azul"
                      className="w-full bg-transparent px-1 py-2 font-mono text-xs font-bold text-indigo-300 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Rubro / Subtítulo</label>
                  <input
                    type="text"
                    value={bizSubtitle}
                    onChange={(e) => setBizSubtitle(e.target.value)}
                    placeholder="Pollería & Parrillas"
                    className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Dueño / Encargado</label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    WhatsApp del Dueño (cód. país)
                  </label>
                  <input
                    type="text"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="51987654321"
                    className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs font-bold text-white tabular-nums outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    PIN Inicial Admin (4–6 dígitos) *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, ''))}
                      className="min-w-0 flex-1 rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 font-mono text-xs font-black text-emerald-300 outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setAdminPin(generatePin4())}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-gray-700 px-2.5 py-2 text-[11px] font-bold text-slate-200 cursor-pointer"
                    >
                      <RefreshCw size={12} />
                      <span>Auto</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Plan de Alquiler</label>
                  <input
                    type="text"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">Mensualidad (S/)</label>
                    <input
                      type="number"
                      min="0"
                      value={monthlyPrice}
                      onChange={(e) => setMonthlyPrice(e.target.value)}
                      className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs font-bold text-white tabular-nums outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">Estado</label>
                    <select
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value as RestoTenantStatus)}
                      className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-2.5 py-2 text-xs font-bold text-white outline-none focus:border-indigo-500"
                    >
                      <option value="active">Activo</option>
                      <option value="trial">Prueba</option>
                      <option value="suspended">Suspendido</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Vence el</label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs font-bold text-white outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Catálogo Inicial</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTemplate('peru-starter')}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                        template === 'peru-starter'
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-gray-700 bg-[#0b0f19] text-slate-400'
                      }`}
                    >
                      Catálogo Peruano Listo
                      <span className="block text-[10px] font-normal opacity-80">Platos + bebidas (0 ventas)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplate('blank')}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                        template === 'blank'
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-gray-700 bg-[#0b0f19] text-slate-400'
                      }`}
                    >
                      En Blanco (Desde 0)
                      <span className="block text-[10px] font-normal opacity-80">El cliente carga su carta</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Color de Marca Inicial</label>
                  <div className="flex flex-wrap gap-1.5">
                    {BRAND_SWATCHES.map((sw) => (
                      <button
                        key={sw.label}
                        type="button"
                        onClick={() => {
                          setBrandPrimary(sw.primary);
                          setBrandAccent(sw.accent);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          brandPrimary === sw.primary
                            ? 'border-white bg-slate-800 text-white'
                            : 'border-gray-700 bg-[#0b0f19] text-slate-400'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sw.primary }} />
                        <span>{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas internas (ej. Pago mensual vía Yape el día 1, local en Lima...)"
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-gray-700 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{creating ? 'Creando...' : 'Crear Restaurante y Generar Accesos'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#111622] border border-gray-800 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', `Todos (${overview.tenants.length})`],
                  ['active', `Activos (${overview.totals.activeTenants})`],
                  ['expiring', `Por vencer ≤7d (${overview.totals.expiringSoon})`],
                  ['blocked', `Suspendidos / Vencidos (${overview.totals.suspendedOrExpired})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterMode(key)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    filterMode === key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[#0b0f19] text-slate-400 hover:text-white border border-gray-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar restaurante, dueño o código..."
                className="w-full rounded-xl bg-[#0b0f19] border border-gray-800 py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Restaurant Cards */}
          <div className="space-y-3">
            {filteredTenants.map((t) => {
              const adminUrl = getTenantUrl(t.slug, 'admin');
              const waiterUrl = getTenantUrl(t.slug, 'mesero');
              const isBusy = busySlug === t.slug;
              return (
                <div
                  key={t.slug}
                  className={`rounded-2xl border bg-[#111622] p-4 space-y-3 ${
                    t.isBlocked
                      ? 'border-rose-500/40'
                      : t.isPrimary
                        ? 'border-indigo-500/40'
                        : 'border-gray-800'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white font-black text-sm shadow-sm"
                        style={{ backgroundColor: t.brandPrimaryColor || '#4F46E5' }}
                      >
                        {t.businessName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-black text-white">{t.businessName}</h3>
                          {t.isPrimary && (
                            <span className="rounded-md bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-black text-indigo-300">
                              PRINCIPAL
                            </span>
                          )}
                          {t.isBlocked ? (
                            <span className="rounded-md bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 text-[10px] font-black text-rose-300">
                              {t.blockReason === 'expired' ? 'VENCIDO' : 'SUSPENDIDO'}
                            </span>
                          ) : t.status === 'trial' ? (
                            <span className="rounded-md bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[10px] font-black text-amber-300">
                              PRUEBA
                            </span>
                          ) : (
                            <span className="rounded-md bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                              ACTIVO
                            </span>
                          )}
                          <span className="rounded-md bg-[#0b0f19] border border-gray-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                            código: {t.slug}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          Dueño: <strong className="text-slate-200">{t.ownerName || '—'}</strong>
                          {t.ownerPhone ? ` · WA: ${t.ownerPhone}` : ''} · Plan:{' '}
                          <strong className="text-slate-200">{t.planName}</strong>
                          {!t.isPrimary && (
                            <>
                              {' '}
                              (<strong className="text-emerald-400">{formatPen(t.monthlyPricePen)}/mes</strong>)
                            </>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {t.isPrimary ? (
                            'Dominio raíz sin vencimiento'
                          ) : t.expiresAt ? (
                            <>
                              Vence: <strong className="text-slate-300">{t.expiresAt}</strong>{' '}
                              {t.daysLeft !== null && (
                                <span
                                  className={`font-bold ${
                                    t.daysLeft < 0
                                      ? 'text-rose-400'
                                      : t.daysLeft <= 7
                                        ? 'text-amber-400'
                                        : 'text-emerald-400'
                                  }`}
                                >
                                  (
                                  {t.daysLeft < 0
                                    ? `vencido hace ${Math.abs(t.daysLeft)} días`
                                    : `faltan ${t.daysLeft} días`}
                                  )
                                </span>
                              )}
                            </>
                          ) : (
                            'Sin fecha de vencimiento'
                          )}
                          {t.notes ? ` · ${t.notes}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Live Metrics */}
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <div className="rounded-xl bg-[#0b0f19] border border-gray-800 px-3 py-1.5 text-center">
                        <p className="text-[10px] text-slate-500">Hoy</p>
                        <p className="font-black text-white">{formatPen(t.todaySales)}</p>
                      </div>
                      <div className="rounded-xl bg-[#0b0f19] border border-gray-800 px-3 py-1.5 text-center">
                        <p className="text-[10px] text-slate-500">Mes</p>
                        <p className="font-black text-indigo-300">{formatPen(t.monthSales)}</p>
                      </div>
                      <div className="rounded-xl bg-[#0b0f19] border border-gray-800 px-3 py-1.5 text-center">
                        <p className="text-[10px] text-slate-500">Tickets</p>
                        <p className="font-black text-slate-200">{t.ticketsCount}</p>
                      </div>
                      <div className="rounded-xl bg-[#0b0f19] border border-gray-800 px-3 py-1.5 text-center">
                        <p className="text-[10px] text-slate-500">Carta / Staff</p>
                        <p className="font-black text-slate-200">
                          {t.productsCount} / <Users size={11} className="inline" /> {t.usersCount}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Action Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-gray-800/80">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <a
                        href={adminUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1.5 font-bold text-indigo-300 hover:bg-indigo-500/25"
                      >
                        <ExternalLink size={12} />
                        <span>Admin</span>
                      </a>
                      <a
                        href={waiterUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 font-bold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        <ExternalLink size={12} />
                        <span>Mesero</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          const txt = `Panel Admin (${t.businessName}): ${adminUrl}\nPortal Meseros: ${waiterUrl}\nCódigo Local App Android: ${t.slug}`;
                          void navigator.clipboard.writeText(txt);
                          setCopiedSlugKey(t.slug);
                          setTimeout(() => setCopiedSlugKey(''), 2000);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0b0f19] border border-gray-700 px-2.5 py-1.5 font-semibold text-slate-300 hover:text-white cursor-pointer"
                      >
                        {copiedSlugKey === t.slug ? (
                          <Check size={12} className="text-emerald-400" />
                        ) : (
                          <Copy size={12} />
                        )}
                        <span>{copiedSlugKey === t.slug ? 'Copiados' : 'Copiar links'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {!t.isPrimary && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleExtend30Days(t)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer"
                        >
                          <CalendarPlus size={12} />
                          <span>+30 días</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditSlug(null);
                          setResetPinSlug(resetPinSlug === t.slug ? null : t.slug);
                          setResetPinValue(generatePin4());
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1.5 font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                      >
                        <KeyRound size={12} />
                        <span>Restablecer PIN Admin</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setResetPinSlug(null);
                          if (editSlug === t.slug) {
                            setEditSlug(null);
                          } else {
                            setEditSlug(t.slug);
                            setEditForm({
                              businessName: t.businessName,
                              ownerName: t.ownerName,
                              ownerPhone: t.ownerPhone,
                              planName: t.planName,
                              monthlyPricePen: String(t.monthlyPricePen || 0),
                              expiresAt: t.expiresAt || '',
                              notes: t.notes || '',
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0b0f19] border border-gray-700 px-2.5 py-1.5 font-semibold text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Edit3 size={12} />
                        <span>Editar</span>
                      </button>
                      {!t.isPrimary && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleSuspend(t)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-bold cursor-pointer ${
                              t.status === 'suspended'
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                                : 'bg-rose-500/15 border-rose-500/30 text-rose-300 hover:bg-rose-500/25'
                            }`}
                          >
                            {t.status === 'suspended' ? (
                              <>
                                <PlayCircle size={12} />
                                <span>Reactivar</span>
                              </>
                            ) : (
                              <>
                                <PauseCircle size={12} />
                                <span>Suspender</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(t)}
                            className="rounded-lg bg-[#0b0f19] border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                            title="Eliminar restaurante"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Inline Reset PIN */}
                  {resetPinSlug === t.slug && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-950/30 border border-amber-500/30 p-3 text-xs">
                      <span className="font-bold text-amber-200">
                        Nuevo PIN Admin para {t.businessName}:
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={resetPinValue}
                        onChange={(e) => setResetPinValue(e.target.value.replace(/\D/g, ''))}
                        className="w-28 rounded-lg bg-[#0b0f19] border border-amber-500/40 px-3 py-1.5 font-mono font-black text-amber-200 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setResetPinValue(generatePin4())}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-gray-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
                      >
                        <RefreshCw size={11} />
                        <span>Auto</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || resetPinValue.length < 4}
                        onClick={() => void handleResetAdminPin(t)}
                        className="rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-1.5 text-[11px] font-black text-slate-950 disabled:opacity-50 cursor-pointer"
                      >
                        Guardar nuevo PIN
                      </button>
                    </div>
                  )}

                  {/* Inline Edit */}
                  {editSlug === t.slug && (
                    <div className="rounded-xl bg-[#0b0f19] border border-gray-800 p-3 space-y-2.5 text-xs">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={editForm.businessName}
                          onChange={(e) => setEditForm((f) => ({ ...f, businessName: e.target.value }))}
                          placeholder="Nombre del negocio"
                          className="rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white"
                        />
                        <input
                          type="text"
                          value={editForm.ownerName}
                          onChange={(e) => setEditForm((f) => ({ ...f, ownerName: e.target.value }))}
                          placeholder="Dueño"
                          className="rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white"
                        />
                        <input
                          type="text"
                          value={editForm.ownerPhone}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, ownerPhone: e.target.value.replace(/\D/g, '') }))
                          }
                          placeholder="WhatsApp (519...)"
                          className="rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white tabular-nums"
                        />
                        <input
                          type="text"
                          value={editForm.planName}
                          onChange={(e) => setEditForm((f) => ({ ...f, planName: e.target.value }))}
                          placeholder="Plan"
                          className="rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white"
                        />
                        <input
                          type="number"
                          value={editForm.monthlyPricePen}
                          onChange={(e) => setEditForm((f) => ({ ...f, monthlyPricePen: e.target.value }))}
                          placeholder="Mensualidad S/"
                          className="rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white tabular-nums"
                        />
                        {!t.isPrimary && (
                          <input
                            type="date"
                            value={editForm.expiresAt}
                            onChange={(e) => setEditForm((f) => ({ ...f, expiresAt: e.target.value }))}
                            className="rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editForm.notes}
                          onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                          placeholder="Notas internas..."
                          className="min-w-[200px] flex-1 rounded-lg bg-[#111622] border border-gray-700 px-3 py-1.5 text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setEditSlug(null)}
                          className="rounded-lg border border-gray-700 px-3 py-1.5 font-bold text-slate-300 cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveEdit(t.slug)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 font-bold text-white cursor-pointer"
                        >
                          <Save size={13} />
                          <span>Guardar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredTenants.length === 0 && (
              <div className="rounded-2xl border border-dashed border-gray-700 bg-[#111622] p-8 text-center text-sm text-slate-400">
                No se encontraron restaurantes con ese filtro.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleSavePlatformSettings}
            className="rounded-2xl bg-[#111622] border border-gray-800 p-5 space-y-3"
          >
            <h3 className="text-sm font-black text-white">Marca Proveedora y WhatsApp de Cobranza</h3>
            <p className="text-xs text-slate-400">
              Cuando un restaurante esté suspendido o vencido, verá este nombre y un botón directo a tu WhatsApp para renovar su mensualidad.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Nombre Proveedor</label>
                <input
                  type="text"
                  value={cfgProviderName}
                  onChange={(e) => setCfgProviderName(e.target.value)}
                  className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Tu WhatsApp de Soporte/Pagos
                </label>
                <input
                  type="text"
                  value={cfgSupportWa}
                  onChange={(e) => setCfgSupportWa(e.target.value.replace(/\D/g, ''))}
                  placeholder="51999999999"
                  className="w-full rounded-xl bg-[#0b0f19] border border-gray-700 px-3 py-2 text-xs font-bold text-white tabular-nums outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingCfg}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Save size={14} />
              <span>{savingCfg ? 'Guardando...' : 'Guardar configuración'}</span>
            </button>
          </form>

          <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300">
                <DatabaseBackup size={18} />
                <h3 className="text-sm font-black text-white">Respaldos Automáticos & APK Directo</h3>
              </div>
              <button
                type="button"
                disabled={creatingBackup}
                onClick={() => void handleRunBackupNow()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                <DatabaseBackup size={13} />
                <span>{creatingBackup ? 'Respaldando...' : 'Crear Backup Ahora'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-[#0b0f19] border border-gray-800 p-3 space-y-1">
                <p className="text-[10px] font-bold uppercase text-slate-400">Backups Diarios (retención 30 días)</p>
                <p className="font-bold text-white">
                  {backups.totalCount} {backups.totalCount === 1 ? 'copia guardada' : 'copias guardadas'} (
                  {(backups.totalSizeBytes / 1024).toFixed(1)} KB)
                </p>
                <p className="truncate text-[11px] text-emerald-400">
                  {backups.latest ? `Último: ${backups.latest.filename}` : 'Se generará automáticamente'}
                </p>
              </div>
              <div className="rounded-xl bg-[#0b0f19] border border-gray-800 p-3 space-y-1">
                <p className="text-[10px] font-bold uppercase text-slate-400">Enlace Directo APK Android</p>
                <p className="font-bold text-indigo-300 truncate">{PUBLIC_APK_URL}</p>
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-400">
                    {backups.apkAvailable
                      ? `Listo (${(backups.apkSizeBytes / 1048576).toFixed(1)} MB)`
                      : 'Pendiente de subir'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(PUBLIC_APK_URL);
                      setCopiedApkLink(true);
                      setTimeout(() => setCopiedApkLink(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200 hover:text-white cursor-pointer"
                  >
                    {copiedApkLink ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                    <span>{copiedApkLink ? 'Copiado' : 'Copiar link'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#0b0f19]/80 border border-gray-800 p-3 text-[11px] text-slate-400 space-y-1">
              <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck size={14} />
                Seguridad Centralizada en ATP DEV
              </p>
              <p>
                • La ruta pública <code className="text-slate-300">caja.atpdev.dev/superadmin</code> está desactivada (302 → /).
              </p>
              <p>
                • Gestión multi-local exclusiva por puente interno <code className="text-slate-300">127.0.0.1:3014</code>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

