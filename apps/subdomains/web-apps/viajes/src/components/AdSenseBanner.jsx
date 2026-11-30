import React, { useEffect, useRef } from 'react';
import { Crown } from 'lucide-react';

/**
 * Policy-compliant Google AdSense slot shown ONLY to Free-plan users.
 * Never blocks user actions or forces ad clicks; vanishes completely for Pro users.
 */
export default function AdSenseBanner({ isPro, onUpgrade, compact = false }) {
  // Paused during primary atpdev.dev AdSense account approval (set VITE_ENABLE_ADSENSE=true after approval)
  const adsenseEnabled = import.meta.env.VITE_ENABLE_ADSENSE === 'true';
  const pushedRef = useRef(false);

  useEffect(() => {
    if (isPro || !adsenseEnabled || pushedRef.current) return;
    try {
      if (typeof window !== 'undefined' && Array.isArray(window.adsbygoogle)) {
        window.adsbygoogle.push({});
        pushedRef.current = true;
      }
    } catch {}
  }, [isPro, adsenseEnabled]);

  if (isPro || !adsenseEnabled) return null;

  return (
    <aside
      aria-label="Publicidad"
      className={`rounded-2xl border border-slate-200/90 bg-white/90 overflow-hidden ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
          Publicidad · Plan Gratuito
        </span>
        <button
          type="button"
          onClick={onUpgrade}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A6F32] hover:text-[#141923] transition"
        >
          <Crown size={11} />
          <span>Quitar anuncios con Pro</span>
        </button>
      </div>

      {/* Live Google AdSense Auto-Responsive Unit */}
      <div className="min-h-[68px] flex items-center justify-center rounded-xl bg-[#F7F6F2] border border-dashed border-slate-200/80 overflow-hidden">
        <ins
          className="adsbygoogle block w-full"
          style={{ display: 'block', minHeight: compact ? '60px' : '90px' }}
          data-ad-client="ca-pub-5414009811868137"
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}

