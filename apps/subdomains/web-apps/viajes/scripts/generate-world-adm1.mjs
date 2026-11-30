/**
 * Generates optimized per-country ADM1 (states/provinces/regions/oblasts/departments)
 * GeoJSON bundles for 100% of countries in world-atlas/countries-110m.json,
 * plus src/data/worldCountriesMeta.json with Spanish metadata for all 176 countries.
 *
 * Source: Natural Earth (public domain) ne_10m_admin_1_states_provinces + ne_110m_admin_0_countries.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { geoArea, geoBounds, geoCentroid, geoConicEqualArea, geoMercator, geoAlbersUsa, geoAzimuthalEqualArea, geoPath } from 'd3-geo';

const require = createRequire(import.meta.url);

const SCRATCH_DIR = 'C:/Users/ATP/.gemini/antigravity/brain/c3a4f313-1a40-4e7e-b8a7-ec5711718cc9/scratch';
const ATLAS_PATH = 'd:/PROYECTOS/atpdev-web/node_modules/world-atlas/countries-110m.json';
const ADM0_PATH = path.join(SCRATCH_DIR, 'ne_110m_admin_0_countries.geojson');
const ADM1_PATH = path.join(SCRATCH_DIR, 'ne_10m_admin_1_states_provinces.geojson');
const OUT_MAPS_DIR = 'd:/PROYECTOS/atpdev-web/apps/subdomains/web-apps/viajes/public/maps/adm1';
const OUT_META_PATH = 'd:/PROYECTOS/atpdev-web/apps/subdomains/web-apps/viajes/src/data/worldCountriesMeta.json';

const REGION_PALETTE = [
  '#1D7A63', '#1E6FA8', '#B84A39', '#C27D2C', '#6B5B95',
  '#2E8B57', '#A84448', '#255C99', '#0E7C94', '#9C3D54',
  '#3A7D44', '#8E5B32', '#2563EB', '#B5651D', '#0D8A8A',
  '#166D4B', '#9A5B3A', '#1F5696', '#2B8A5E', '#A1463A',
];

const SCRATCH_PALETTE = [
  '#E04F5F', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6',
  '#8B5CF6', '#EC4899', '#EA580C', '#14B8A6', '#84CC16',
];

const CONTINENT_ES = {
  'South America': 'América del Sur',
  'North America': 'América del Norte y Centro',
  'Europe': 'Europa',
  'Asia': 'Asia',
  'Africa': 'África',
  'Oceania': 'Oceanía',
  'Seven seas (open ocean)': 'Oceanía',
};

const TYPE_ES = {
  'State': 'Estado',
  'Province': 'Provincia',
  'Department': 'Departamento',
  'Region': 'Región',
  'Republic': 'República',
  'Autonomous Republic': 'República Autónoma',
  'Territory': 'Territorio',
  'Federal City': 'Ciudad Federal',
  'Autonomous Province': 'Provincia Autónoma',
  'Autonomous Region': 'Región Autónoma',
  'Autonomous Community': 'Comunidad Autónoma',
  'Autonomous City': 'Ciudad Autónoma',
  'Prefecture': 'Prefectura',
  'Governorate': 'Gobernación',
  'Municipality': 'Municipio',
  'District': 'Distrito',
  'County': 'Condado',
  'Canton': 'Cantón',
  'Oblast': 'Óblast',
  'Krai': 'Krai',
  'Voivodeship': 'Voivodato',
  'Emirate': 'Emirato',
  'Division': 'División',
  'Parish': 'Parroquia',
  'Federal District': 'Distrito Federal',
  'Special Administrative Region': 'Región Especial',
  'Unitary Authority': 'Autoridad Unitaria',
  'Council Area': 'Consejo',
  'Metropolitan Borough': 'Distrito Metropolitano',
  'London Borough': 'Distrito de Londres',
  'Constituent Country': 'País Constituyente',
};

const DIVISION_PLURAL_OVERRIDES = {
  '604': 'departamentos',
  '643': 'regiones y repúblicas',
  '840': 'estados',
  '484': 'estados',
  '076': 'estados',
  '032': 'provincias',
  '152': 'regiones',
  '170': 'departamentos',
  '218': 'provincias',
  '068': 'departamentos',
  '858': 'departamentos',
  '600': 'departamentos',
  '862': 'estados',
  '124': 'provincias y territorios',
  '724': 'provincias',
  '250': 'departamentos',
  '380': 'provincias',
  '276': 'estados',
  '826': 'condados y distritos',
  '392': 'prefecturas',
  '156': 'provincias',
  '356': 'estados',
  '036': 'estados',
  '756': 'cantones',
  '528': 'provincias',
  '620': 'distritos',
  '792': 'provincias',
  '410': 'provincias',
};

const COUNTRY_NAME_OVERRIDES = {
  '604': 'Perú',
  '840': 'Estados Unidos',
  '826': 'Reino Unido',
  '410': 'Corea del Sur',
  '408': 'Corea del Norte',
  '784': 'Emiratos Árabes Unidos',
  '214': 'República Dominicana',
  '203': 'República Checa',
  '528': 'Países Bajos',
  '643': 'Rusia',
  'CYN': 'Chipre del Norte',
  'SOL': 'Somalilandia',
  'XKX': 'Kosovo',
  '732': 'Sahara Occidental',
  '238': 'Islas Malvinas',
};

const COUNTRY_COLOR_OVERRIDES = {
  '604': '#E03E52',
  '032': '#38BDF8',
  '068': '#EAB308',
  '076': '#10B981',
  '152': '#EF4444',
  '170': '#F59E0B',
  '218': '#FBBF24',
  '484': '#16A34A',
  '840': '#3B82F6',
  '124': '#DC2626',
  '724': '#EA580C',
  '250': '#3B82F6',
  '380': '#10B981',
  '276': '#F59E0B',
  '826': '#E11D48',
  '643': '#8B5CF6',
  '392': '#F43F5E',
  '156': '#DC2626',
  '356': '#F97316',
  '036': '#F59E0B',
};

function iso2ToFlag(iso2) {
  if (!iso2 || iso2.length !== 2 || !/^[A-Z]{2}$/.test(iso2)) return '🌍';
  return String.fromCodePoint(
    0x1f1e6 + iso2.charCodeAt(0) - 65,
    0x1f1e6 + iso2.charCodeAt(1) - 65
  );
}

// Douglas-Peucker line simplification for a ring of [lon, lat]
function sqDistToSeg(p, a, b) {
  let x = a[0], y = a[1];
  let dx = b[0] - x, dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    let t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) { x = b[0]; y = b[1]; }
    else if (t > 0) { x += dx * t; y += dy * t; }
  }
  dx = p[0] - x;
  dy = p[1] - y;
  return dx * dx + dy * dy;
}

function simplifyDP(points, sqTol) {
  if (points.length <= 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let maxSq = 0;
    let idx = -1;
    for (let i = first + 1; i < last; i++) {
      const sq = sqDistToSeg(points[i], points[first], points[last]);
      if (sq > maxSq) {
        maxSq = sq;
        idx = i;
      }
    }
    if (maxSq > sqTol && idx !== -1) {
      keep[idx] = 1;
      if (idx - first > 1) stack.push([first, idx]);
      if (last - idx > 1) stack.push([idx, last]);
    }
  }
  const out = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) out.push(points[i]);
  }
  return out;
}

function roundCoord(n, decimals = 3) {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

function simplifyRing(ring, tol, decimals = 3) {
  if (!Array.isArray(ring) || ring.length < 4) return ring;
  // Close ring explicitly before/after simplification
  const open = ring.slice(0, -1);
  if (open.length <= 4) {
    const rounded = open.map(([x, y]) => [roundCoord(x, decimals), roundCoord(y, decimals)]);
    rounded.push(rounded[0]);
    return rounded;
  }
  // Simplify in two halves to avoid seam collapse on closed rings
  const mid = Math.floor(open.length / 2);
  const h1 = simplifyDP(open.slice(0, mid + 1), tol * tol);
  const h2 = simplifyDP([...open.slice(mid), open[0]], tol * tol);
  const merged = [...h1.slice(0, -1), ...h2];
  const rounded = [];
  for (const pt of merged) {
    const rx = roundCoord(pt[0], decimals);
    const ry = roundCoord(pt[1], decimals);
    const prev = rounded[rounded.length - 1];
    if (!prev || prev[0] !== rx || prev[1] !== ry) {
      rounded.push([rx, ry]);
    }
  }
  if (rounded.length < 4) {
    // Fallback keep original rounded
    const orig = ring.map(([x, y]) => [roundCoord(x, decimals), roundCoord(y, decimals)]);
    return orig;
  }
  const first = rounded[0];
  const last = rounded[rounded.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    rounded.push([first[0], first[1]]);
  }
  return rounded;
}

function ringBBoxArea(ring) {
  let minX = 999, maxX = -999, minY = 999, maxY = -999;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY, area: (maxX - minX) * (maxY - minY), cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

function simplifyGeometry(geom, tol, decimals, countryA3) {
  if (!geom) return geom;
  const minSubArea = tol * tol * 0.25;

  const processPoly = (polyRings) => {
    const out = [];
    for (let i = 0; i < polyRings.length; i++) {
      const r = polyRings[i];
      if (i > 0) {
        const bb = ringBBoxArea(r);
        if (bb.area < minSubArea) continue; // drop microscopic lake hole
      }
      const sr = simplifyRing(r, tol, decimals);
      if (sr && sr.length >= 4) out.push(sr);
    }
    return out.length > 0 ? out : null;
  };

  if (geom.type === 'Polygon') {
    const p = processPoly(geom.coordinates);
    return p ? { type: 'Polygon', coordinates: p } : geom;
  }
  if (geom.type === 'MultiPolygon') {
    // Filter distant oceanic outlier islands for Chile (Easter Island at -109.5) so mainland isn't squished
    let polys = geom.coordinates;
    if (countryA3 === 'CHL') {
      const mainland = polys.filter((poly) => ringBBoxArea(poly[0]).cx > -80);
      if (mainland.length > 0) polys = mainland;
    }
    if (countryA3 === 'NZL') {
      const mainland = polys.filter((poly) => {
        const bb = ringBBoxArea(poly[0]);
        return bb.cy > -48 && bb.cy < -33 && (bb.cx > 165 || bb.cx < -175);
      });
      if (mainland.length > 0) polys = mainland;
    }
    if (countryA3 === 'AUS') {
      const mainland = polys.filter((poly) => {
        const bb = ringBBoxArea(poly[0]);
        return bb.cy > -44.5 && bb.cx > 110 && bb.cx < 156;
      });
      if (mainland.length > 0) polys = mainland;
    }

    // Sort by area descending, drop tiny specks if we already have major polygons
    const scored = polys
      .map((poly) => ({ poly, bb: ringBBoxArea(poly[0]) }))
      .sort((a, b) => b.bb.area - a.bb.area);

    const maxArea = scored[0]?.bb.area || 0;
    const kept = [];
    for (let i = 0; i < scored.length; i++) {
      if (i > 0 && scored[i].bb.area < Math.max(minSubArea, maxArea * 0.0008)) continue;
      const p = processPoly(scored[i].poly);
      if (p) kept.push(p);
    }
    if (kept.length === 0 && scored[0]) {
      const p = processPoly(scored[0].poly);
      if (p) kept.push(p);
    }
    if (kept.length === 1) return { type: 'Polygon', coordinates: kept[0] };
    return { type: 'MultiPolygon', coordinates: kept };
  }
  return geom;
}

/**
 * Ensures spherical winding order matches d3-geo expectations:
 * If geoArea(feature) > 2*PI, the polygon was inverted (filling the outside globe), so flip ring orientation.
 */
