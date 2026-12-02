'use client';

import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import {
  isJobSaved,
  toggleSavedJob,
  SAVED_JOBS_EVENT,
  type SaveJobInput,
} from '@/lib/savedJobs';

interface SaveJobButtonProps {
  job: SaveJobInput;
  variant?: 'icon' | 'button';
  className?: string;
}

export function SaveJobButton({ job, variant = 'button', className = '' }: SaveJobButtonProps) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(isJobSaved(job.slug));
    sync();
    window.addEventListener(SAVED_JOBS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SAVED_JOBS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [job.slug]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleSavedJob(job);
    setSaved(res.saved);
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={saved ? 'Quitar de Mis Postulaciones' : 'Guardar en Mis Postulaciones'}
        title={saved ? 'Guardada en Mis Postulaciones' : 'Guardar en Mis Postulaciones'}
        className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
          saved
            ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-600 dark:text-amber-400'
            : 'bg-slate-100 hover:bg-amber-50 dark:bg-slate-800 dark:hover:bg-amber-950/40 border-slate-200 dark:border-slate-700 text-slate-600 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-400'
        } ${className}`}
      >
        {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`px-3.5 py-2.5 rounded-xl border font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
        saved
          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
          : 'bg-white hover:bg-amber-50 dark:bg-slate-800 dark:hover:bg-amber-950/30 border-slate-200 dark:border-slate-700 text-slate-700 hover:text-amber-700 dark:text-slate-200 dark:hover:text-amber-300'
      } ${className}`}
    >
      {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
      <span>{saved ? 'Guardada ✓' : 'Guardar'}</span>
    </button>
  );
}

