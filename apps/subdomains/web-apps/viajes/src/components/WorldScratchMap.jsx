import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { Search, ChevronRight, Globe2, Check } from 'lucide-react';
import { getCountryMeta, resolveAtlasCountryId } from '../data/worldCatalog';
import { normalizeText } from '../data/peruCatalog';

export const WORLD_MAP_WIDTH = 1040;
export const WORLD_MAP_HEIGHT = 540;

export function buildWorldMapGeometry() {
  const geo = feature(countriesAtlas, countriesAtlas.objects.countries);
  const filtered = {
    type: 'FeatureCollection',
    features: geo.features.filter((f) => String(f.id || '').padStart(3, '0') !== '010'),
  };

  const projection = geoNaturalEarth1().fitExtent(
    [
      [18, 16],
      [WORLD_MAP_WIDTH - 18, WORLD_MAP_HEIGHT - 16],
    ],
    filtered
  );
  const pathGen = geoPath().projection(projection);

  return filtered.features.map((f) => {
    const id = resolveAtlasCountryId(f);
    const meta = getCountryMeta(id, f.properties?.name || '');
    const d = pathGen(f);
    const bounds = pathGen.bounds(f);
    const bw = Math.max(1, bounds[1][0] - bounds[0][0]);
    const bh = Math.max(1, bounds[1][1] - bounds[0][1]);
    return { id, scopeKey: `WORLD-${id}`, meta, d, bounds, bw, bh };
  });
}

/**
 * Framed Scratch-Off World Map (176 nations — 100% drill-down enabled into each country's states/regions!).
 */