function ensureD3Winding(feature) {
  const area = geoArea(feature);
  if (area <= 2 * Math.PI) return feature;
  const flipRings = (rings) => rings.map((r) => r.slice().reverse());
  const g = feature.geometry;
  const flipped =
    g.type === 'Polygon'
      ? { type: 'Polygon', coordinates: flipRings(g.coordinates) }
      : { type: 'MultiPolygon', coordinates: g.coordinates.map(flipRings) };
  return { ...feature, geometry: flipped };
}

function filterMainlandFeatures(a3, feats) {
  if (a3 === 'FRA') {
    const metro = feats.filter((f) => f.properties.geonunit === 'France');
    if (metro.length) return metro;
  }
  if (a3 === 'NOR') {
    const metro = feats.filter((f) => f.properties.geonunit === 'Norway' && (f.properties.latitude ?? 60) > 55);
    if (metro.length) return metro;
  }
  if (a3 === 'NLD') {
    const metro = feats.filter((f) => (f.properties.latitude ?? 52) > 45);
    if (metro.length) return metro;
  }
  if (a3 === 'NZL') {
    const metro = feats.filter((f) => f.properties.geonunit === 'New Zealand' && (f.properties.latitude ?? -41) > -48);
    if (metro.length) return metro;
  }
  if (a3 === 'AUS') {
    const metro = feats.filter((f) => (f.properties.latitude ?? -25) > -44.5);
    if (metro.length) return metro;
  }
  if (a3 === 'CHN') {
    const metro = feats.filter((f) => f.properties.geonunit === 'China');
    if (metro.length) return metro;
  }
  return feats;
}

