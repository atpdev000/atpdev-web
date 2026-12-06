export type ApplicationStatus =
  | 'guardado'
  | 'preparando'
  | 'postulado'
  | 'entrevista'
  | 'descartado';

export interface CasChecklist {
  bases: boolean;
  anexos: boolean;
  cvPdf: boolean;
  enviado: boolean;
}

export interface SavedJobItem {
  slug: string;
  title: string;
  entity_name: string;
  entity_logo?: string;
  region: string;
  sector_type: string;
  salary_text: string;
  end_date: string;
  apply_url?: string;
  bases_pdf_url?: string;
  savedAt: string;
  status: ApplicationStatus;
  checklist: CasChecklist;
  notes?: string;
}

export type SaveJobInput = Omit<SavedJobItem, 'savedAt' | 'status' | 'checklist' | 'notes'>;

const STORAGE_KEY = 'chamba_saved_jobs_v1';
export const SAVED_JOBS_EVENT = 'chamba-saved-jobs-changed';

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; badgeClass: string }
> = {
  guardado: {
    label: 'Guardado',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  },
  preparando: {
    label: 'Preparando CV',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  postulado: {
    label: 'Postulado',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  entrevista: {
    label: 'En Entrevista',
    badgeClass:
      'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800',
  },
  descartado: {
    label: 'Descartado',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
};

export function getSavedJobs(): SavedJobItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedJobs(items: SavedJobItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(SAVED_JOBS_EVENT, { detail: { count: items.length } }));
  } catch {}
}

export function isJobSaved(slug: string): boolean {
  return getSavedJobs().some((j) => j.slug === slug);
}

export function toggleSavedJob(input: SaveJobInput): { saved: boolean; items: SavedJobItem[] } {
  const current = getSavedJobs();
  const exists = current.some((j) => j.slug === input.slug);
  let next: SavedJobItem[];
  if (exists) {
    next = current.filter((j) => j.slug !== input.slug);
  } else {
    next = [
      {
        ...input,
        savedAt: new Date().toISOString(),
        status: 'guardado',
        checklist: {
          bases: false,
          anexos: false,
          cvPdf: false,
          enviado: false,
        },
        notes: '',
      },
      ...current,
    ];
  }
  writeSavedJobs(next);
  return { saved: !exists, items: next };
}

export function removeSavedJob(slug: string): SavedJobItem[] {
  const next = getSavedJobs().filter((j) => j.slug !== slug);
  writeSavedJobs(next);
  return next;
}

export function updateSavedJob(
  slug: string,
  patch: Partial<Pick<SavedJobItem, 'status' | 'checklist' | 'notes'>>
): SavedJobItem[] {
  const next = getSavedJobs().map((item) => {
    if (item.slug !== slug) return item;
    const mergedChecklist = patch.checklist
      ? { ...item.checklist, ...patch.checklist }
      : item.checklist;

    // Si marca "enviado" en checklist y seguía en guardado/preparando, promover automáticamente a "postulado"
    let nextStatus = patch.status ?? item.status;
    if (patch.checklist?.enviado && (nextStatus === 'guardado' || nextStatus === 'preparando')) {
      nextStatus = 'postulado';
    }
    return {
      ...item,
      ...patch,
      status: nextStatus,
      checklist: mergedChecklist,
    };
  });
  writeSavedJobs(next);
  return next;
}

export function getDaysRemaining(endDate?: string): number | null {
  if (!endDate) return null;
  const clean = endDate.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const [y, m, d] = clean.split('-').map(Number);
  const endMs = new Date(y, m - 1, d, 23, 59, 59).getTime();
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.floor((endMs - todayStart) / 86400000);
}

export function buildGoogleCalendarReminderUrl(item: {
  slug: string;
  title: string;
  entity_name: string;
  end_date?: string;
  salary_text?: string;
}): string {
  const cleanDate = (item.end_date || '').trim().slice(0, 10);
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(cleanDate)
    ? new Date(`${cleanDate}T14:00:00Z`) // 9:00 AM Perú
    : new Date(Date.now() + 86400000);

  // Recordatorio 1 día antes si todavía falta más de 1 día
  const reminderDate =
    baseDate.getTime() - Date.now() > 86400000 * 1.5
      ? new Date(baseDate.getTime() - 86400000)
      : baseDate;

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatGCal = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;

  const startStr = formatGCal(reminderDate);
  const endStr = formatGCal(new Date(reminderDate.getTime() + 3600000));

  const title = `Postular: ${item.title.slice(0, 80)} (${item.entity_name})`;
  const details = [
    `Convocatoria: ${item.title}`,
    `Entidad: ${item.entity_name}`,
    item.salary_text ? `Remuneración: ${item.salary_text}` : '',
    item.end_date ? `Fecha límite oficial: ${item.end_date}` : '',
    `Ver bases y postular en Convocatorias Perú: https://convocatoriaspe.com/empleos/${item.slug}`,
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startStr}/${endStr}`,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

