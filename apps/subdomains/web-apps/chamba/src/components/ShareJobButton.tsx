'use client';

import { useState } from 'react';
import { Share2, Check } from 'lucide-react';

interface ShareJobButtonProps {
  slug: string;
  title: string;
  entityName: string;
  salaryText?: string;
}

export function ShareJobButton({
  slug,
  title,
  entityName,
  salaryText,
}: ShareJobButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://convocatoriaspe.com';
    const url = `${origin}/empleos/${slug}`;
    const salaryPart =
      salaryText && !/seg[uú]n|convenir|definir/i.test(salaryText)
        ? ` · ${salaryText}`
        : '';
    const shareText = `${title} — ${entityName}${salaryPart}\nPostula gratis en ConvocatoriasPE:`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${title} — ${entityName}`,
          text: shareText,
          url,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`py-2.5 px-3.5 rounded-xl border font-semibold text-xs transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
        copied
          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
          : 'bg-white hover:bg-slate-50 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border-slate-200 dark:border-white/10 text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white'
      }`}
      title="Compartir convocatoria por WhatsApp o copiar enlace"
      aria-label={`Compartir convocatoria ${title}`}
    >
      {copied ? <Check size={14} /> : <Share2 size={14} />}
      <span>{copied ? 'Copiado' : 'Compartir'}</span>
    </button>
  );
}