function chooseProjectionConfig(a3, fc) {
  if (a3 === 'USA') {
    return { type: 'albersUsa' };
  }
  if (a3 === 'RUS') {
    return { type: 'conicEqualArea', rotate: [-100, 0], parallels: [50, 68] };
  }
  if (a3 === 'CAN') {
    return { type: 'conicEqualArea', rotate: [96, 0], parallels: [49, 77] };
  }
  if (a3 === 'GRL') {
    return { type: 'azimuthalEqualArea', rotate: [42, -72] };
  }
  if (a3 === 'FJI') {
    return { type: 'mercator', rotate: [-178, 0] };
  }
  if (a3 === 'NZL') {
    return { type: 'mercator', rotate: [-172, 0] };
  }

  // Compute circular mean longitude & mean latitude from spherical centroid
  const [cLon, cLat] = geoCentroid(fc);
  const safeLon = Number.isFinite(cLon) ? Math.round(cLon * 10) / 10 : 0;
  const safeLat = Number.isFinite(cLat) ? Math.round(cLat * 10) / 10 : 0;

  if (Math.abs(safeLat) > 54) {
    const p1 = Math.round(safeLat - 6);
    const p2 = Math.round(safeLat + 6);
    return { type: 'conicEqualArea', rotate: [-safeLon, 0], parallels: [p1, p2] };
  }
  return { type: 'mercator', rotate: [-safeLon, 0] };
}

