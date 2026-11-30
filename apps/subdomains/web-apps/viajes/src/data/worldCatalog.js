/**
 * Global Countries Catalog (176 nations = 100% of inhabited World Map)
 * + Lazy ADM1 (states/provinces/oblasts/departments) loader with offline cache.
 */

import worldCountriesMeta from './worldCountriesMeta.json';
import peruGeo from './peruGeo.json';
import { PERU_REGION_BY_ID, PERU_REGIONS } from './peruCatalog';

export const SCRATCH_PALETTE = [
  '#E04F5F',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#EA580C',
  '#14B8A6',
  '#84CC16',
];

export const WORLD_COUNTRY_META = worldCountriesMeta;

export const ALL_WORLD_COUNTRIES = Object.values(worldCountriesMeta).sort((a, b) =>
  a.name.localeCompare(b.name, 'es')
);

/**
 * Resolves a stable country ID for every feature in world-atlas/countries-110m.json
 * (including territories without an ISO numeric code like Kosovo, N. Cyprus, Somaliland).
 */
export function resolveAtlasCountryId(feature) {
  if (feature?.id != null && String(feature.id).trim() !== '') {
    return String(feature.id).padStart(3, '0');
  }
  const rawName = String(feature?.properties?.name || '').toLowerCase();
  if (rawName.includes('kosovo')) return 'XKX';
  if (rawName.includes('cyprus')) return 'CYN';
  if (rawName.includes('somaliland')) return 'SOL';
  return rawName.replace(/[^a-z0-9]/g, '').toUpperCase().slice(0, 6) || 'UNK';
}

export function getCountryMeta(countryId, fallbackName = '') {
  const raw = String(countryId || '');
  const key = /^\d+$/.test(raw) ? raw.padStart(3, '0') : raw;
  const known = WORLD_COUNTRY_META[key];
  if (known) return { ...known };

  const hash = key.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    id: key,
    iso2: key.slice(0, 2).toUpperCase(),
    a3: key,
    name: fallbackName || `País ${key}`,
    flag: '🌍',
    continent: 'Mundo',
    color: SCRATCH_PALETTE[hash % SCRATCH_PALETTE.length],
    divisionLabel: 'regiones',
    regionCount: 1,
    hasDetailedMap: false,
  };
}

/**
 * Builds the canonical scopeKey for a sub-region inside a country:
 *  - Peru ('604' / 'PE') + '08' -> 'PE-08'
 *  - Russia ('643' / 'RU') + 'MOW' -> 'RU-MOW'
 */
export function getRegionScopeKey(countryIso2, regionId) {
  const prefix = String(countryIso2 || 'XX').toUpperCase();
  const rid = String(regionId || '');
  if (rid.startsWith(`${prefix}-`)) return rid;
  return `${prefix}-${rid}`;
}

/**
 * Builds the bundled curated Peru ADM1 payload in the exact universal schema
 * (0 ms load time, preserves all 25 departments + Callao + 1,874 INEI districts).
 */
function buildBundledPeruData() {
  return {
    countryId: '604',
    iso2: 'PE',
    name: 'Perú',
    flag: '🇵🇪',
    continent: 'América del Sur',
    divisionLabel: 'departamentos',
    isCuratedPeru: true,
    projection: { type: 'mercator', rotate: [0, 0] },
    canvas: { width: 760, height: 980, layout: 'portrait' },
    features: peruGeo.features.map((f) => {
      const id = f.properties.id;
      const meta = PERU_REGION_BY_ID[id] || {
        id,
        name: f.properties.name,
        color: '#147D5C',
        macroRegion: 'Perú',
        capital: '',
        tagline: '',
        highlights: [],
        labelOffset: { dx: 0, dy: 0 },
      };
      return {
        type: 'Feature',
        properties: {
          id,
          name: meta.name,
          localName: '',
          type: id === '07' ? 'Provincia Constitucional' : 'Departamento',
          macroRegion: meta.macroRegion,
          capital: meta.capital,
          tagline: meta.tagline,
          highlights: meta.highlights || [],
          labelOffset: meta.labelOffset || { dx: 0, dy: 0 },
          color: meta.color,
        },
        geometry: f.geometry,
      };
    }),
    regionsList: PERU_REGIONS.map((r) => ({
      id: r.id,
      scopeKey: `PE-${r.id}`,
      name: r.name,
      localName: '',
      type: r.id === '07' ? 'Provincia Constitucional' : 'Departamento',
      macroRegion: r.macroRegion,
      capital: r.capital,
      tagline: r.tagline,
      highlights: r.highlights || [],
      color: r.color,
    })),
  };
}

const adm1Cache = new Map();
const adm1Pending = new Map();

export const PERU_COUNTRY_DATA = buildBundledPeruData();
adm1Cache.set('604', PERU_COUNTRY_DATA);

export function getCachedCountryAdm1(countryId) {
  const key = /^\d+$/.test(String(countryId || '')) ? String(countryId).padStart(3, '0') : String(countryId || '');
  return adm1Cache.get(key) || null;
}

/**
 * Loads the ADM1 states/provinces map bundle for ANY of the 176 countries in the world.
 * Uses static ./maps/adm1/{id}.json (works both over HTTPS and offline inside Capacitor Android APK).
 */
export async function loadCountryAdm1(countryId) {
  const raw = String(countryId || '604');
  const key = /^\d+$/.test(raw) ? raw.padStart(3, '0') : raw;
  if (adm1Cache.has(key)) return adm1Cache.get(key);
  if (adm1Pending.has(key)) return adm1Pending.get(key);

  const meta = getCountryMeta(key);
  const promise = (async () => {
    const resp = await fetch(`./maps/adm1/${encodeURIComponent(key)}.json`);
    if (!resp.ok) {
      throw new Error(`No se encontró el mapa detallado para ${meta.name} (${key})`);
    }
    const data = await resp.json();
    const iso2 = data.iso2 || meta.iso2;
    const normalized = {
      ...data,
      countryId: key,
      iso2,
      name: meta.name || data.name,
      flag: meta.flag || data.flag || '🌍',
      continent: meta.continent || 'Mundo',
      divisionLabel: data.divisionLabel || meta.divisionLabel || 'regiones',
      isCuratedPeru: false,
      regionsList: (data.features || []).map((f) => ({
        id: f.properties.id,
        scopeKey: getRegionScopeKey(iso2, f.properties.id),
        name: f.properties.name,
        localName: f.properties.localName || '',
        type: f.properties.type || '',
        macroRegion: f.properties.macroRegion || meta.continent || '',
        color: f.properties.color || '#1E6FA8',
      })),
    };
    adm1Cache.set(key, normalized);
    adm1Pending.delete(key);
    return normalized;
  })().catch((err) => {
    adm1Pending.delete(key);
    throw err;
  });

  adm1Pending.set(key, promise);
  return promise;
}