export default function WorldScratchMap({
  profile,
  countriesState,
  countryProgressById = {},
  photosById,
  photosByScope,
  selectedCountryId,
  onSelectCountry,
  onOpenCountryDetailed,
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const [countrySearch, setCountrySearch] = useState('');
  const countries = useMemo(() => buildWorldMapGeometry(), []);

  const isCountryVisited = (id) => {
    const prog = countryProgressById[id];
    if (prog && (prog.visitedRegions > 0 || prog.totalPhotos > 0)) return true;
    const st = countriesState[id];
    const photos = photosByScope[`WORLD-${id}`] || [];
    return Boolean(st?.visited || photos.length > 0 || (st?.cities || []).length > 0);
  };

  const visitedList = useMemo(
    () => countries.filter((c) => isCountryVisited(c.id)),
    [countries, countriesState, countryProgressById, photosByScope]
  );

  const visitedPct = ((visitedList.length / countries.length) * 100).toFixed(1);
  const hovered = hoveredId ? countries.find((c) => c.id === hoveredId) : null;
  const selectedCountry =
    countries.find((c) => c.id === selectedCountryId) || countries.find((c) => c.id === '604');
  const selectedProg = selectedCountry ? countryProgressById[selectedCountry.id] : null;

  const searchResults = useMemo(() => {
    const q = normalizeText(countrySearch);
    if (!q) return [];
    return countries
      .filter(
        (c) =>
          normalizeText(c.meta.name).includes(q) || normalizeText(c.meta.continent).includes(q)
      )
      .slice(0, 10);
  }, [countries, countrySearch]);

  const popularIds = [
    '604', '643', '032', '152', '170', '076', '484', '840',
    '124', '724', '250', '380', '620', '826', '276', '392',
    '410', '156', '356', '764', '036', '818', '504', '218',
    '068', '858',
  ];
  const trackerIds = Array.from(new Set([...visitedList.map((c) => c.id), ...popularIds])).slice(
    0,
    28
  );

  return (
    <div className="w-full space-y-4">
      {/* Quick Country Search Bar + 1-Click Drill-Down into ANY Selected Country's Detailed States Map */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="Busca cualquiera de los 176 países del mundo..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-[#141923] placeholder:text-slate-400 focus:outline-none focus:border-[#B58A4A] shadow-xs"
          />
          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-30 divide-y divide-slate-100 overflow-hidden max-h-72 overflow-y-auto thin-scroll">
              {searchResults.map((c) => {
                const vis = isCountryVisited(c.id);
                const prog = countryProgressById[c.id];
                return (
                  <div
                    key={c.id}
                    className="px-3.5 py-2 hover:bg-[#F7F6F2] flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCountry(c.id, c.meta);
                        setCountrySearch('');
                      }}
                      className="flex-1 text-left text-xs min-w-0"
                    >
                      <span className="font-semibold text-[#141923]">
                        {c.meta.flag} {c.meta.name}
                      </span>
                      <span className="text-slate-400 font-normal ml-1.5">
                        · {c.meta.regionCount} {c.meta.divisionLabel}
                      </span>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {vis && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {prog?.visitedRegions ? `${prog.visitedRegions}/${c.meta.regionCount}` : '✓'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCountrySearch('');
                          onOpenCountryDetailed(c.id);
                        }}
                        className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-[#141923] text-white hover:bg-slate-800 transition"
                      >
                        Ver estados →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedCountry && (
          <button
            type="button"
            onClick={() => onOpenCountryDetailed(selectedCountry.id)}
            className="px-3.5 py-2 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shrink-0 shadow-xs"
          >
            <span>
              {selectedCountry.meta.flag} Mapa detallado de {selectedCountry.meta.name} (
              {selectedProg?.visitedRegions || 0}/{selectedCountry.meta.regionCount})
            </span>
            <ChevronRight size={14} className="text-[#D4AF6A]" />
          </button>
        )}
      </div>

      {/* Black-Framed Scratch-Off World Wall Map */}
      <div className="gallery-black-frame p-3 sm:p-5 rounded-2xl">
        <div className="obsidian-mat rounded-xl overflow-hidden text-white relative">
          {/* Top Engraved Header inside Frame */}
          <div className="px-5 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Globe2 size={17} className="text-[#D4AF6A]" />
              <span className="font-serif text-base sm:text-lg font-semibold tracking-wide text-white">
                Mapa Mundial de {profile.travelerName || 'Viajes'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span>
                <strong className="text-white">{visitedList.length}</strong> / {countries.length} países
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#F6E2B3] font-bold">
                {visitedPct}% del mundo
              </span>
            </div>
          </div>

          {/* Interactive SVG Globe */}
          <div className="relative">
            <svg
              viewBox={`0 0 ${WORLD_MAP_WIDTH} ${WORLD_MAP_HEIGHT}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Mapa mundial rasca y gana interactivo"
            >
              <defs>
                {countries.map((c) => (
                  <clipPath key={`wc-${c.id}`} id={`world-clip-${c.id}`}>
                    <path d={c.d} />
                  </clipPath>
                ))}
              </defs>

              {countries.map((c) => {
                const st = countriesState[c.id];
                const cPhotos = photosByScope[c.scopeKey] || [];
                const prog = countryProgressById[c.id];
                const cover =
                  (st?.coverPhotoId && photosById[st.coverPhotoId]) ||
                  cPhotos[0] ||
                  prog?.coverPhoto ||
                  null;
                const visited = isCountryVisited(c.id);
                const isSelected = selectedCountryId === c.id;
                const isHovered = hoveredId === c.id;

                const fill = visited
                  ? c.meta.color
                  : isHovered
                    ? '#D8DDE6'
                    : '#A7B0BF';

                return (
                  <g
                    key={c.id}
                    onClick={() => onSelectCountry(c.id, c.meta)}
                    onDoubleClick={() => onOpenCountryDetailed(c.id)}
                    onMouseEnter={() => setHoveredId(c.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer"
                  >
                    <path
                      d={c.d}
                      fill={fill}
                      fillOpacity={visited ? 0.96 : 0.88}
                      stroke={isSelected ? '#FACC15' : visited ? '#F6E2B3' : '#0B0E14'}
                      strokeWidth={isSelected ? 1.8 : visited ? 0.9 : 0.6}
                    />
                    {cover && (
                      <g clipPath={`url(#world-clip-${c.id})`}>
                        <image
                          href={cover.thumbUrl || cover.dataUrl}
                          x={c.bounds[0][0]}
                          y={c.bounds[0][1]}
                          width={c.bw}
                          height={c.bh}
                          preserveAspectRatio="xMidYMid slice"
                        />
                        <path
                          d={c.d}
                          fill="none"
                          stroke={isSelected ? '#FACC15' : 'rgba(255,255,255,0.75)'}
                          strokeWidth={isSelected ? 1.8 : 0.8}
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Hover Floating Label */}
            {hovered && (
              <div className="pointer-events-none absolute top-3 left-3 px-3.5 py-2 rounded-xl bg-[#0B0E14]/92 border border-white/15 backdrop-blur-md text-xs shadow-xl">
                <div className="font-semibold text-white flex items-center gap-1.5 flex-wrap">
                  <span>{hovered.meta.flag}</span>
                  <span>{hovered.meta.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#B58A4A]/25 text-[#F6E2B3] text-[10px]">
                    {hovered.meta.regionCount} {hovered.meta.divisionLabel}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {isCountryVisited(hovered.id)
                    ? `Visitado ✓ (${countryProgressById[hovered.id]?.visitedRegions || 0}/${hovered.meta.regionCount}) · Doble clic para abrir sus estados`
                    : 'Clic para rascar o abrir su mapa por estados'}
                </div>
              </div>
            )}
          </div>

          {/* Scratch-Off Bottom Flag Strip */}
          <div className="px-4 py-3.5 bg-[#07090E] border-t border-white/10">
            <div className="flex flex-wrap gap-1.5">
              {trackerIds.map((id) => {
                const meta = getCountryMeta(id);
                const vis = isCountryVisited(id);
                const sel = selectedCountryId === id;
                const prog = countryProgressById[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectCountry(id, meta)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1 transition ${
                      sel
                        ? 'bg-[#B58A4A] text-white border-[#D4AF6A]'
                        : vis
                          ? 'bg-white/12 text-white border-white/20'
                          : 'bg-white/[0.03] text-slate-400 border-white/[0.06] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{meta.flag}</span>
                    <span>{meta.name}</span>
                    {prog?.visitedRegions > 0 && (
                      <span className="text-[9px] opacity-80">
                        {prog.visitedRegions}/{meta.regionCount}
                      </span>
                    )}
                    {vis && <Check size={10} className="text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
