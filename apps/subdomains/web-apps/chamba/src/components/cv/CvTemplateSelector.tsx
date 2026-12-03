'use client';

import React from 'react';
import { Landmark, Briefcase, FileText, Code2, Check } from 'lucide-react';
import { CvTemplateId } from './types';
import { TEMPLATES_META } from './sampleData';

interface Props {
  selectedId: CvTemplateId;
  onSelect: (id: CvTemplateId) => void;
}

const TEMPLATE_ICONS: Record<CvTemplateId, React.ElementType> = {
  'servir-cas': Landmark,
  'modern-executive': Briefcase,
  'minimal-ats': FileText,
  'tech-creative': Code2,
};

export function CvTemplateSelector({ selectedId, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
      {TEMPLATES_META.map((t) => {
        const isSelected = selectedId === t.id;
        const Icon = TEMPLATE_ICONS[t.id];

        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelect(t.id)}
            aria-pressed={isSelected}
            className={`px-3 py-2.5 rounded-xl text-left transition-all flex items-center justify-between gap-2 border cursor-pointer ${
              isSelected
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 dark:border-emerald-500 ring-1 ring-emerald-600/20'
                : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800/70'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <Icon size={15} />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-xs sm:text-[13px] text-slate-900 dark:text-white truncate">
                  {t.name}
                </div>
                <div
                  className={`text-[11px] truncate ${
                    isSelected
                      ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t.tag}
                </div>
              </div>
            </div>

            {isSelected && (
              <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <Check size={12} className="stroke-[3]" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
