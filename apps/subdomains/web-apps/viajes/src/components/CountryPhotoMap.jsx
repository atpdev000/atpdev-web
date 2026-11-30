import React, { useMemo, useState } from 'react';
import {
  geoAlbersUsa,
  geoAzimuthalEqualArea,
  geoConicEqualArea,
  geoMercator,
  geoPath,
} from 'd3-geo';
import { Camera, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { getRegionScopeKey } from '../data/worldCatalog';

/**
 * Builds the exact d3-geo projection configured for a country's ADM1 bundle.
 * Supports Albers USA (50 states + AK/HI insets), Conic Equal-Area rotated for Russia/Canada/Nordics,
 * Azimuthal Equal-Area for Greenland, and center-rotated Mercator for all other countries.
 */
export function createCountryProjection(projCfg = { type: 'mercator', rotate: [0, 0] }) {
  if (projCfg.type === 'albersUsa') {
    return geoAlbersUsa();
  }
  if (projCfg.type === 'conicEqualArea') {
    return geoConicEqualArea()
      .rotate(projCfg.rotate || [0, 0])
      .parallels(projCfg.parallels || [30, 60]);
  }
  if (projCfg.type === 'azimuthalEqualArea') {
    return geoAzimuthalEqualArea().rotate(projCfg.rotate || [0, 0]);
  }
  return geoMercator().rotate(projCfg.rotate || [0, 0]);
}

/**
 * Computes exact projected SVG paths, bounding boxes, centroids, and canvas size
 * for ALL administrative regions of ANY country in the world.
 * Shared between the live interactive SVG map and the HD Canvas PNG exporter.
 */
export function buildCountryMapGeometry(countryData) {
  if (!countryData || !Array.isArray(countryData.features) || countryData.features.length === 0) {
    return { width: 860, height: 820, footerH: 0, features: [] };
  }

  const isPeru = Boolean(countryData.isCuratedPeru);
  const width = countryData.canvas?.width || (isPeru ? 760 : 860);
  const baseHeight = countryData.canvas?.height || (isPeru ? 980 : 820);
  // Non-Peru countries get a clean engraved gallery footer band inside the mat so wide/square shapes never collide with the traveler stamp!
  const footerH = isPeru ? 0 : 126;
  const height = baseHeight + footerH;

  const padX = isPeru ? 52 : 48;
  const padTop = isPeru ? 42 : 42;
  const padBottom = isPeru ? 44 : footerH + 30;

  const fc = { type: 'FeatureCollection', features: countryData.features };
  const projection = createCountryProjection(countryData.projection);
  projection.fitExtent(
    [
      [padX, padTop],
      [width - padX, height - padBottom],
    ],
    fc
  );
  const pathGen = geoPath().projection(projection);

  const features = countryData.features
    .map((feature) => {
      const props = feature.properties || {};
      const id = String(props.id || '');
      const scopeKey = getRegionScopeKey(countryData.iso2, id);
      const d = pathGen(feature);
      if (!d) return null;
      const bounds = pathGen.bounds(feature);
      const centroid = pathGen.centroid(feature);
      const bw = Math.max(1, bounds[1][0] - bounds[0][0]);
      const bh = Math.max(1, bounds[1][1] - bounds[0][1]);
      const cx = Number.isFinite(centroid[0]) ? centroid[0] : (bounds[0][0] + bounds[1][0]) / 2;
      const cy = Number.isFinite(centroid[1]) ? centroid[1] : (bounds[0][1] + bounds[1][1]) / 2;

      return {
        id,
        scopeKey,
        meta: {
          id,
          name: props.name || id,
          localName: props.localName || '',
          type: props.type || '',
          macroRegion: props.macroRegion || countryData.name,
          capital: props.capital || '',
          tagline: props.tagline || '',
          color: props.color || '#1E6FA8',
          labelOffset: props.labelOffset || { dx: 0, dy: 0 },
        },
        d,
        bounds,
        bw,
        bh,
        area2d: bw * bh,
        cx,
        cy,
      };
    })
    .filter(Boolean);

  return { width, height, footerH, features };
}

export default function CountryPhotoMap({
  countryData,
  profile,
  regionsState,
  photosById,
  photosByScope,
  selectedRegionId,
  onSelectRegion,
  onEditName,
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const [mapZoom, setMapZoom] = useState(1);

  const geom = useMemo(() => buildCountryMapGeometry(countryData), [countryData]);
  const { width: mapWidth, height: mapHeight, footerH, features } = geom;

  const isPeru = Boolean(countryData?.isCuratedPeru);
  const isObsidian = profile.mapSurface === 'obsidian';
  const frameStyle = profile.frameStyle || 'oak';
  const totalRegions = features.length || 1;
  const isDense = totalRegions > 45;

  const visitedCount = features.filter((f) => {
    const r = regionsState[f.scopeKey];
    const hasPhotos = (photosByScope[f.scopeKey] || []).length > 0;
    const hasPlaces = (r?.visitedDistricts?.length || 0) > 0;
    return Boolean(r?.visited || hasPhotos || hasPlaces);
  }).length;

  const totalPlacesVisited = features.reduce(
    (sum, f) => sum + (regionsState[f.scopeKey]?.visitedDistricts?.length || 0),
    0
  );

  const totalCountryPhotos = features.reduce(
    (sum, f) => sum + (photosByScope[f.scopeKey]?.length || 0),
    0
  );

  const hoveredFeature = hoveredId ? features.find((f) => f.id === hoveredId) : null;
  const callaoFeature = isPeru ? features.find((f) => f.id === '07') : null;
  const callaoRegion = isPeru ? regionsState['PE-07'] : null;
  const callaoPhotos = isPeru ? photosByScope['PE-07'] || [] : [];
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

  const containerMaxW =
    countryData?.canvas?.layout === 'landscape'
      ? 'max-w-[880px]'
      : countryData?.canvas?.layout === 'square'
        ? 'max-w-[740px]'
        : 'max-w-[660px]';

  const pct = Math.round((visitedCount / totalRegions) * 100);
  const clipPrefix = `map-clip-${countryData?.countryId || 'XX'}`;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Museum Framed Map Canvas */}
      <div className={`w-full ${containerMaxW} transition-all duration-300 ${frameOuterClass}`}>
        <div className={`relative w-full overflow-hidden ${matClass}`}>
          {/* Scrollable zoom wrapper for inspecting dense maps (Russia 86, UK 232, Italy 110, etc.) */}
          <div className={mapZoom > 1 ? 'overflow-auto max-h-[75vh] thin-scroll' : ''}>
            <div style={{ width: `${Math.round(mapZoom * 100)}%`, transition: 'width 180ms ease' }}>
              <svg
                viewBox={`0 0 ${mapWidth} ${mapHeight}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={`Mapa fotográfico interactivo de ${countryData?.name || 'país'}`}
              >
                <defs>
                  <filter id={`${clipPrefix}-shadow`} x="-8%" y="-8%" width="118%" height="118%">
                    <feDropShadow
                      dx="3"
                      dy="7"
                      stdDeviation="8"
                      floodColor={isObsidian ? '#000000' : '#141923'}
                      floodOpacity={isObsidian ? '0.62' : '0.17'}
                    />
                  </filter>

                  {features.map((f) => (
                    <clipPath key={f.id} id={`${clipPrefix}-${f.id}`}>
                      <path d={f.d} />
                    </clipPath>
                  ))}

                  {isPeru && (
                    <clipPath id="callao-callout-clip">
                      <circle cx="210" cy="645" r="24" />
                    </clipPath>
                  )}
                </defs>

                {/* Editorial Frame Inner Hairline Rule */}
                <g
                  opacity={isObsidian ? '0.09' : '0.09'}
                  stroke={isObsidian ? '#ffffff' : '#141923'}
                  strokeWidth="1"
                >
                  <rect
                    x="26"
                    y="24"
                    width={mapWidth - 52}
                    height={mapHeight - 48}
                    fill="none"
                  />
                </g>

                {/* All Administrative Regions with Photo Clipping */}
                <g filter={`url(#${clipPrefix}-shadow)`}>
                  {features.map((f) => {
                    const region = regionsState[f.scopeKey];
                    const regionPhotos = photosByScope[f.scopeKey] || [];
                    const coverPhoto =
                      (region?.coverPhotoId && photosById[region.coverPhotoId]) ||
                      regionPhotos[0] ||
                      null;
                    const isVisited = Boolean(
                      region?.visited ||
                        regionPhotos.length > 0 ||
                        (region?.visitedDistricts?.length || 0) > 0
                    );
                    const isSelected = selectedRegionId === f.id;
                    const isHovered = hoveredId === f.id;

                    const crop = region?.coverCrop || { zoom: 1.05, x: 50, y: 50 };
                    const zoom = Math.max(1, Math.min(2.5, Number(crop.zoom || 1.05)));
                    const imgW = f.bw * zoom;
                    const imgH = f.bh * zoom;
                    const panX = ((crop.x ?? 50) - 50) / 50;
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

                    const baseStrokeW = isDense ? 0.85 : 1.15;

                    return (
                      <g
                        key={f.id}
                        onClick={() => onSelectRegion(f.id)}
                        onMouseEnter={() => setHoveredId(f.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="cursor-pointer transition-opacity"
                      >
                        <path d={f.d} fill={baseFill} stroke="none" />

                        {coverPhoto && (
                          <g clipPath={`url(#${clipPrefix}-${f.id})`}>
                            <image
                              href={coverPhoto.thumbUrl || coverPhoto.dataUrl}
                              x={imgX}
                              y={imgY}
                              width={imgW}
                              height={imgH}
                              preserveAspectRatio="xMidYMid slice"
                            />
                            {(isHovered || isSelected) && (
                              <rect
                                x={f.bounds[0][0]}
                                y={f.bounds[0][1]}
                                width={f.bw}
                                height={f.bh}
                                fill={
                                  isSelected
                                    ? 'rgba(181,138,74,0.18)'
                                    : 'rgba(255,255,255,0.12)'
                                }
                              />
                            )}
                          </g>
                        )}

                        <path
                          d={f.d}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={
                            isSelected ? 2.6 : isHovered ? 2.0 : coverPhoto ? 1.45 : baseStrokeW
                          }
                          strokeLinejoin="round"
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Smart Cartographic Labels (only rendered when polygon is large enough to remain legible) */}
                <g className="pointer-events-none select-none">
                  {features.map((f) => {
                    if (isPeru && f.id === '07') return null;

                    // Skip labels on very tiny subdivisions unless hovered/selected, to prevent unreadable overlap on dense maps
                    const minW = isPeru ? 0 : isDense ? 46 : 36;
                    const minH = isPeru ? 0 : isDense ? 20 : 16;
                    const isSelected = selectedRegionId === f.id;
                    if (!isPeru && !isSelected && (f.bw < minW || f.bh < minH)) return null;

                    const region = regionsState[f.scopeKey];
                    const regionPhotos = photosByScope[f.scopeKey] || [];
                    const hasPhoto = Boolean(
                      (region?.coverPhotoId && photosById[region.coverPhotoId]) || regionPhotos[0]
                    );
                    const isVisited = Boolean(region?.visited || regionPhotos.length > 0);
                    const lx = f.cx + (f.meta.labelOffset?.dx || 0);
                    const ly = f.cy + (f.meta.labelOffset?.dy || 0);

                    const rawLabel = f.meta.name.replace(/\s*\([^)]+\)\s*/g, '').trim();
                    const shortLabel =
                      rawLabel.length > 16 && f.bw < 95 ? `${rawLabel.slice(0, 14)}…` : rawLabel;

                    const isSmall = f.bw < 68 || f.bh < 42;
                    const fontSize =
                      isPeru && f.id === '16'
                        ? 14
                        : isSmall
                          ? isDense
                            ? 7.5
                            : 8.5
                          : f.bw > 140
                            ? 11.5
                            : 10;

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
                        letterSpacing="0.05em"
                        fill={textColor}
                        stroke={hasPhoto ? 'rgba(12,15,20,0.78)' : 'none'}
                        strokeWidth={hasPhoto ? '3' : '0'}
                        paintOrder="stroke"
                        style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                      >
                        {shortLabel.toUpperCase()}
                      </text>
                    );
                  })}
                </g>

                {/* Peru Dedicated Callao Coastal Callout */}
                {isPeru && callaoFeature && (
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
                      stroke={
                        selectedRegionId === '07'
                          ? '#B58A4A'
                          : isObsidian
                            ? '#64748B'
                            : '#94A3B8'
                      }
                      strokeWidth="1.3"
                      strokeDasharray="3,3"
                    />
                    <circle
                      cx="210"
                      cy="645"
                      r="24"
                      fill={
                        callaoVisited
                          ? callaoFeature.meta.color
                          : isObsidian
                            ? '#1A2130'
                            : '#ECEAE3'
                      }
                      stroke={
                        selectedRegionId === '07'
                          ? '#B58A4A'
                          : isObsidian
                            ? '#475569'
                            : '#9CA3AF'
                      }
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
                      stroke={
                        selectedRegionId === '07'
                          ? '#B58A4A'
                          : callaoCover
                            ? '#FFFFFF'
                            : 'transparent'
                      }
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

                {/* Engraved Signature Stamp: Peru classic floating medallion vs Universal Museum Footer Strip */}
                {isPeru ? (
                  <>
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
                      <g
                        transform="translate(-44, -44) rotate(28)"
                        fill={isObsidian ? '#E2E8F0' : '#141923'}
                      >
                        <path
                          d="M2 8 L10 6 L13 0 L15 0 L14 6 L20 5 L21 3 L23 3 L22 7 L23 11 L21 11 L20 9 L14 8 L15 14 L13 14 L10 8 L2 8 Z"
                          transform="scale(0.9)"
                        />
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
                        PERÚ • {pct}%
                      </text>
                    </g>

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
                        fill="#64748B"
                      >
                        {totalPlacesVisited} distritos · {totalCountryPhotos} fotos
                      </text>
                    </g>
                  </>
                ) : (
                  <g
                    transform={`translate(0, ${mapHeight - footerH})`}
                    onClick={onEditName}
                    className="cursor-pointer"
                  >
                    <line
                      x1="54"
                      y1="10"
                      x2={mapWidth - 54}
                      y2="10"
                      stroke={isObsidian ? 'rgba(255,255,255,0.12)' : 'rgba(20,25,35,0.12)'}
                      strokeWidth="1"
                    />
                    {/* Left: Engraved Traveler Name */}
                    <text
                      x="58"
                      y="44"
                      textAnchor="start"
                      fontSize="12"
                      fontWeight="700"
                      letterSpacing="0.16em"
                      fill={isObsidian ? '#94A3B8' : '#64748B'}
                      style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                    >
                      {(profile.mapPrefix || 'LOS VIAJES DE').toUpperCase()}
                    </text>
                    <text
                      x="58"
                      y="84"
                      textAnchor="start"
                      fontSize="42"
                      fontWeight="700"
                      fill={isObsidian ? '#FFFFFF' : '#141923'}
                      style={{ fontFamily: 'Caveat, cursive' }}
                    >
                      {profile.travelerName || 'Tu Nombre'}
                    </text>

                    {/* Right: Country Title & Progress */}
                    <text
                      x={mapWidth - 58}
                      y="48"
                      textAnchor="end"
                      fontSize="24"
                      fontWeight="600"
                      letterSpacing="0.06em"
                      fill={isObsidian ? '#FFFFFF' : '#141923'}
                      style={{ fontFamily: 'Fraunces, Georgia, serif' }}
                    >
                      {(countryData?.name || '').toUpperCase()}
                    </text>
                    <text
                      x={mapWidth - 58}
                      y="74"
                      textAnchor="end"
                      fontSize="11.5"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      fill={isObsidian ? '#D4AF6A' : '#986F33'}
                    >
                      {visitedCount} / {totalRegions}{' '}
                      {(countryData?.divisionLabel || 'regiones').toUpperCase()} • {pct}%
                    </text>
                    <text
                      x={mapWidth - 58}
                      y="92"
                      textAnchor="end"
                      fontSize="10"
                      fontWeight="500"
                      fill="#64748B"
                    >
                      {totalPlacesVisited} lugares · {totalCountryPhotos} recuerdos
                    </text>
                  </g>
                )}
              </svg>
            </div>
          </div>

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
                <span className="font-serif font-semibold text-sm">
                  {hoveredFeature.meta.name}
                </span>
                {hoveredFeature.meta.type && (
                  <span className="text-[11px] opacity-65">({hoveredFeature.meta.type})</span>
                )}
              </div>
              <div className="text-[11px] opacity-75 mt-0.5 flex items-center gap-2">
                <span>{(photosByScope[hoveredFeature.scopeKey] || []).length} fotos</span>
                <span>•</span>
                <span>
                  {(regionsState[hoveredFeature.scopeKey]?.visitedDistricts || []).length}{' '}
                  {isPeru ? 'distritos' : 'lugares'}
                </span>
                {hoveredFeature.meta.localName && (
                  <>
                    <span>•</span>
                    <span className="opacity-80">{hoveredFeature.meta.localName}</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Subtle Zoom Controls (especially helpful on large/dense countries like Russia, USA, UK, Italy) */}
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/88 backdrop-blur-md border border-slate-200/90 rounded-xl p-1 shadow-xs text-[#141923]">
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.min(2.6, +(z + 0.4).toFixed(2)))}
              title="Acercar mapa"
              aria-label="Acercar mapa"
              className="p-1.5 rounded-lg hover:bg-slate-100 transition"
            >
              <ZoomIn size={14} />
            </button>
            {mapZoom > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(1, +(z - 0.4).toFixed(2)))}
                  title="Alejar mapa"
                  aria-label="Alejar mapa"
                  className="p-1.5 rounded-lg hover:bg-slate-100 transition"
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom(1)}
                  title="Restablecer zoom"
                  aria-label="Restablecer zoom"
                  className="p-1.5 rounded-lg hover:bg-slate-100 transition"
                >
                  <RotateCcw size={13} />
                </button>
              </>
            )}
          </div>

          {/* Gentle first-time hint */}
          {visitedCount === 0 && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141923]/92 text-white text-xs font-medium shadow-lg">
              <Camera size={13} className="text-[#D4AF6A]" />
              <span>
                Toca cualquier estado o región de {countryData?.name} para poner tu foto
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

