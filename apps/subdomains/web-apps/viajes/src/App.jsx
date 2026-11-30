import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapIcon,
  Grid,
  Globe2,
  BookOpen,
  Download,
  Upload,
  X,
  Star,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Pencil,
  Check,
  HardDriveDownload,
  Crown,
  LogIn,
  LogOut,
  Plus,
  Search,
  Loader2,
} from 'lucide-react';
import CountryPhotoMap from './components/CountryPhotoMap';
import CountryStoryGrid from './components/CountryStoryGrid';
import CountrySwitcherMenu from './components/CountrySwitcherMenu';
import WorldScratchMap from './components/WorldScratchMap';
import RegionAlbumDrawer from './components/RegionAlbumDrawer';
import MemoryTimeline from './components/MemoryTimeline';
import AuthModal from './components/AuthModal';
import UpgradeModal from './components/UpgradeModal';
import AdSenseBanner from './components/AdSenseBanner';
import { TOTAL_PERU_DISTRICTS, normalizeText } from './data/peruCatalog';
import {
  ALL_WORLD_COUNTRIES,
  PERU_COUNTRY_DATA,
  WORLD_COUNTRY_META,
  getCachedCountryAdm1,
  getCountryMeta,
  getRegionScopeKey,
  loadCountryAdm1,
} from './data/worldCatalog';
import {
  DEFAULT_ALBUM_STATE,
  loadAlbumData,
  saveAlbumState,
  savePhotoRecord,
  deletePhotoRecord,
  replaceAllAlbumData,
} from './utils/storage';
import {
  exportCountryPosterPNG,
  exportCountryStoryPNG,
  exportWorldMapPNG,
} from './utils/exportPosters';
import { apiFetch } from './utils/mobileBridge';

// Reverse lookup: ISO2 ("PE", "RU", "US", ...) -> Country ID ("604", "643", "840", ...)
const COUNTRY_ID_BY_ISO2 = {};
for (const c of Object.values(WORLD_COUNTRY_META)) {
  if (c.iso2 && !COUNTRY_ID_BY_ISO2[c.iso2]) {
    COUNTRY_ID_BY_ISO2[c.iso2] = c.id;
  }
}

