'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  MapPin,
  Search,
  Trash2,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  getSavedJobs,
  removeSavedJob,
  updateSavedJob,
  getDaysRemaining,
  buildGoogleCalendarReminderUrl,
  STATUS_META,
  SAVED_JOBS_EVENT,
  type ApplicationStatus,
  type CasChecklist,
  type SavedJobItem,
} from '@/lib/savedJobs';

const CHECKLIST_LABELS: { key: keyof CasChecklist; label: string }[] = [
  { key: 'bases', label: 'Descargar y leer Bases oficiales' },
  { key: 'anexos', label: 'Llenar Anexos y Declaraciones Juradas' },
  { key: 'cvPdf', label: 'Armar CV documentado en PDF foliado' },
  { key: 'enviado', label: 'Enviar postulación en portal oficial' },
];

export function MisPostulacionesClient() {
  const [items, setItems] = useState<SavedJobItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | ApplicationStatus>('all');

  useEffect(() => {
    const sync = () => setItems(getSavedJobs());
    sync();
    setMounted(true);
    window.addEventListener(SAVED_JOBS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SAVED_JOBS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const stats = useMemo(() => {
    let urgent = 0;
    let preparing = 0;
    let applied = 0;
    for (const j of items) {
      const days = getDaysRemaining(j.end_date);
      if (days !== null && days >= 0 && days <= 3 && j.status !== 'postulado' && j.status !== 'descartado') {
        urgent++;
      }
      if (j.status === 'preparando') preparing++;
      if (j.status === 'postulado' || j.status === 'entrevista') applied++;
    }
    return { total: items.length, urgent, preparing, applied };
  }, [items]);

  const filtered = useMemo(() => {
    if (filterStatus === 'all') return items;
    return items.filter((i) => i.status === filterStatus);
  }, [items, filterStatus]);

  const handleToggleChecklist = (slug: string, key: keyof CasChecklist, current: CasChecklist) => {
    setItems(updateSavedJob(slug, { checklist: { ...current, [key]: !current[key] } }));
  };

  const handleStatusChange = (slug: string, status: ApplicationStatus) => {
    setItems(updateSavedJob(slug, { status }));
  };

  const handleNotesChange = (slug: string, notes: string) => {
    setItems(updateSavedJob(slug, { notes }));
  };

  const handleRemove = (slug: string) => {
    setItems(removeSavedJob(slug));
  };

  if (!mounted) {
    return (
      <div className="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
        Cargando tu tablero de postulaciones...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Guardadas</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.total}</p>
        </div>
        <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20">
          <span className="text-[11px] font-mono uppercase text-amber-700 dark:text-amber-400">Cierran Pronto (≤3d)</span>
          <p className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1">{stats.urgent}</p>
        </div>
        <div className="p-4 rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/50 dark:bg-sky-950/20">
          <span className="text-[11px] font-mono uppercase text-sky-700 dark:text-sky-400">Preparando CV</span>
          <p className="text-2xl font-black text-sky-700 dark:text-sky-300 mt-1">{stats.preparing}</p>
        </div>
        <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20">
          <span className="text-[11px] font-mono uppercase text-emerald-700 dark:text-emerald-400">Postuladas / Entrevista</span>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">{stats.applied}</p>
        </div>
      </div>

      {/* Filter Bar */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              filterStatus === 'all'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
            }`}
          >
            Todas ({items.length})
          </button>
          {(Object.keys(STATUS_META) as ApplicationStatus[]).map((st) => {
            const count = items.filter((i) => i.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  filterStatus === st
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
                }`}
              >
                {STATUS_META[st].label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="p-10 sm:p-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Bookmark size={26} />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Aún no has guardado ninguna convocatoria
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Pulsa el botón <strong>Guardar</strong> en cualquier plaza para controlar tu checklist de documentos CAS, fechas límite y recordatorios de Google Calendar sin crear cuentas.
            </p>
          </div>
          <Link
            href="/empleos"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition-colors shadow-xs"
          >
            <Search size={15} />
            <span>Explorar Convocatorias Vigentes</span>
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
          No tienes convocatorias en el estado <strong>{STATUS_META[filterStatus as ApplicationStatus]?.label}</strong>.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const daysLeft = getDaysRemaining(item.end_date);
            const doneSteps = CHECKLIST_LABELS.filter((c) => item.checklist?.[c.key]).length;
            const progressPct = Math.round((doneSteps / CHECKLIST_LABELS.length) * 100);
            const calendarUrl = buildGoogleCalendarReminderUrl(item);

            return (
              <div
                key={item.slug}
                className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 truncate max-w-md">
                        {item.entity_name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                        {item.sector_type}
                      </span>
                      {daysLeft !== null && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border ${
                            daysLeft < 0
                              ? 'bg-slate-100 text-slate-500 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                              : daysLeft <= 2
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                          }`}
                        >
                          {daysLeft < 0 ? (
                            <>
                              <Clock size={11} />
                              <span>Plazo finalizado ({item.end_date})</span>
                            </>
                          ) : daysLeft === 0 ? (
                            <>
                              <AlertTriangle size={11} />
                              <span>¡Cierra HOY! ({item.end_date})</span>
                            </>
                          ) : (
                            <>
                              <Clock size={11} />
                              <span>Quedan {daysLeft} día{daysLeft > 1 ? 's' : ''} ({item.end_date})</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/empleos/${item.slug}`}
                      className="block text-base sm:text-lg font-extrabold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      {item.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} className="text-emerald-600 dark:text-emerald-400" />
                        {item.region}
                      </span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {item.salary_text}
                      </span>
                    </div>
                  </div>

                  {/* Status selector & delete */}
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label="Cambiar estado de postulación"
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.slug, e.target.value as ApplicationStatus)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer focus:outline-none ${STATUS_META[item.status].badgeClass}`}
                    >
                      {(Object.keys(STATUS_META) as ApplicationStatus[]).map((st) => (
                        <option key={st} value={st} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.slug)}
                      title="Quitar de Mis Postulaciones"
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-300 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* CAS Checklist */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Checklist de Expediente CAS</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {doneSteps}/{CHECKLIST_LABELS.length} ({progressPct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {CHECKLIST_LABELS.map((step) => {
                      const checked = Boolean(item.checklist?.[step.key]);
                      return (
                        <label
                          key={step.key}
                          className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200 line-through'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleChecklist(item.slug, step.key, item.checklist)}
                            className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                          />
                          <span>{step.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Personal notes + Quick Actions */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-1">
                  <input
                    type="text"
                    value={item.notes || ''}
                    onChange={(e) => handleNotesChange(item.slug, e.target.value)}
                    placeholder="Añade una nota rápida (ej. falta constancia de colegiatura, código plaza CAS 04...)"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={calendarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-900/50 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <CalendarPlus size={14} />
                      <span>Google Calendar</span>
                    </a>
                    <Link
                      href={`/empleos/${item.slug}#evaluar-cv-plaza`}
                      className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <FileCheck2 size={14} />
                      <span>Evaluar CV</span>
                    </Link>
                    <Link
                      href={`/simulador-entrevista-ia?puesto=${encodeURIComponent(item.title)}&entidad=${encodeURIComponent(item.entity_name)}`}
                      className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <UserCheck size={14} />
                      <span>Entrevista IA</span>
                    </Link>
                    <Link
                      href={`/empleos/${item.slug}`}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <span>Ver Ficha</span>
                      <ExternalLink size={12} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