function buildD3Projection(cfg) {
  if (cfg.type === 'albersUsa') return geoAlbersUsa();
  if (cfg.type === 'conicEqualArea') {
    return geoConicEqualArea().rotate(cfg.rotate || [0, 0]).parallels(cfg.parallels || [30, 60]);
  }
  if (cfg.type === 'azimuthalEqualArea') {
    return geoAzimuthalEqualArea().rotate(cfg.rotate || [0, 0]);
  }
  return geoMercator().rotate(cfg.rotate || [0, 0]);
}

function computeCanvasAspect(projCfg, fc) {
  const proj = buildD3Projection(projCfg);
  try {
    proj.fitExtent([[40, 40], [960, 960]], fc);
    const pg = geoPath().projection(proj);
    const b = pg.bounds(fc);
    const w = Math.max(1, b[1][0] - b[0][0]);
    const h = Math.max(1, b[1][1] - b[0][1]);
    const ratio = w / h;
    if (ratio >= 1.28) return { width: 1020, height: 680, layout: 'landscape' };
    if (ratio <= 0.85) return { width: 760, height: 960, layout: 'portrait' };
    return { width: 860, height: 820, layout: 'square' };
  } catch {
    return { width: 860, height: 820, layout: 'square' };
  }
}

function pickDivisionLabel(countryId, features) {
  if (DIVISION_PLURAL_OVERRIDES[countryId]) return DIVISION_PLURAL_OVERRIDES[countryId];
  const counts = {};
  for (const f of features) {
    const t = f.properties.type_en || '';
    if (t) counts[t] = (counts[t] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  if (/State/i.test(top)) return 'estados';
  if (/Province/i.test(top)) return 'provincias';
  if (/Department/i.test(top)) return 'departamentos';
  if (/Prefecture/i.test(top)) return 'prefecturas';
  if (/Governorate/i.test(top)) return 'gobernaciones';
  if (/Canton/i.test(top)) return 'cantones';
  if (/District/i.test(top)) return 'distritos';
  if (/County/i.test(top)) return 'condados';
  if (/Municipality/i.test(top)) return 'municipios';
  if (/Parish/i.test(top)) return 'parroquias';
  if (/Oblast/i.test(top)) return 'óblasts';
  return 'regiones';
}

function main() {
  fs.mkdirSync(OUT_MAPS_DIR, { recursive: true });

  const atlas = JSON.parse(fs.readFileSync(ATLAS_PATH, 'utf8'));
  const adm0 = JSON.parse(fs.readFileSync(ADM0_PATH, 'utf8'));
  const adm1 = JSON.parse(fs.readFileSync(ADM1_PATH, 'utf8'));

  const adm0ByN3 = {};
  const adm0ByName = {};
  for (const f of adm0.features) {
    const p = f.properties;
    const n3 = String(p.ISO_N3 || p.ISO_N3_EH || '').padStart(3, '0');
    if (n3 && n3 !== '-99' && n3 !== '000') adm0ByN3[n3] = p;
    if (p.NAME) adm0ByName[p.NAME.toLowerCase()] = p;
    if (p.ADMIN) adm0ByName[p.ADMIN.toLowerCase()] = p;
  }

  const adm1ByAdm0A3 = {};
  for (const f of adm1.features) {
    const a3 = f.properties.adm0_a3;
    if (a3) (adm1ByAdm0A3[a3] ||= []).push(f);
  }

  const worldMeta = {};
  let totalBytes = 0;
  let totalRegions = 0;
  let flippedCount = 0;
  let maxFileSize = { id: '', bytes: 0 };

  const geoms = atlas.objects.countries.geometries.filter(
    (g) => String(g.id || '').padStart(3, '0') !== '010'
  );

  for (const g of geoms) {
    const rawName = g.properties?.name || '';
    const numericId = g.id ? String(g.id).padStart(3, '0') : null;
    const a0 = (numericId && adm0ByN3[numericId]) || adm0ByName[rawName.toLowerCase()];
    if (!a0) {
      console.warn('Skipping unmatched country:', numericId, rawName);
      continue;
    }

    const a3 = a0.ADM0_A3;
    const stableId = numericId || (rawName === 'Kosovo' ? 'XKX' : a3);
    const iso2Raw = a0.ISO_A2 !== '-99' ? a0.ISO_A2 : a0.ISO_A2_EH;
    const iso2 = iso2Raw && iso2Raw !== '-99' && iso2Raw !== '-1' ? iso2Raw : a3.slice(0, 2);
    const nameEs = COUNTRY_NAME_OVERRIDES[stableId] || a0.NAME_ES || a0.NAME || rawName;
    const continent = CONTINENT_ES[a0.CONTINENT] || 'Mundo';
    const hash = stableId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const color = COUNTRY_COLOR_OVERRIDES[stableId] || SCRATCH_PALETTE[hash % SCRATCH_PALETTE.length];

    // Peru keeps its ultra-curated bundled 25-region GeoJSON + 1,874 UBIGEO districts
    if (stableId === '604') {
      worldMeta[stableId] = {
        id: '604',
        iso2: 'PE',
        a3: 'PER',
        name: 'Perú',
        flag: '🇵🇪',
        continent: 'América del Sur',
        color: '#E03E52',
        divisionLabel: 'departamentos',
        regionCount: 25,
        hasDetailedMap: true,
        isCuratedPeru: true,
      };
      totalRegions += 25;
      continue;
    }

    const rawFeats = filterMainlandFeatures(a3, adm1ByAdm0A3[a3] || []);

    // Compute rough geographic span for adaptive Douglas-Peucker tolerance
    let minLon = 999, maxLon = -999, minLat = 999, maxLat = -999;
    for (const f of rawFeats) {
      const lat = f.properties.latitude;
      const lon = f.properties.longitude;
      if (typeof lat === 'number' && typeof lon === 'number') {
        minLon = Math.min(minLon, lon);
        maxLon = Math.max(maxLon, lon);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
      }
    }
    const span = Math.max(1, Math.min(180, Math.max(maxLon - minLon, maxLat - minLat)));
    // Keep very crisp borders for small countries, slightly lighter for huge multi-island nations
    let tol = Math.min(0.045, Math.max(0.002, span / 1350));
    if (rawFeats.length > 80) tol = Math.max(tol, 0.012);
    if (a3 === 'RUS' || a3 === 'CAN' || a3 === 'IDN') tol = Math.max(tol, 0.035);
    const decimals = tol >= 0.02 ? 2 : 3;

    // First pass: collect base names to detect duplicates (like Moscú Oblast vs Moscú Federal City)
    const rawNames = rawFeats.map((f) => {
      const p = f.properties;
      return String(p.name_es || p.name_en || p.name || p.gn_name || 'Región').trim();
    });
    const nameCounts = {};
    for (const n of rawNames) nameCounts[n] = (nameCounts[n] || 0) + 1;

    const usedIds = new Set();
    const cleanedFeatures = [];

    rawFeats.forEach((f, idx) => {
      const p = f.properties;
      let baseName = rawNames[idx];
      const typeEs = TYPE_ES[p.type_en] || p.type_en || p.type || '';
      if (nameCounts[baseName] > 1 && typeEs) {
        baseName = `${baseName} (${typeEs})`;
      }

      // Build clean short ID (unique within country)
      let shortCode = '';
      if (p.iso_3166_2 && typeof p.iso_3166_2 === 'string' && !p.iso_3166_2.endsWith('-X')) {
        const parts = p.iso_3166_2.split('-');
        shortCode = parts.length > 1 ? parts.slice(1).join('_') : p.iso_3166_2;
      }
      if (!shortCode || shortCode.includes('~') || usedIds.has(shortCode)) {
        shortCode = String(p.adm1_code || `R${String(idx + 1).padStart(2, '0')}`).replace(/[^A-Za-z0-9_]/g, '');
      }
      while (usedIds.has(shortCode)) {
        shortCode = `${shortCode}_${idx + 1}`;
      }
      usedIds.add(shortCode);

      const simplifiedGeom = simplifyGeometry(f.geometry, tol, decimals, a3);
      let feat = {
        type: 'Feature',
        properties: {
          id: shortCode,
          name: baseName,
          localName: p.name_local && p.name_local !== baseName ? p.name_local : '',
          type: typeEs,
          macroRegion: p.region || continent,
          color: REGION_PALETTE[idx % REGION_PALETTE.length],
        },
        geometry: simplifiedGeom,
      };

      const areaBefore = geoArea(feat);
      feat = ensureD3Winding(feat);
      if (areaBefore > 2 * Math.PI) flippedCount++;

      cleanedFeatures.push(feat);
    });

    // Sort regions alphabetically in Spanish for clean Story grids & pickers
    cleanedFeatures.sort((a, b) => a.properties.name.localeCompare(b.properties.name, 'es'));

    const fc = { type: 'FeatureCollection', features: cleanedFeatures };
    const projection = chooseProjectionConfig(a3, fc);
    const canvas = computeCanvasAspect(projection, fc);

    const payload = {
      countryId: stableId,
      iso2,
      name: nameEs,
      flag: iso2ToFlag(iso2),
      divisionLabel: pickDivisionLabel(stableId, rawFeats),
      projection,
      canvas,
      features: cleanedFeatures,
    };

    const jsonStr = JSON.stringify(payload);
    const outPath = path.join(OUT_MAPS_DIR, `${stableId}.json`);
    fs.writeFileSync(outPath, jsonStr);
    totalBytes += jsonStr.length;
    totalRegions += cleanedFeatures.length;
    if (jsonStr.length > maxFileSize.bytes) {
      maxFileSize = { id: `${stableId} (${nameEs})`, bytes: jsonStr.length };
    }

    worldMeta[stableId] = {
      id: stableId,
      iso2,
      a3,
      name: nameEs,
      flag: iso2ToFlag(iso2),
      continent,
      color,
      divisionLabel: payload.divisionLabel,
      regionCount: cleanedFeatures.length,
      hasDetailedMap: true,
    };
  }

  fs.writeFileSync(OUT_META_PATH, JSON.stringify(worldMeta, null, 2));

  console.log(`Generated ${Object.keys(worldMeta).length} countries (${totalRegions} total ADM1 regions)`);
  console.log(`Total ADM1 map files size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Largest single country file: ${maxFileSize.id} = ${(maxFileSize.bytes / 1024).toFixed(1)} KB`);
  console.log(`Auto-fixed inverted spherical rings: ${flippedCount}`);
}

main();