export default function App() {
  const [albumState, setAlbumState] = useState(DEFAULT_ALBUM_STATE);
  const [photos, setPhotos] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Navigation: 'country_map' | 'story_grid' | 'world_map' | 'timeline'
  const [activeTab, setActiveTab] = useState('country_map');

  // Active Country Detailed Map (100% of 176 world countries supported!)
  const [activeCountryId, setActiveCountryId] = useState('604'); // Peru default
  const [activeCountryData, setActiveCountryData] = useState(PERU_COUNTRY_DATA);
  const [loadingCountryMap, setLoadingCountryMap] = useState(false);
  const [countryLoadError, setCountryLoadError] = useState('');

  // Selected Region ID per country (remembered per country when switching!)
  const [selectedRegionByCountry, setSelectedRegionByCountry] = useState({ '604': '08' });
  const [regionQuickSearch, setRegionQuickSearch] = useState('');
  const [showAddCountryModal, setShowAddCountryModal] = useState(false);
  const [addCountryQuery, setAddCountryQuery] = useState('');

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedWorldCountry, setSelectedWorldCountry] = useState({
    id: '604',
    ...getCountryMeta('604'),
  });

  // Profile name editor modal
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [prefixDraft, setPrefixDraft] = useState('');

  // Auth, Plan & Billing state
  const [user, setUser] = useState(null);
  const [limits, setLimits] = useState({
    plan: 'free',
    maxRegionsWithPhotos: 5,
    maxPhotosPerRegion: 3,
    adsEnabled: true,
    watermarkOnExport: true,
  });
  const [googleOAuthEnabled, setGoogleOAuthEnabled] = useState(true);
  const [billingConfig, setBillingConfig] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [upgradeModalState, setUpgradeModalState] = useState({
    open: false,
    reason: null,
    regionName: '',
  });

  // Lightbox & export state
  const [lightboxPhotoId, setLightboxPhotoId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);
  const backupInputRef = useRef(null);

  const isPro = user?.plan === 'pro';

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3600);
  };

  useEffect(() => {
    loadAlbumData().then(({ state, photos: savedPhotos }) => {
      setAlbumState(state);
      setPhotos(savedPhotos);
      if (state.lastCountryId && WORLD_COUNTRY_META[state.lastCountryId]) {
        setActiveCountryId(state.lastCountryId);
      }
      setLoaded(true);
    });

    apiFetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setUser(data.user || null);
        if (data.limits) setLimits(data.limits);
        setGoogleOAuthEnabled(Boolean(data.googleOAuthEnabled));
        if (data.user?.name) {
          setAlbumState((prev) => {
            if (prev.profile.travelerName === 'Percy' || prev.profile.travelerName === 'Viajero') {
              const firstName = data.user.name.split(' ')[0];
              const next = { ...prev, profile: { ...prev.profile, travelerName: firstName } };
              saveAlbumState(next);
              return next;
            }
            return prev;
          });
        }
      })
      .catch(() => {});

    apiFetch('/api/billing/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) setBillingConfig(data);
      })
      .catch(() => {});

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const oauth = params.get('oauth');
      const oauthErr = params.get('oauth_error');
      if (oauth === 'google') {
        showToast(
          params.get('welcome') === '1'
            ? '¡Bienvenido con Google! Tu cuenta MapaVivo está lista.'
            : 'Sesión iniciada con Google correctamente.'
        );
        window.history.replaceState({}, '', window.location.pathname);
      } else if (oauthErr) {
        showToast(
          oauthErr === 'access_denied'
            ? 'Cancelaste el inicio de sesión con Google.'
            : `No se pudo completar el acceso con Google (${oauthErr}).`
        );
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, []);

  // Load ADM1 map bundle whenever activeCountryId changes
  useEffect(() => {
    let cancelled = false;
    setCountryLoadError('');
    setRegionQuickSearch('');

    const cached = getCachedCountryAdm1(activeCountryId);
    if (cached) {
      setActiveCountryData(cached);
      setLoadingCountryMap(false);
      setSelectedRegionByCountry((prev) => {
        if (prev[activeCountryId]) return prev;
        const firstId = cached.isCuratedPeru ? '08' : cached.regionsList?.[0]?.id || '';
        return { ...prev, [activeCountryId]: firstId };
      });
      return;
    }

    setLoadingCountryMap(true);
    loadCountryAdm1(activeCountryId)
      .then((data) => {
        if (cancelled) return;
        setActiveCountryData(data);
        setLoadingCountryMap(false);
        setSelectedRegionByCountry((prev) => {
          if (prev[activeCountryId] && data.regionsList.some((r) => r.id === prev[activeCountryId])) {
            return prev;
          }
          // Pick an iconic default or first region
          const firstId = data.regionsList?.[0]?.id || '';
          return { ...prev, [activeCountryId]: firstId };
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed loading country ADM1 map:', err);
        setCountryLoadError(err?.message || 'No se pudo cargar el mapa detallado de este país.');
        setLoadingCountryMap(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCountryId]);

  const updateAlbumState = (updater) => {
    setAlbumState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveAlbumState(next);
      return next;
    });
  };

  const photosById = useMemo(
    () => Object.fromEntries(photos.map((p) => [p.id, p])),
    [photos]
  );

  const photosByScope = useMemo(() => {
    const map = {};
    for (const p of photos) {
      if (!map[p.scopeKey]) map[p.scopeKey] = [];
      map[p.scopeKey].push(p);
    }
    return map;
  }, [photos]);

  const usedPhotoRegionsCount = useMemo(
    () => Object.values(photosByScope).filter((arr) => arr.length > 0).length,
    [photosByScope]
  );

  /**
   * Computes visited sub-region count, total photos, and best cover photo for EVERY country in the world!
   * Synchronizes World Map colors/covers automatically whenever you edit ANY state/province/department.
   */
  const countryProgressById = useMemo(() => {
    const prog = {};
    const ensure = (cid) => {
      if (!prog[cid]) prog[cid] = { visitedKeys: new Set(), totalPhotos: 0, coverPhoto: null };
      return prog[cid];
    };

    // Scan sub-regions (e.g., "PE-08", "RU-MOW", "US-CA")
    for (const [scopeKey, st] of Object.entries(albumState.regions || {})) {
      const dashIdx = scopeKey.indexOf('-');
      if (dashIdx <= 0) continue;
      const iso2 = scopeKey.slice(0, dashIdx);
      const cid = COUNTRY_ID_BY_ISO2[iso2];
      if (!cid) continue;
      const entry = ensure(cid);
      const regPhotos = photosByScope[scopeKey] || [];
      if (st?.visited || regPhotos.length > 0 || (st?.visitedDistricts?.length || 0) > 0) {
        entry.visitedKeys.add(scopeKey);
      }
      if (!entry.coverPhoto) {
        const cov = (st?.coverPhotoId && photosById[st.coverPhotoId]) || regPhotos[0] || null;
        if (cov) entry.coverPhoto = cov;
      }
    }

    // Scan all photos (region-level AND country-level)
    for (const p of photos) {
      let cid = p.countryId;
      if (!cid && p.scopeKey?.startsWith('WORLD-')) {
        cid = p.scopeKey.slice(6);
      } else if (!cid && p.scopeKey?.includes('-')) {
        const iso2 = p.scopeKey.split('-')[0];
        cid = COUNTRY_ID_BY_ISO2[iso2];
      }
      if (!cid) continue;
      const entry = ensure(cid);
      entry.totalPhotos += 1;
      if (!p.scopeKey?.startsWith('WORLD-')) {
        entry.visitedKeys.add(p.scopeKey);
      }
      if (!entry.coverPhoto) {
        entry.coverPhoto = p;
      }
    }

    const result = {};
    for (const [cid, data] of Object.entries(prog)) {
      result[cid] = {
        visitedRegions: data.visitedKeys.size,
        totalPhotos: data.totalPhotos,
        coverPhoto: data.coverPhoto,
      };
    }
    return result;
  }, [albumState.regions, photos, photosById, photosByScope]);

  /**
   * Dynamic list of countries that appear in the user's Country Maps menu!
   * Includes: Peru by default + all pinned countries + EVERY country marked visited on World Map
   * + EVERY country with state visits/photos + the active country.
   */
  const myMenuCountryIds = useMemo(() => {
    const ordered = [];
    const add = (id) => {
      if (!id || !WORLD_COUNTRY_META[id]) return;
      if (!ordered.includes(id)) ordered.push(id);
    };

    for (const id of albumState.pinnedCountries || ['604']) add(id);
    add(activeCountryId);

    for (const [cid, st] of Object.entries(albumState.countries || {})) {
      if (st?.visited || (st?.cities || []).length > 0 || (photosByScope[`WORLD-${cid}`] || []).length > 0) {
        add(cid);
      }
    }
    for (const [cid, prog] of Object.entries(countryProgressById)) {
      if (prog.visitedRegions > 0 || prog.totalPhotos > 0) {
        add(cid);
      }
    }
    if (ordered.length === 0) add('604');
    return ordered;
  }, [albumState.pinnedCountries, albumState.countries, activeCountryId, countryProgressById, photosByScope]);

  const openCountryDetailed = (countryId, optionalRegionId = null) => {
    const meta = getCountryMeta(countryId);
    const id = meta.id;
    setActiveCountryId(id);
    setSelectedWorldCountry(meta);
    if (optionalRegionId) {
      setSelectedRegionByCountry((prev) => ({ ...prev, [id]: optionalRegionId }));
    }
    updateAlbumState((prev) => {
      const pinned = Array.isArray(prev.pinnedCountries) ? prev.pinnedCountries : ['604'];
      const nextPinned = pinned.includes(id) ? pinned : [...pinned, id];
      return { ...prev, pinnedCountries: nextPinned, lastCountryId: id };
    });
    setActiveTab('country_map');
    setMobileDrawerOpen(Boolean(optionalRegionId));
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setLimits({
      plan: 'free',
      maxRegionsWithPhotos: 5,
      maxPhotosPerRegion: 3,
      adsEnabled: true,
      watermarkOnExport: true,
    });
    showToast('Sesión cerrada');
  };

  // Current active country stats
  const activeCountryRegions = activeCountryData?.regionsList || [];
  const activeCountryVisitedCount = useMemo(
    () =>
      activeCountryRegions.filter((r) => {
        const st = albumState.regions[r.scopeKey];
        return Boolean(
          st?.visited ||
            (photosByScope[r.scopeKey] || []).length > 0 ||
            (st?.visitedDistricts?.length || 0) > 0
        );
      }).length,
    [activeCountryRegions, albumState.regions, photosByScope]
  );

  const activeCountryPlacesVisited = useMemo(
    () =>
      activeCountryRegions.reduce(
        (sum, r) => sum + (albumState.regions[r.scopeKey]?.visitedDistricts?.length || 0),
        0
      ),
    [activeCountryRegions, albumState.regions]
  );

  const selectedRegionId =
    selectedRegionByCountry[activeCountryId] ||
    (activeCountryData?.isCuratedPeru ? '08' : activeCountryRegions[0]?.id || '');

  const selectedRegionMeta = useMemo(
    () => activeCountryRegions.find((r) => r.id === selectedRegionId) || activeCountryRegions[0] || null,
    [activeCountryRegions, selectedRegionId]
  );

  const handleUpdateCountryRegion = (countryData, regionId, patch) => {
    if (!countryData || !regionId) return;
    const key = getRegionScopeKey(countryData.iso2, regionId);
    const cid = countryData.countryId;
    updateAlbumState((prev) => {
      const nextRegion = { ...(prev.regions[key] || {}), ...patch };
      const nextRegions = { ...prev.regions, [key]: nextRegion };
      const pinned = Array.isArray(prev.pinnedCountries) ? prev.pinnedCountries : ['604'];
      const nextPinned = nextRegion.visited && !pinned.includes(cid) ? [...pinned, cid] : pinned;
      const nextCountries = nextRegion.visited
        ? { ...prev.countries, [cid]: { ...(prev.countries[cid] || {}), visited: true } }
        : prev.countries;
      return { ...prev, regions: nextRegions, countries: nextCountries, pinnedCountries: nextPinned };
    });
  };

  const handleUpdateWorldCountry = (countryId, patch) => {
    const meta = getCountryMeta(countryId);
    const wasInMenu = myMenuCountryIds.includes(countryId);
    updateAlbumState((prev) => {
      const nextCountry = { ...(prev.countries[countryId] || {}), ...patch };
      const pinned = Array.isArray(prev.pinnedCountries) ? prev.pinnedCountries : ['604'];
      const nextPinned =
        nextCountry.visited && !pinned.includes(countryId) ? [...pinned, countryId] : pinned;
      return {
        ...prev,
        countries: {
          ...prev.countries,
          [countryId]: nextCountry,
        },
        pinnedCountries: nextPinned,
      };
    });
    if (patch.visited && !wasInMenu) {
      showToast(
        `${meta.flag} ${meta.name} agregado al menú de mapas (${meta.regionCount} ${meta.divisionLabel})`
      );
    }
  };

  const handleAddPhotos = async (mode, id, newPhotos, taggedPlace) => {
    for (const p of newPhotos) {
      await savePhotoRecord(p);
    }
    setPhotos((prev) => [...newPhotos, ...prev]);

    const firstId = newPhotos[0]?.id;
    if (mode === 'region' && activeCountryData) {
      const key = getRegionScopeKey(activeCountryData.iso2, id);
      const cid = activeCountryData.countryId;
      updateAlbumState((prev) => {
        const cur = prev.regions[key] || {};
        const curDist = cur.visitedDistricts || [];
        const nextDist =
          taggedPlace && !curDist.includes(taggedPlace) ? [taggedPlace, ...curDist] : curDist;
        const pinned = Array.isArray(prev.pinnedCountries) ? prev.pinnedCountries : ['604'];
        const nextPinned = pinned.includes(cid) ? pinned : [...pinned, cid];
        return {
          ...prev,
          regions: {
            ...prev.regions,
            [key]: {
              ...cur,
              visited: true,
              coverPhotoId: cur.coverPhotoId || firstId,
              visitedDistricts: nextDist,
            },
          },
          countries: {
            ...prev.countries,
            [cid]: { ...(prev.countries[cid] || {}), visited: true },
          },
          pinnedCountries: nextPinned,
        };
      });
    } else {
      updateAlbumState((prev) => {
        const cur = prev.countries[id] || {};
        const curCities = cur.cities || [];
        const nextCities =
          taggedPlace && !curCities.includes(taggedPlace) ? [taggedPlace, ...curCities] : curCities;
        const pinned = Array.isArray(prev.pinnedCountries) ? prev.pinnedCountries : ['604'];
        const nextPinned = pinned.includes(id) ? pinned : [...pinned, id];
        return {
          ...prev,
          countries: {
            ...prev.countries,
            [id]: {
              ...cur,
              visited: true,
              coverPhotoId: cur.coverPhotoId || firstId,
              cities: nextCities,
            },
          },
          pinnedCountries: nextPinned,
        };
      });
    }
    showToast(
      newPhotos.length === 1
        ? 'Recuerdo agregado al mapa y al álbum'
        : `${newPhotos.length} recuerdos agregados al álbum`
    );
  };

  const handleUpdatePhoto = async (photoId, patch) => {
    const existing = photosById[photoId];
    if (!existing) return;
    const updated = { ...existing, ...patch };
    await savePhotoRecord(updated);
    setPhotos((prev) => prev.map((p) => (p.id === photoId ? updated : p)));
  };

  const handleDeletePhoto = async (photoId) => {
    await deletePhotoRecord(photoId);
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    if (lightboxPhotoId === photoId) setLightboxPhotoId(null);
    showToast('Foto eliminada');
  };

  const openProfileEditor = () => {
    setNameDraft(albumState.profile.travelerName || '');
    setPrefixDraft(albumState.profile.mapPrefix || 'Los viajes de');
    setEditingProfile(true);
  };

  const saveProfileEditor = (e) => {
    e.preventDefault();
    updateAlbumState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        travelerName: nameDraft.trim() || 'Viajero',
        mapPrefix: prefixDraft.trim() || 'Los viajes de',
      },
    }));
    setEditingProfile(false);
    showToast('Nombre actualizado en tu cuadro');
  };

  const handlePrimaryExport = async (customStoryRegions = null) => {
    setExporting(true);
    try {
      const watermark = !isPro;
      if (activeTab === 'story_grid') {
        await exportCountryStoryPNG({
          countryData: activeCountryData,
          displayRegions: Array.isArray(customStoryRegions) ? customStoryRegions : null,
          profile: albumState.profile,
          regionsState: albumState.regions,
          photosById,
          photosByScope,
          watermark,
        });
        showToast(
          isPro
            ? `Story Ultra HD de ${activeCountryData.name} sin marca descargada`
            : `Story 1080×1920 de ${activeCountryData.name} descargada`
        );
      } else if (activeTab === 'world_map') {
        await exportWorldMapPNG({
          profile: albumState.profile,
          countriesState: albumState.countries,
          countryProgressById,
          photosById,
          photosByScope,
          watermark,
        });
        showToast(isPro ? 'Mapa Mundial HD sin marca descargado' : 'Mapa Mundial descargado');
      } else {
        await exportCountryPosterPNG({
          countryData: activeCountryData,
          profile: albumState.profile,
          regionsState: albumState.regions,
          photosById,
          photosByScope,
          watermark,
        });
        showToast(
          isPro
            ? `Cuadro HD de ${activeCountryData.name} sin marca descargado`
            : `Cuadro de ${activeCountryData.name} descargado`
        );
      }
    } catch (err) {
      console.error('Export failed:', err);
      showToast('No se pudo generar la imagen. Intenta de nuevo.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportBackupJson = () => {
    const payload = {
      app: 'MapaVivo',
      version: 2,
      exportedAt: new Date().toISOString(),
      state: albumState,
      photos,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MapaVivo-Respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON guardado');
  };

  const handleImportBackupJson = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed?.state || !Array.isArray(parsed?.photos)) {
        throw new Error('Archivo inválido');
      }
      await replaceAllAlbumData(parsed.state, parsed.photos);
      setAlbumState(parsed.state);
      setPhotos(parsed.photos);
      showToast(`Álbum restaurado (${parsed.photos.length} fotos)`);
    } catch {
      showToast('El archivo de respaldo no es válido');
    }
  };

  const filteredQuickRegions = useMemo(() => {
    const q = normalizeText(regionQuickSearch);
    if (!q) return activeCountryRegions;
    return activeCountryRegions.filter(
      (r) =>
        normalizeText(r.name).includes(q) ||
        normalizeText(r.localName || '').includes(q) ||
        normalizeText(r.type || '').includes(q)
    );
  }, [activeCountryRegions, regionQuickSearch]);

  const addCountryResults = useMemo(() => {
    const q = normalizeText(addCountryQuery);
    if (!q) return ALL_WORLD_COUNTRIES;
    return ALL_WORLD_COUNTRIES.filter(
      (c) =>
        normalizeText(c.name).includes(q) ||
        normalizeText(c.continent).includes(q) ||
        normalizeText(c.iso2).includes(q)
    );
  }, [addCountryQuery]);

  const lightboxIndex = lightboxPhotoId ? photos.findIndex((p) => p.id === lightboxPhotoId) : -1;
  const lightboxPhoto = lightboxIndex >= 0 ? photos[lightboxIndex] : null;

  const isWorldTab = activeTab === 'world_map';
  const drawerMode = isWorldTab ? 'world' : 'region';
  const activeRegionId = isWorldTab ? selectedWorldCountry.id : selectedRegionId;
  const activeScopeKey = isWorldTab
    ? `WORLD-${selectedWorldCountry.id}`
    : getRegionScopeKey(activeCountryData?.iso2 || 'PE', selectedRegionId);
  const activeEntryState = isWorldTab
    ? albumState.countries[selectedWorldCountry.id] || {}
    : albumState.regions[activeScopeKey] || {};

  const activeCountryMeta = getCountryMeta(activeCountryId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#141923] pb-20 md:pb-0">
      {/* Studio Header */}
      <header className="sticky top-0 z-40 bg-[#F7F6F2]/92 backdrop-blur-md border-b border-slate-200/80 pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#141923] text-[#F6E2B3] flex items-center justify-center font-serif font-bold text-lg shrink-0">
              M
            </div>
            <div className="min-w-0">
              <div className="font-serif font-semibold text-base sm:text-lg leading-none text-[#141923] truncate">
                MapaVivo
              </div>
              <div className="text-[11px] text-slate-500 hidden sm:block">
                Álbum fotográfico · 176 países y sus estados
              </div>
            </div>
          </div>

          {/* Main View Switcher with Dynamic Country Map Menu */}
          <nav
            aria-label="Vistas del álbum"
            className="hidden md:flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/90 shadow-xs"
          >
            <CountrySwitcherMenu
              activeTab={activeTab}
              activeCountryId={activeCountryId}
              myCountryIds={myMenuCountryIds}
              countryProgressById={countryProgressById}
              onSelectCountryMap={(cid) => openCountryDetailed(cid)}
              onOpenWorldMap={() => setActiveTab('world_map')}
            />

            {[
              { id: 'story_grid', label: 'Círculos Story', icon: Grid },
              { id: 'world_map', label: 'Mapa Mundial', icon: Globe2 },
              { id: 'timeline', label: `Álbum (${photos.length})`, icon: BookOpen },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-[#141923] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#141923] hover:bg-slate-100/70'
                  }`}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isPro && (
              <button
                type="button"
                onClick={() => setUpgradeModalState({ open: true, reason: null, regionName: '' })}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#B58A4A] to-[#986F33] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition active:scale-95"
              >
                <Crown size={13} />
                <span className="hidden sm:inline">Viajero Pro</span>
                <span className="sm:hidden">Pro</span>
              </button>
            )}

            {user ? (
              <div className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl bg-white border border-slate-200">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-6 h-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-[#141923] text-white text-[11px] font-bold flex items-center justify-center">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden xl:inline text-xs font-semibold text-[#141923] max-w-[96px] truncate">
                  {user.name}
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                    isPro ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isPro ? 'Pro' : 'Gratis'}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-slate-500 text-xs font-semibold text-[#141923] inline-flex items-center gap-1.5 transition"
              >
                <LogIn size={13} />
                <span>Entrar</span>
              </button>
            )}

            <button
              type="button"
              onClick={openProfileEditor}
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-400 text-xs font-semibold text-[#141923] transition"
              title="Cambiar nombre grabado en tu mapa"
            >
              <Pencil size={12} className="text-[#B58A4A]" />
              <span className="max-w-[90px] truncate">{albumState.profile.travelerName}</span>
            </button>

            <button
              type="button"
              onClick={handleExportBackupJson}
              title="Guardar respaldo del álbum (.json)"
              aria-label="Guardar respaldo"
              className="p-2 rounded-xl bg-white border border-slate-200 hover:border-slate-400 text-slate-600 hover:text-[#141923] transition"
            >
              <HardDriveDownload size={15} />
            </button>

            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              title="Restaurar respaldo (.json)"
              aria-label="Restaurar respaldo"
              className="p-2 rounded-xl bg-white border border-slate-200 hover:border-slate-400 text-slate-600 hover:text-[#141923] transition"
            >
              <Upload size={15} />
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                handleImportBackupJson(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              disabled={exporting || loadingCountryMap}
              onClick={() => handlePrimaryExport()}
              className="px-3.5 py-2 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition active:scale-95 disabled:opacity-50"
            >
              <Download size={14} className="text-[#D4AF6A]" />
              <span className="hidden sm:inline">
                {exporting
                  ? 'Generando...'
                  : activeTab === 'story_grid'
                    ? 'Exportar Story'
                    : activeTab === 'world_map'
                      ? 'Exportar Mundo'
                      : `Exportar ${activeCountryMeta.name}`}
              </span>
              <span className="sm:hidden">HD</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {!loaded ? (
          <div className="py-24 text-center text-sm text-slate-500">Cargando tu álbum de viajes...</div>
        ) : activeTab === 'timeline' ? (
          <MemoryTimeline
            photos={photos}
            onOpenLightbox={(photo) => setLightboxPhotoId(photo.id)}
            onSelectDestination={(countryId, regionId) => openCountryDetailed(countryId, regionId)}
            onToggleFavorite={(photoId, fav) => handleUpdatePhoto(photoId, { favorite: fav })}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_415px] gap-6 items-start">
            {/* LEFT CANVAS */}
            <section className="space-y-4 min-w-0">
              {/* Dynamic "Mis países" Horizontal Switcher Bar (Visible on Country Map & Story Grid on BOTH Desktop & Mobile!) */}
              {(activeTab === 'country_map' || activeTab === 'story_grid') && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 thin-scroll">
                  {myMenuCountryIds.map((cid) => {
                    const meta = getCountryMeta(cid);
                    const prog = countryProgressById[cid];
                    const active = cid === activeCountryId;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => openCountryDetailed(cid)}
                        className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                          active
                            ? 'bg-[#141923] text-white border-[#141923] shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <span>{meta.flag}</span>
                        <span>{meta.name}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                            active
                              ? 'bg-white/15 text-[#F6E2B3]'
                              : prog?.visitedRegions > 0
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {prog?.visitedRegions || 0}/{meta.regionCount}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setAddCountryQuery('');
                      setShowAddCountryModal(true);
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-[#B58A4A] text-[#986F33] bg-amber-50/60 hover:bg-amber-50 inline-flex items-center gap-1 transition"
                  >
                    <Plus size={13} />
                    <span>Agregar país</span>
                  </button>
                </div>
              )}

              {/* Studio Bar for Active Country Map */}
              {activeTab === 'country_map' && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                  <div>
                    <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] flex items-center gap-2">
                      <span>{activeCountryMeta.flag}</span>
                      <span>
                        {albumState.profile.mapPrefix} {albumState.profile.travelerName} ·{' '}
                        {activeCountryMeta.name}
                      </span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeCountryVisitedCount} de {activeCountryRegions.length}{' '}
                      {activeCountryMeta.divisionLabel}
                      {activeCountryData?.isCuratedPeru
                        ? ` · ${activeCountryPlacesVisited} de ${TOTAL_PERU_DISTRICTS.toLocaleString('es-PE')} distritos del Perú`
                        : activeCountryPlacesVisited > 0
                          ? ` · ${activeCountryPlacesVisited} lugares visitados`
                          : ` · Toca cualquier territorio para subir tus recuerdos`}
                    </p>
                  </div>

                  {/* Frame & Surface Switchers */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-semibold">
                      {[
                        { id: 'oak', label: 'Madera' },
                        { id: 'black', label: 'Negro' },
                        { id: 'none', label: 'Limpio' },
                      ].map((fr) => (
                        <button
                          key={fr.id}
                          type="button"
                          onClick={() =>
                            updateAlbumState((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, frameStyle: fr.id },
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg transition ${
                            albumState.profile.frameStyle === fr.id
                              ? 'bg-[#141923] text-white'
                              : 'text-slate-600 hover:text-[#141923]'
                          }`}
                        >
                          {fr.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateAlbumState((prev) => ({
                          ...prev,
                          profile: {
                            ...prev.profile,
                            mapSurface:
                              prev.profile.mapSurface === 'obsidian' ? 'paper' : 'obsidian',
                          },
                        }))
                      }
                      className="p-2 rounded-xl bg-white border border-slate-200 hover:border-slate-400 text-slate-700 transition"
                      title={
                        albumState.profile.mapSurface === 'obsidian'
                          ? 'Fondo papel blanco'
                          : 'Fondo oscuro galería'
                      }
                    >
                      {albumState.profile.mapSurface === 'obsidian' ? (
                        <Sun size={14} />
                      ) : (
                        <Moon size={14} />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Active Country Map View */}
              {activeTab === 'country_map' && (
                <>
                  {/* Quick States/Regions Search & Pill Selector (Desktop for big countries + Mobile always!) */}
                  {activeCountryRegions.length > 1 && (
                    <div
                      className={`space-y-2 ${
                        activeCountryRegions.length <= 26 ? 'lg:hidden' : ''
                      }`}
                    >
                      {activeCountryRegions.length > 26 && (
                        <div className="relative max-w-sm">
                          <Search
                            size={13}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            type="text"
                            value={regionQuickSearch}
                            onChange={(e) => setRegionQuickSearch(e.target.value)}
                            placeholder={`Buscar entre los ${activeCountryRegions.length} ${activeCountryMeta.divisionLabel} de ${activeCountryMeta.name}...`}
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-[#141923] placeholder:text-slate-400 focus:outline-none focus:border-[#B58A4A]"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 thin-scroll">
                        {filteredQuickRegions.slice(0, 60).map((reg) => {
                          const visited = Boolean(
                            albumState.regions[reg.scopeKey]?.visited ||
                              (photosByScope[reg.scopeKey] || []).length > 0
                          );
                          const isSel = selectedRegionId === reg.id;
                          return (
                            <button
                              key={reg.id}
                              type="button"
                              onClick={() => {
                                setSelectedRegionByCountry((prev) => ({
                                  ...prev,
                                  [activeCountryId]: reg.id,
                                }));
                                setMobileDrawerOpen(true);
                              }}
                              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                                isSel
                                  ? 'bg-[#141923] text-white border-[#141923]'
                                  : visited
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              {visited ? '✓ ' : ''}
                              {reg.name}
                            </button>
                          );
                        })}
                        {filteredQuickRegions.length > 60 && (
                          <span className="shrink-0 text-[11px] text-slate-400 px-2">
                            +{filteredQuickRegions.length - 60} más (usa el buscador)
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {loadingCountryMap ? (
                    <div className="py-24 bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-500">
                      <Loader2 size={26} className="animate-spin text-[#B58A4A]" />
                      <div className="text-sm font-medium">
                        Cargando mapa detallado de {activeCountryMeta.flag} {activeCountryMeta.name} (
                        {activeCountryMeta.regionCount} {activeCountryMeta.divisionLabel})...
                      </div>
                    </div>
                  ) : countryLoadError ? (
                    <div className="py-16 px-6 bg-white border border-rose-200 rounded-2xl text-center space-y-2">
                      <p className="text-sm font-semibold text-rose-700">{countryLoadError}</p>
                      <button
                        type="button"
                        onClick={() => openCountryDetailed('604')}
                        className="px-4 py-2 rounded-xl bg-[#141923] text-white text-xs font-semibold"
                      >
                        Volver al mapa de Perú
                      </button>
                    </div>
                  ) : (
                    <CountryPhotoMap
                      countryData={activeCountryData}
                      profile={albumState.profile}
                      regionsState={albumState.regions}
                      photosById={photosById}
                      photosByScope={photosByScope}
                      selectedRegionId={selectedRegionId}
                      onSelectRegion={(id) => {
                        setSelectedRegionByCountry((prev) => ({
                          ...prev,
                          [activeCountryId]: id,
                        }));
                        setMobileDrawerOpen(true);
                      }}
                      onEditName={openProfileEditor}
                    />
                  )}
                </>
              )}

              {/* Story Circles View (works for ALL 176 countries!) */}
              {activeTab === 'story_grid' && (
                <CountryStoryGrid
                  countryData={activeCountryData}
                  profile={albumState.profile}
                  regionsState={albumState.regions}
                  photosById={photosById}
                  photosByScope={photosByScope}
                  selectedRegionId={selectedRegionId}
                  onSelectRegion={(id) => {
                    setSelectedRegionByCountry((prev) => ({
                      ...prev,
                      [activeCountryId]: id,
                    }));
                    setMobileDrawerOpen(true);
                  }}
                  onExportStory={(regionsToExport) => handlePrimaryExport(regionsToExport)}
                  exporting={exporting}
                />
              )}

              {/* World Scratch-Off Map */}
              {activeTab === 'world_map' && (
                <WorldScratchMap
                  profile={albumState.profile}
                  countriesState={albumState.countries}
                  countryProgressById={countryProgressById}
                  photosById={photosById}
                  photosByScope={photosByScope}
                  selectedCountryId={selectedWorldCountry.id}
                  onSelectCountry={(id, meta) => {
                    setSelectedWorldCountry(meta);
                    setMobileDrawerOpen(true);
                  }}
                  onOpenCountryDetailed={(cid) => openCountryDetailed(cid)}
                />
              )}

              <AdSenseBanner
                isPro={isPro}
                onUpgrade={() => setUpgradeModalState({ open: true, reason: null, regionName: '' })}
              />
            </section>

            {/* RIGHT PANEL (Desktop Sticky Album Drawer) */}
            <aside className="hidden lg:block sticky top-20">
              <RegionAlbumDrawer
                mode={drawerMode}
                countryData={isWorldTab ? null : activeCountryData}
                regionId={activeRegionId}
                regionMeta={isWorldTab ? null : selectedRegionMeta}
                countryMeta={isWorldTab ? selectedWorldCountry : null}
                countryProgress={isWorldTab ? countryProgressById[selectedWorldCountry.id] : null}
                entryState={activeEntryState}
                photos={photosByScope[activeScopeKey] || []}
                isPro={isPro}
                limits={limits}
                usedPhotoRegionsCount={usedPhotoRegionsCount}
                onRequireUpgrade={(reason, regionName) =>
                  setUpgradeModalState({ open: true, reason, regionName })
                }
                onUpdateEntry={(patch) =>
                  isWorldTab
                    ? handleUpdateWorldCountry(selectedWorldCountry.id, patch)
                    : handleUpdateCountryRegion(activeCountryData, selectedRegionId, patch)
                }
                onAddPhotos={(newPhotos, place) =>
                  handleAddPhotos(drawerMode, activeRegionId, newPhotos, place)
                }
                onUpdatePhoto={handleUpdatePhoto}
                onDeletePhoto={handleDeletePhoto}
                onOpenLightbox={(photo) => setLightboxPhotoId(photo.id)}
                onDrillIntoCountry={(cid) => openCountryDetailed(cid)}
              />
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Slide-Over Album Sheet */}
      {mobileDrawerOpen && activeTab !== 'timeline' && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-center p-2"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <RegionAlbumDrawer
              mode={drawerMode}
              countryData={isWorldTab ? null : activeCountryData}
              regionId={activeRegionId}
              regionMeta={isWorldTab ? null : selectedRegionMeta}
              countryMeta={isWorldTab ? selectedWorldCountry : null}
              countryProgress={isWorldTab ? countryProgressById[selectedWorldCountry.id] : null}
              entryState={activeEntryState}
              photos={photosByScope[activeScopeKey] || []}
              isPro={isPro}
              limits={limits}
              usedPhotoRegionsCount={usedPhotoRegionsCount}
              onRequireUpgrade={(reason, regionName) => {
                setMobileDrawerOpen(false);
                setUpgradeModalState({ open: true, reason, regionName });
              }}
              onUpdateEntry={(patch) =>
                isWorldTab
                  ? handleUpdateWorldCountry(selectedWorldCountry.id, patch)
                  : handleUpdateCountryRegion(activeCountryData, selectedRegionId, patch)
              }
              onAddPhotos={(newPhotos, place) =>
                handleAddPhotos(drawerMode, activeRegionId, newPhotos, place)
              }
              onUpdatePhoto={handleUpdatePhoto}
              onDeletePhoto={handleDeletePhoto}
              onOpenLightbox={(photo) => setLightboxPhotoId(photo.id)}
              onDrillIntoCountry={(cid) => {
                setMobileDrawerOpen(false);
                openCountryDetailed(cid);
              }}
              onClose={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Add Country Modal (All 176 countries searchable on both Mobile & Desktop!) */}
      {showAddCountryModal && (
        <div
          className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddCountryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#141923]">
                  Agregar mapa de país (176 países)
                </h3>
                <p className="text-xs text-slate-500">
                  Todos incluyen sus estados, provincias o regiones con foto recortada
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCountryModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  autoFocus
                  value={addCountryQuery}
                  onChange={(e) => setAddCountryQuery(e.target.value)}
                  placeholder="Busca Rusia, España, EE.UU., Japón, Brasil, México..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-[#141923] focus:outline-none focus:border-[#B58A4A]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto thin-scroll divide-y divide-slate-100 p-2">
              {addCountryResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No se encontró ningún país con "{addCountryQuery}".
                </div>
              ) : (
                addCountryResults.map((c) => {
                  const inMenu = myMenuCountryIds.includes(c.id);
                  const prog = countryProgressById[c.id];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setShowAddCountryModal(false);
                        openCountryDetailed(c.id);
                      }}
                      className="w-full px-3 py-2.5 text-left rounded-xl hover:bg-[#F7F6F2] flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg shrink-0">{c.flag}</span>
                        <span className="min-w-0">
                          <span className="text-xs font-bold text-[#141923] block truncate">
                            {c.name}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            {c.regionCount} {c.divisionLabel} · {c.continent}
                          </span>
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          inMenu
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-[#141923] text-white'
                        }`}
                      >
                        {inMenu
                          ? `En tu menú (${prog?.visitedRegions || 0}/${c.regionCount})`
                          : '+ Abrir mapa'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal (Google OAuth + Email) */}
      {showAuthModal && (
        <AuthModal
          googleOAuthEnabled={googleOAuthEnabled}
          onSuccess={(loggedUser, nextLimits) => {
            setUser(loggedUser);
            if (nextLimits) setLimits(nextLimits);
            setShowAuthModal(false);
            showToast(`¡Bienvenido, ${loggedUser.name}!`);
          }}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {/* Upgrade to Viajero Pro Modal */}
      {upgradeModalState.open && (
        <UpgradeModal
          reason={upgradeModalState.reason}
          regionName={upgradeModalState.regionName}
          user={user}
          billingConfig={billingConfig}
          onRequireLogin={() => {
            setUpgradeModalState((s) => ({ ...s, open: false }));
            setShowAuthModal(true);
          }}
          onLicenseActivated={(updatedUser, nextLimits) => {
            setUser(updatedUser);
            if (nextLimits) setLimits(nextLimits);
            setUpgradeModalState({ open: false, reason: null, regionName: '' });
            showToast('¡Plan Viajero Pro activado! Disfruta fotos y regiones ilimitadas.');
          }}
          onClose={() => setUpgradeModalState({ open: false, reason: null, regionName: '' })}
        />
      )}

      {/* Traveler Name / Frame Inscription Modal */}
      {editingProfile && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProfile(false)}
        >
          <form
            onSubmit={saveProfileEditor}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#141923]">
                Personaliza tu cuadro
              </h3>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Encabezado del sello
                </label>
                <input
                  type="text"
                  value={prefixDraft}
                  onChange={(e) => setPrefixDraft(e.target.value)}
                  placeholder="Los viajes de"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#B58A4A]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Tu nombre (o familia / pareja)
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Ej. Percy, Lucero, Familia Acha..."
                  autoFocus
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#B58A4A]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              <Check size={16} />
              <span>Guardar en mi mapa</span>
            </button>
          </form>
        </div>
      )}

      {/* Full-Screen Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[70] bg-black/92 backdrop-blur-md flex flex-col p-4 sm:p-6"
          onClick={() => setLightboxPhotoId(null)}
        >
          <div
            className="flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold truncate">{lightboxPhoto.title}</h3>
              <div className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="text-[#D4AF6A]" />
                  {lightboxPhoto.districtName
                    ? `${lightboxPhoto.districtName}, ${lightboxPhoto.regionName}`
                    : lightboxPhoto.regionName}
                  {lightboxPhoto.countryName && lightboxPhoto.countryName !== lightboxPhoto.regionName
                    ? ` · ${lightboxPhoto.countryName}`
                    : ''}
                </span>
                {lightboxPhoto.date && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} /> {lightboxPhoto.date}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleUpdatePhoto(lightboxPhoto.id, { favorite: !lightboxPhoto.favorite })
                }
                className={`p-2 rounded-xl border transition ${
                  lightboxPhoto.favorite
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                }`}
              >
                <Star size={16} fill={lightboxPhoto.favorite ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={() => setLightboxPhotoId(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div
            className="flex-1 min-h-0 relative flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {photos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxPhotoId(
                    photos[(lightboxIndex - 1 + photos.length) % photos.length].id
                  )
                }
                className="absolute left-2 sm:left-4 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15"
                aria-label="Foto anterior"
              >
                <ChevronLeft size={22} />
              </button>
            )}

            <img
              src={lightboxPhoto.dataUrl || lightboxPhoto.thumbUrl}
              alt={lightboxPhoto.title}
              className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
            />

            {photos.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxPhotoId(photos[(lightboxIndex + 1) % photos.length].id)}
                className="absolute right-2 sm:right-4 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15"
                aria-label="Foto siguiente"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          {lightboxPhoto.story && (
            <p className="mt-3 text-center text-sm text-slate-200 max-w-2xl mx-auto">
              {lightboxPhoto.story}
            </p>
          )}
        </div>
      )}

      {/* Native-Style Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 px-2 pt-1.5 pb-[calc(env(safe-area-inset-bottom,0px)+8px)] shadow-[0_-6px_24px_rgba(20,25,35,0.08)]"
      >
        <div className="grid grid-cols-4 gap-1">
          {[
            {
              id: 'country_map',
              label: activeCountryMeta.name,
              icon: MapIcon,
              badge: myMenuCountryIds.length > 1 ? myMenuCountryIds.length : 0,
            },
            { id: 'story_grid', label: 'Story', icon: Grid },
            { id: 'world_map', label: 'Mundo', icon: Globe2 },
            { id: 'timeline', label: 'Álbum', icon: BookOpen, badge: photos.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition ${
                  active ? 'text-[#141923] bg-[#F7F6F2]' : 'text-slate-500'
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[10px] font-semibold mt-0.5 max-w-full truncate">
                  {tab.label}
                </span>
                {tab.badge > 0 && (
                  <span className="absolute top-1 right-3 px-1.5 min-w-[16px] h-4 rounded-full bg-[#B58A4A] text-white text-[9px] font-bold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[80] px-4 py-2.5 rounded-full bg-[#141923] text-white text-xs font-semibold shadow-2xl border border-white/10 max-w-[92vw] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}
