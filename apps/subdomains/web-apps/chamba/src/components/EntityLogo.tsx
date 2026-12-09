'use client';

import React, { useState, useEffect, useRef } from 'react';

interface EntityLogoProps {
  entityName: string;
  logoUrl?: string;
  candidates?: string[];
  size?: 'sm' | 'md' | 'lg' | 'banner';
  priority?: boolean;
}

export function EntityLogo({
  entityName,
  logoUrl,
  candidates: preResolvedCandidates,
  size = 'banner',
  priority = false,
}: EntityLogoProps) {
  const [attemptIdx, setAttemptIdx] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Use server-resolved candidate list when available; fall back cleanly to safe logoUrl
  const candidates: string[] =
    preResolvedCandidates && preResolvedCandidates.length > 0
      ? preResolvedCandidates
      : logoUrl &&
        !logoUrl.includes('convocatoriasdetrabajo.com') &&
        !logoUrl.includes('portaltrabajos.pe') &&
        !logoUrl.includes('blogspot.com')
      ? [logoUrl]
      : [];

  const candidatesKey = candidates.join('|');

  useEffect(() => {
    setAttemptIdx(0);
  }, [entityName, candidatesKey]);

  const imageSrc = attemptIdx < candidates.length ? candidates[attemptIdx] : null;

  // Catch images that already failed before hydration
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0 && imageSrc) {
      setAttemptIdx((prev) => prev + 1);
    }
  }, [imageSrc]);

  const handleImgError = () => {
    setAttemptIdx((prev) => prev + 1);
  };

  const isBanner = size === 'banner';
  const sizeClasses = {
    sm: 'w-11 h-11 rounded-xl p-1.5 shrink-0',
    md: 'w-14 h-14 rounded-xl p-1.5 shrink-0',
    lg: 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-2.5 shrink-0',
    banner: 'w-full h-24 sm:h-28 rounded-xl p-3',
  }[size];

  const loadingMode = priority ? 'eager' : 'lazy';
  const fetchPriorityMode = priority ? 'high' : 'low';

  if (imageSrc) {
    return (
      <div className={`${sizeClasses} bg-white flex items-center justify-center border border-slate-200 dark:border-slate-700/80 relative overflow-hidden transition-colors`}>
        <img
          ref={imgRef}
          src={imageSrc}
          alt={entityName}
          width={isBanner ? 200 : 96}
          height={isBanner ? 80 : 96}
          loading={loadingMode}
          decoding="async"
          fetchPriority={fetchPriorityMode}
          className={`${isBanner ? 'max-h-20 max-w-[85%]' : 'w-full h-full'} object-contain`}
          onError={handleImgError}
        />
      </div>
    );
  }

  const isMuni = /MUNICIPALIDAD/i.test(entityName);
  const isGore = /GOBIERNO REGIONAL|GORE/i.test(entityName);
  const isUniv = /UNIVERSIDAD/i.test(entityName);
  const entityBadge = isMuni ? 'Gobierno Local' : isGore ? 'Gobierno Regional' : isUniv ? 'Universidad Pública' : 'Entidad Pública';

  if (!isBanner) {
    return (
      <div className={`${sizeClasses} bg-white flex items-center justify-center border border-slate-200 dark:border-slate-700/80 relative overflow-hidden shrink-0`}>
        <img
          src="/logos/escudo-nacional-peru.svg"
          alt="Escudo Nacional del Perú"
          width={96}
          height={96}
          loading={loadingMode}
          decoding="async"
          fetchPriority={fetchPriorityMode}
          className="w-full h-full object-contain p-0.5"
        />
      </div>
    );
  }

  return (
    <div className="w-full h-24 sm:h-28 rounded-xl bg-slate-50 dark:bg-slate-900/80 p-3.5 flex items-center gap-3.5 border border-slate-200 dark:border-slate-800 relative overflow-hidden">
      <div className="w-12 h-12 shrink-0 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center">
        <img
          src="/logos/escudo-nacional-peru.svg"
          alt="Escudo Nacional del Perú"
          width={48}
          height={48}
          loading={loadingMode}
          decoding="async"
          className="w-full h-full object-contain"
        />
      </div>

      <div className="min-w-0">
        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 block">
          {entityBadge}
        </span>
        <span className="text-xs sm:text-sm font-bold font-display text-slate-900 dark:text-white block leading-snug line-clamp-2 mt-0.5">
          {entityName}
        </span>
      </div>
    </div>
  );
}
