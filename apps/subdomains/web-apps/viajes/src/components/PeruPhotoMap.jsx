import React, { useMemo, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { Plane, Camera, Sparkles } from 'lucide-react';
import peruGeo from '../data/peruGeo.json';
import { PERU_REGION_BY_ID } from '../data/peruCatalog';

export const PERU_MAP_WIDTH = 760;
export const PERU_MAP_HEIGHT = 980;

/**
 * Computes exact Mercator projection & SVG paths/bounds for all 25 regions of Peru
 */
export function buildPeruMapGeometry() {
  const projection = geoMercator().fitExtent(
    [
      [54, 42],
      [PERU_MAP_WIDTH - 48, PERU_MAP_HEIGHT - 44],
    ],
    peruGeo
  );
  const pathGen = geoPath().projection(projection);

  return peruGeo.features.map((feature) => {
    const id = feature.properties.id;
    const meta = PERU_REGION_BY_ID[id] || {
      id,
      name: feature.properties.name,
      color: '#147D5C',
      macroRegion: 'Perú',
      tagline: '',
      labelOffset: { dx: 0, dy: 0 },
    };
    const d = pathGen(feature);
    const bounds = pathGen.bounds(feature); // [[x0, y0], [x1, y1]]
    const centroid = pathGen.centroid(feature); // [cx, cy]
    const bw = Math.max(1, bounds[1][0] - bounds[0][0]);
    const bh = Math.max(1, bounds[1][1] - bounds[0][1]);

    return {
      id,
      scopeKey: `PE-${id}`,
      meta,
      d,
      bounds,
      bw,
      bh,
      cx: centroid[0],
      cy: centroid[1],
    };
  });
}

export default function PeruPhotoMap({
  profile,
  regionsState,
  photosById,
  photosByScope,
  selectedRegionId,
  onSelectRegion,
  onEditName,
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const features = useMemo(() => buildPeruMapGeometry(), []);

  const isObsidian = profile.mapSurface === 'obsidian';
  const frameStyle = profile.frameStyle || 'oak';

  const visitedCount = features.filter((f) => {
    const r = regionsState[f.scopeKey];
    const hasPhotos = (photosByScope[f.scopeKey] || []).length > 0;
    return Boolean(r?.visited || hasPhotos);
  }).length;

  const totalDistrictsVisited = features.reduce(
    (sum, f) => sum + (regionsState[f.scopeKey]?.visitedDistricts?.length || 0),
    0
  );

  const totalPeruPhotos = features.reduce(
    (sum, f) => sum + (photosByScope[f.scopeKey]?.length || 0),
    0
  );

  const hoveredFeature = hoveredId ? features.find((f) => f.id === hoveredId) : null;
  const callaoFeature = features.find((f) => f.id === '07');
  const callaoRegion = regionsState['PE-07'];
  const callaoPhotos = photosByScope['PE-07'] || [];
  const callaoCover =
    (callaoRegion?.coverPhotoId && photosById[callaoRegion.coverPhotoId]) || callaoPhotos[0] || null;
  const callaoVisited = Boolean(callaoRegion?.visited || callaoPhotos.length > 0);

  const frameOuterClass =
    frameStyle === 'oak'
      ? 'oak-frame p-3 sm:p-5 rounded-2xl'
      : frameStyle === 'black'
        ? 'gallery-black-frame p-3 sm:p-5 rounded-2xl'
        : 'p-0 rounded-2xl';

  const matClass = isObsidian
    ? 'obsidian-mat text-white rounded-xl'
    : 'paper-mat text-[#141923] rounded-xl';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Museum Framed Map Canvas */}
      <div className={`w-full max-w-[660px] transition-all duration-300 ${frameOuterClass}`}>
        <div className={`relative w-full overflow-hidden ${matClass}`}>
          <svg
            viewBox={`0 0 ${PERU_MAP_WIDTH} ${PERU_MAP_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Mapa fotográfico interactivo de los 25 departamentos del Perú"
          >
            <defs>
              {/* Subtle drop shadow behind the entire silhouette of Peru (like layered wooden relief map!) */}
              <filter id="peru-relief-shadow" x="-8%" y="-8%" width="118%" height="118%">
                <feDropShadow
                  dx="3"
                  dy="8"
                  stdDeviation="9"
                  floodColor={isObsidian ? '#000000' : '#141923'}
                  floodOpacity={isObsidian ? '0.65' : '0.18'}
                />
              </filter>

              {/* Clip paths for all 25 exact geographic shapes */}
              {features.map((f) => (
                <clipPath key={f.id} id={`peru-clip-${f.id}`}>
                  <path d={f.d} />
                </clipPath>
              ))}

              {/* Circular clip path for Callao coastal callout */}
              <clipPath id="callao-callout-clip">
                <circle cx="210" cy="645" r="24" />
              </clipPath>
            </defs>

            {/* Subtle compass / latitude ticks in background */}
            <g opacity={isObsidian ? '0.08' : '0.09'} stroke={isObsidian ? '#ffffff' : '#141923'} strokeWidth="1">
              <line x1="36" y1="26" x2="724" y2="26" />
              <line x1="36" y1="954" x2="724" y2="954" />
              <line x1="36" y1="26" x2="36" y2="954" />
              <line x1="724" y1="26" x2="724" y2="954" />
            </g>

            {/* All 25 Department Polygons with Photo Clipping */}
            <g filter="url(#peru-relief-shadow)">
              {features.map((f) => {
                const region = regionsState[f.scopeKey];
                const regionPhotos = photosByScope[f.scopeKey] || [];
                const coverPhoto =
                  (region?.coverPhotoId && photosById[region.coverPhotoId]) ||
                  regionPhotos[0] ||
                  null;
                const isVisited = Boolean(region?.visited || regionPhotos.length > 0);
                const isSelected = selectedRegionId === f.id;
                const isHovered = hoveredId === f.id;

                // Cover photo zoom & pan inside the exact polygon bounding box
                const crop = region?.coverCrop || { zoom: 1.05, x: 50, y: 50 };
                const zoom = Math.max(1, Math.min(2.5, Number(crop.zoom || 1.05)));
                const imgW = f.bw * zoom;
                const imgH = f.bh * zoom;
                const panX = ((crop.x ?? 50) - 50) / 50; // -1..1
                const panY = ((crop.y ?? 50) - 50) / 50;
                const imgX = f.bounds[0][0] - (imgW - f.bw) * 0.5 - panX * (imgW - f.bw) * 0.5;
                const imgY = f.bounds[0][1] - (imgH - f.bh) * 0.5 - panY * (imgH - f.bh) * 0.5;

                const baseFill = isVisited
                  ? f.meta.color
                  : isObsidian
                    ? isHovered
                      ? '#252E40'
                      : '#1A2130'
                    : isHovered
                      ? '#E0DDD4'
                      : '#ECEAE3';

                const strokeColor = isSelected
                  ? '#B58A4A'
                  : isHovered
                    ? isObsidian
                      ? '#F8FAFC'
                      : '#141923'
                    : coverPhoto
                      ? isObsidian
                        ? 'rgba(255,255,255,0.82)'
                        : 'rgba(255,255,255,0.92)'
                      : isObsidian
                        ? '#2E374B'
                        : '#BBB6AA';

                return (
                  <g
                    key={f.id}
                    onClick={() => onSelectRegion(f.id)}
                    onMouseEnter={() => setHoveredId(f.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer transition-opacity"
                  >
                    {/* Base territory fill */}
                    <path
                      d={f.d}
                      fill={baseFill}
                      stroke="none"
                    />

                    {/* User's own travel photo clipped inside exact geographic boundary! */}
                    {coverPhoto && (
                      <g clipPath={`url(#peru-clip-${f.id})`}>
                        <image
                          href={coverPhoto.thumbUrl || coverPhoto.dataUrl}
                          x={imgX}
                          y={imgY}
                          width={imgW}
                          height={imgH}
                          preserveAspectRatio="xMidYMid slice"
                        />
                        {/* Subtle vignette on hover/selection */}
                        {(isHovered || isSelected) && (
                          <rect
                            x={f.bounds[0][0]}
                            y={f.bounds[0][1]}
                            width={f.bw}
                            height={f.bh}
                            fill={isSelected ? 'rgba(181,138,74,0.18)' : 'rgba(255,255,255,0.12)'}
                          />
                        )}
                      </g>
                    )}

                    {/* Crisp geographic border */}
                    <path
                      d={f.d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isSelected ? 2.8 : isHovered ? 2.1 : coverPhoto ? 1.55 : 1.15}
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </g>

            {/* Department Labels (clean cartographic typography — skipped on tiny Callao which gets its own callout) */}
            <g className="pointer-events-none select-none">
              {features.map((f) => {
                if (f.id === '07') return null; // Callao rendered as dedicated coastal callout
                const region = regionsState[f.scopeKey];
                const regionPhotos = photosByScope[f.scopeKey] || [];
                const hasPhoto = Boolean(
                  (region?.coverPhotoId && photosById[region.coverPhotoId]) || regionPhotos[0]
                );
                const isVisited = Boolean(region?.visited || regionPhotos.length > 0);
                const lx = f.cx + (f.meta.labelOffset?.dx || 0);
                const ly = f.cy + (f.meta.labelOffset?.dy || 0);
                const isSmall = f.bw < 65 || f.bh < 45;
                const fontSize = f.id === '16' ? 14 : isSmall ? 8.5 : 10.5;

                // On photo-filled regions, keep label subtle with crisp dark pill/halo so the photo stays the hero!
                const textColor = hasPhoto
                  ? '#FFFFFF'
                  : isVisited
                    ? '#FFFFFF'
                    : isObsidian
                      ? '#94A3B8'
                      : '#4B5260';

                return (
                  <text
                    key={`lbl-${f.id}`}
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={fontSize}
                    fontWeight={hasPhoto || isVisited ? '700' : '600'}
                    letterSpacing="0.06em"
                    fill={textColor}
                    stroke={hasPhoto ? 'rgba(12,15,20,0.75)' : 'none'}
                    strokeWidth={hasPhoto ? '3' : '0'}
                    paintOrder="stroke"
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {f.meta.name.toUpperCase()}
                  </text>
                );
              })}
            </g>

            {/* Callao Interactive Coastal Callout Circle (since Callao is tiny next to Lima) */}
            {callaoFeature && (
              <g
                onClick={() => onSelectRegion('07')}
                onMouseEnter={() => setHoveredId('07')}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                <line
                  x1="234"
                  y1="645"
                  x2={callaoFeature.cx}
                  y2={callaoFeature.cy}
                  stroke={selectedRegionId === '07' ? '#B58A4A' : isObsidian ? '#64748B' : '#94A3B8'}
                  strokeWidth="1.3"
                  strokeDasharray="3,3"
                />
                <circle
                  cx="210"
                  cy="645"
                  r="24"
                  fill={callaoVisited ? PERU_REGION_BY_ID['07'].color : isObsidian ? '#1A2130' : '#ECEAE3'}
                  stroke={selectedRegionId === '07' ? '#B58A4A' : isObsidian ? '#475569' : '#9CA3AF'}
                  strokeWidth={selectedRegionId === '07' ? '2.8' : '1.4'}
                />
                {callaoCover && (
                  <image
                    href={callaoCover.thumbUrl || callaoCover.dataUrl}
                    x="186"
                    y="621"
                    width="48"
                    height="48"
                    preserveAspectRatio="xMidYMid slice"
                    clipPath="url(#callao-callout-clip)"
                  />
                )}
                <circle
                  cx="210"
                  cy="645"
                  r="24"
                  fill="none"
                  stroke={selectedRegionId === '07' ? '#B58A4A' : callaoCover ? '#FFFFFF' : 'transparent'}
                  strokeWidth={selectedRegionId === '07' ? '2.8' : '1.6'}
                />
                <text
                  x="210"
                  y="682"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fill={isObsidian ? '#CBD5E1' : '#334155'}
                >
                  CALLAO
                </text>
              </g>
            )}

            {/* Signature Engraved Stamp (Bottom-Left — exact tribute to "Los viajes de Lucero") */}
            <g
              transform="translate(152, 825)"
              onClick={onEditName}
              className="cursor-pointer group"
            >
              <circle
                cx="0"
                cy="0"
                r="78"
                fill="none"
                stroke={isObsidian ? 'rgba(255,255,255,0.28)' : 'rgba(20,25,35,0.26)'}
                strokeWidth="1.5"
                strokeDasharray="175 18 175 18"
              />
              {/* Tiny airplane ornament at top-left of badge */}
              <g
                transform="translate(-44, -44) rotate(28)"
                fill={isObsidian ? '#E2E8F0' : '#141923'}
              >
                <path d="M2 8 L10 6 L13 0 L15 0 L14 6 L20 5 L21 3 L23 3 L22 7 L23 11 L21 11 L20 9 L14 8 L15 14 L13 14 L10 8 L2 8 Z" transform="scale(0.9)" />
              </g>

              <text
                x="0"
                y="-18"
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                letterSpacing="0.14em"
                fill={isObsidian ? '#E2E8F0' : '#141923'}
                style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
              >
                {(profile.mapPrefix || 'LOS VIAJES DE').toUpperCase()}
              </text>

              <text
                x="0"
                y="24"
                textAnchor="middle"
                fontSize="44"
                fontWeight="700"
                fill={isObsidian ? '#FFFFFF' : '#141923'}
                style={{ fontFamily: 'Caveat, cursive' }}
              >
                {profile.travelerName || 'Tu Nombre'}
              </text>

              <text
                x="0"
                y="54"
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.18em"
                fill={isObsidian ? '#94A3B8' : '#64748B'}
              >
                PERÚ • {Math.round((visitedCount / 25) * 100)}%
              </text>
            </g>

            {/* Clean Progress Legend Bottom-Right */}
            <g transform="translate(595, 922)" textAnchor="middle">
              <text
                x="0"
                y="-6"
                fontSize="11"
                fontWeight="700"
                letterSpacing="0.08em"
                fill={isObsidian ? '#CBD5E1' : '#334155'}
              >
                {visitedCount} / 25 REGIONES
              </text>
              <text
                x="0"
                y="11"
                fontSize="9.5"
                fontWeight="500"
                fill={isObsidian ? '#64748B' : '#64748B'}
              >
                {totalDistrictsVisited} distritos · {totalPeruPhotos} fotos
              </text>
            </g>
          </svg>

          {/* Subtle Hover Info Pill */}
          {hoveredFeature && (
            <div
              className={`pointer-events-none absolute top-3 left-3 px-3.5 py-2 rounded-xl border backdrop-blur-md shadow-lg transition-all ${
                isObsidian
                  ? 'bg-[#0C0F14]/90 border-white/15 text-white'
                  : 'bg-white/92 border-slate-200 text-[#141923]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: hoveredFeature.meta.color }}
                />
                <span className="font-serif font-semibold text-sm">{hoveredFeature.meta.name}</span>
                <span className="text-[11px] opacity-65">({hoveredFeature.meta.macroRegion})</span>
              </div>
              <div className="text-[11px] opacity-75 mt-0.5 flex items-center gap-2">
                <span>{(photosByScope[hoveredFeature.scopeKey] || []).length} fotos</span>
                <span>•</span>
                <span>{(regionsState[hoveredFeature.scopeKey]?.visitedDistricts || []).length} distritos</span>
              </div>
            </div>
          )}

          {/* First-time gentle call-to-action if 0 regions visited */}
          {visitedCount === 0 && (
            <div className="pointer-events-none absolute bottom-4 right-4 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#141923] text-white text-xs font-medium shadow-lg">
              <Camera size={13} className="text-[#D4AF6A]" />
              <span>Toca cualquier departamento para poner tu foto</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

