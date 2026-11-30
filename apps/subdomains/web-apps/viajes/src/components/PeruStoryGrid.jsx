import React from 'react';
import { Camera, Check, Download } from 'lucide-react';
import { PERU_REGIONS } from '../data/peruCatalog';

/**
 * "MI PERÚ recorrido" — 5×5 circular photo grid inspired by viral travel Story cards.
 * Every circle is interactive: tap any region to upload photos or mark as visited.
 */
export default function PeruStoryGrid({
  profile,
  regionsState,
  photosById,
  photosByScope,
  selectedRegionId,
  onSelectRegion,
  onExportStory,
  exporting,
}) {
  const visitedCount = PERU_REGIONS.filter((r) => {
    const key = `PE-${r.id}`;
    return Boolean(regionsState[key]?.visited || (photosByScope[key] || []).length > 0);
  }).length;

  const pct = Math.round((visitedCount / PERU_REGIONS.length) * 100);

  return (
    <div className="w-full flex flex-col items-center gap-4">
      {/* 9:16 Dark Editorial Story Poster */}
      <div className="w-full max-w-[440px] rounded-[28px] bg-[#07090D] text-white border border-white/10 shadow-2xl px-5 py-7 sm:px-6 sm:py-8 relative overflow-hidden">
        {/* Subtle top radial light */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-56 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #D4AF6A 0%, transparent 70%)' }}
        />

        {/* Mountain Peak Crest + Title ("MI PERÚ recorrido") */}
        <div className="relative flex flex-col items-center text-center mb-6">
          <svg
            viewBox="0 0 120 42"
            className="w-20 h-8 text-white/90 mb-1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M 8 36 L 34 14 L 48 26 L 64 7 L 86 27 L 96 18 L 112 36" />
            <path d="M 55 18 L 64 21 L 73 16" strokeWidth="1.6" opacity="0.7" />
          </svg>
          <h2 className="font-serif text-3xl sm:text-[34px] font-semibold tracking-[0.08em] leading-none text-white">
            {profile.storyTitle || 'MI PERÚ'}
          </h2>
          <span className="font-script text-3xl sm:text-[34px] text-[#F2E9D8] -mt-1.5 leading-none">
            recorrido
          </span>
        </div>

        {/* 5×5 Circular Regions Grid (all 25 regions of Peru!) */}
        <div className="relative grid grid-cols-5 gap-x-2.5 gap-y-4">
          {PERU_REGIONS.map((region) => {
            const key = `PE-${region.id}`;
            const st = regionsState[key];
            const regPhotos = photosByScope[key] || [];
            const cover = (st?.coverPhotoId && photosById[st.coverPhotoId]) || regPhotos[0] || null;
            const visited = Boolean(st?.visited || regPhotos.length > 0);
            const isSelected = selectedRegionId === region.id;

            return (
              <button
                key={region.id}
                type="button"
                onClick={() => onSelectRegion(region.id)}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div
                  className={`relative w-full aspect-square rounded-full overflow-hidden transition-transform duration-200 group-hover:scale-105 ${
                    isSelected
                      ? 'ring-2 ring-[#D4AF6A] ring-offset-2 ring-offset-[#07090D]'
                      : visited
                        ? 'ring-[1.5px] ring-white/60 shadow-lg shadow-black/60'
                        : 'ring-1 ring-white/15 bg-white/[0.04]'
                  }`}
                >
                  {cover ? (
                    <img
                      src={cover.thumbUrl || cover.dataUrl}
                      alt={region.name}
                      className="w-full h-full object-cover"
                    />
                  ) : visited ? (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center p-1"
                      style={{
                        background: `linear-gradient(145deg, ${region.color} 0%, #111827 100%)`,
                      }}
                    >
                      <Check size={16} className="text-white" />
                    </div>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/25 group-hover:text-white/60 transition">
                      <Camera size={15} />
                    </div>
                  )}

                  {/* Subtle photo count dot if multiple memories */}
                  {regPhotos.length > 1 && (
                    <span className="absolute bottom-0.5 right-1 px-1 rounded-full bg-black/75 text-[8px] font-bold text-white">
                      {regPhotos.length}
                    </span>
                  )}
                </div>

                <span
                  className={`mt-1.5 text-[10px] leading-tight line-clamp-2 ${
                    visited ? 'text-white font-semibold' : 'text-slate-400 font-medium'
                  }`}
                >
                  {region.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom Story Footer Badge */}
        <div className="relative mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px]">
          <div className="text-slate-300">
            <span className="font-script text-lg text-[#F2E9D8] mr-1.5">
              {profile.travelerName || 'Viajero'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white font-semibold">
              {visitedCount}/25 · {pct}%
            </span>
          </div>
        </div>
      </div>

      {/* Action Bar underneath Story Preview */}
      <button
        type="button"
        disabled={exporting}
        onClick={onExportStory}
        className="px-5 py-2.5 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-md transition active:scale-95 disabled:opacity-50"
      >
        <Download size={15} className="text-[#D4AF6A]" />
        <span>{exporting ? 'Generando Story HD...' : 'Descargar Story HD (1080 × 1920)'}</span>
      </button>
    </div>
  );
}

