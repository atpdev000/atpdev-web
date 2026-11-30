import React, { useMemo, useState } from 'react';
import { Camera, Check, Download, Search } from 'lucide-react';
import { normalizeText } from '../data/peruCatalog';

/**
 * Selects the best circles to display in a Story Poster for any country:
 *  - Countries with <= 30 regions (e.g. Peru 25, Brazil 27, Argentina 24, Chile 16, Germany 16): ALL regions!
 *  - Larger countries (e.g. Russia 86, USA 51, Spain 52, Japan 47, UK 232):
 *      - 'story25' mode: puts ALL visited/photo regions first, topped up to 25 for a crisp 5x5 Story!
 *      - 'all' mode: displays every region interactively (with live search).
 */
export function selectStoryRegions(regionsList, regionsState, photosByScope, mode = 'story25') {
  if (!Array.isArray(regionsList)) return [];
  if (regionsList.length <= 30 || mode === 'all') return regionsList;

  const visited = [];
  const rest = [];
  for (const r of regionsList) {
    const st = regionsState[r.scopeKey];
    const hasPhotos = (photosByScope[r.scopeKey] || []).length > 0;
    if (st?.visited || hasPhotos || (st?.visitedDistricts?.length || 0) > 0) {
      visited.push(r);
    } else {
      rest.push(r);
    }
  }
  const limit = Math.max(25, Math.min(visited.length, 35));
  return [...visited, ...rest].slice(0, limit);
}

/**
 * Universal "MI {PAÍS} recorrido" circular Story card for ALL 176 countries.
 */
export default function CountryStoryGrid({
  countryData,
  profile,
  regionsState,
  photosById,
  photosByScope,
  selectedRegionId,
  onSelectRegion,
  onExportStory,
  exporting,
}) {
  const [viewMode, setViewMode] = useState('story25'); // 'story25' | 'all'
  const [search, setSearch] = useState('');

  const regionsList = countryData?.regionsList || [];
  const isLargeCountry = regionsList.length > 30;

  const visitedCount = useMemo(
    () =>
      regionsList.filter((r) => {
        const st = regionsState[r.scopeKey];
        return Boolean(
          st?.visited ||
            (photosByScope[r.scopeKey] || []).length > 0 ||
            (st?.visitedDistricts?.length || 0) > 0
        );
      }).length,
    [regionsList, regionsState, photosByScope]
  );

  const pct = regionsList.length > 0 ? Math.round((visitedCount / regionsList.length) * 100) : 0;

  const displayRegions = useMemo(() => {
    const base = selectStoryRegions(regionsList, regionsState, photosByScope, viewMode);
    const q = normalizeText(search);
    if (!q) return base;
    return regionsList.filter(
      (r) => normalizeText(r.name).includes(q) || normalizeText(r.localName || '').includes(q)
    );
  }, [regionsList, regionsState, photosByScope, viewMode, search]);

  const gridColsClass =
    displayRegions.length <= 9
      ? 'grid-cols-3'
      : displayRegions.length <= 16
        ? 'grid-cols-4'
        : 'grid-cols-5';

  const storyTitle = countryData?.isCuratedPeru
    ? profile.storyTitle || 'MI PERÚ'
    : `MI ${(countryData?.name || '').toUpperCase()}`;

  return (
    <div className="w-full flex flex-col items-center gap-4">
      {/* Mode toggle + search for large countries (Russia 86, USA 51, Spain 52, etc.) */}
      {isLargeCountry && (
        <div className="w-full max-w-[460px] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setViewMode('story25');
                setSearch('');
              }}
              className={`px-3 py-1 rounded-lg transition ${
                viewMode === 'story25'
                  ? 'bg-[#141923] text-white'
                  : 'text-slate-600 hover:text-[#141923]'
              }`}
            >
              Vista Story (25)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-3 py-1 rounded-lg transition ${
                viewMode === 'all'
                  ? 'bg-[#141923] text-white'
                  : 'text-slate-600 hover:text-[#141923]'
              }`}
            >
              Todos ({regionsList.length})
            </button>
          </div>

          <div className="relative flex-1">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (e.target.value.trim()) setViewMode('all');
              }}
              placeholder={`Filtrar ${countryData?.divisionLabel || 'regiones'}...`}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-[#141923] focus:outline-none focus:border-[#B58A4A]"
            />
          </div>
        </div>
      )}

      {/* 9:16 Dark Editorial Story Poster */}
      <div className="w-full max-w-[440px] rounded-[28px] bg-[#07090D] text-white border border-white/10 shadow-2xl px-5 py-7 sm:px-6 sm:py-8 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-56 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #D4AF6A 0%, transparent 70%)' }}
        />

        {/* Mountain Peak Crest + Dynamic Country Title */}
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
          <h2 className="font-serif text-2xl sm:text-[32px] font-semibold tracking-[0.06em] leading-tight text-white">
            {storyTitle}
          </h2>
          <span className="font-script text-3xl sm:text-[34px] text-[#F2E9D8] -mt-1 leading-none">
            recorrido
          </span>
        </div>

        {/* Circular Regions Grid */}
        <div
          className={`relative grid ${gridColsClass} gap-x-2.5 gap-y-4 ${
            viewMode === 'all' && displayRegions.length > 35
              ? 'max-h-[540px] overflow-y-auto thin-scroll pr-1'
              : ''
          }`}
        >
          {displayRegions.map((region) => {
            const st = regionsState[region.scopeKey];
            const regPhotos = photosByScope[region.scopeKey] || [];
            const cover =
              (st?.coverPhotoId && photosById[st.coverPhotoId]) || regPhotos[0] || null;
            const visited = Boolean(
              st?.visited || regPhotos.length > 0 || (st?.visitedDistricts?.length || 0) > 0
            );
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
          <div className="text-slate-300 flex items-center gap-1.5">
            <span>{countryData?.flag}</span>
            <span className="font-script text-lg text-[#F2E9D8]">
              {profile.travelerName || 'Viajero'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white font-semibold">
              {visitedCount}/{regionsList.length} · {pct}%
            </span>
          </div>
        </div>
      </div>

      {/* Export Story Button */}
      <button
        type="button"
        disabled={exporting}
        onClick={() => onExportStory(displayRegions)}
        className="px-5 py-2.5 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-md transition active:scale-95 disabled:opacity-50"
      >
        <Download size={15} className="text-[#D4AF6A]" />
        <span>
          {exporting
            ? 'Generando Story HD...'
            : `Descargar Story de ${countryData?.name || 'País'} (1080 × 1920)`}
        </span>
      </button>
    </div>
  );
}

