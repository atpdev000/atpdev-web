import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map,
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
  Frame,
  Pencil,
  Check,
  HardDriveDownload,
  Crown,
  LogIn,
  LogOut,
} from 'lucide-react';
import PeruPhotoMap from './components/PeruPhotoMap';
import PeruStoryGrid from './components/PeruStoryGrid';
import WorldScratchMap from './components/WorldScratchMap';
import RegionAlbumDrawer from './components/RegionAlbumDrawer';
import MemoryTimeline from './components/MemoryTimeline';
import AuthModal from './components/AuthModal';
import UpgradeModal from './components/UpgradeModal';
import AdSenseBanner from './components/AdSenseBanner';
import { PERU_REGIONS, TOTAL_PERU_DISTRICTS } from './data/peruCatalog';
import { getCountryMeta } from './data/worldCatalog';
import {
  DEFAULT_ALBUM_STATE,
  loadAlbumData,
  saveAlbumState,
  savePhotoRecord,
  deletePhotoRecord,
  replaceAllAlbumData,
} from './utils/storage';
import {
  exportPeruPosterPNG,
  exportPeruStoryPNG,
  exportWorldMapPNG,
} from './utils/exportPosters';
import { apiFetch } from './utils/mobileBridge';

export default function App() {
  const [albumState, setAlbumState] = useState(DEFAULT_ALBUM_STATE);
  const [photos, setPhotos] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Navigation: 'peru_map' | 'story_grid' | 'world_map' | 'timeline'
  const [activeTab, setActiveTab] = useState('peru_map');

  // Selected Region (Peru "01".."25") or Country (World ISO numeric)
  const [selectedPeruId, setSelectedPeruId] = useState('08'); // Cusco selected by default on desktop
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedWorldCountry, setSelectedWorldCountry] = useState({
    id: '604',
    ...getCountryMeta('604'),
  });

  // Profile name editor modal/inline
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
  const [upgradeModalState, setUpgradeModalState] = useState({ open: false, reason: null, regionName: '' });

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
      setLoaded(true);
    });

    // Load authenticated user session & server-side plan limits
    apiFetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setUser(data.user || null);
        if (data.limits) setLimits(data.limits);
        setGoogleOAuthEnabled(Boolean(data.googleOAuthEnabled));
        // If user just signed in with Google and travelerName is still default, adopt their first name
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

    // Handle Google OAuth return notices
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

  // Persist album state changes automatically to IndexedDB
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

  const peruVisitedCount = useMemo(
    () =>
      PERU_REGIONS.filter((r) => {
        const key = `PE-${r.id}`;
        const st = albumState.regions[key];
        return Boolean(st?.visited || (photosByScope[key] || []).length > 0);
      }).length,
    [albumState.regions, photosByScope]
  );

  const totalPeruDistrictsVisited = useMemo(
    () =>
      PERU_REGIONS.reduce(
        (sum, r) => sum + (albumState.regions[`PE-${r.id}`]?.visitedDistricts?.length || 0),
        0
      ),
    [albumState.regions]
  );

  const handleUpdatePeruRegion = (regionId, patch) => {
    const key = `PE-${regionId}`;
    updateAlbumState((prev) => {
      const nextRegion = { ...(prev.regions[key] || {}), ...patch };
      const nextRegions = { ...prev.regions, [key]: nextRegion };
      // Auto-mark Peru in World Map if any Peru department is visited
      const nextCountries = nextRegion.visited
        ? { ...prev.countries, '604': { ...(prev.countries['604'] || {}), visited: true } }
        : prev.countries;
      return { ...prev, regions: nextRegions, countries: nextCountries };
    });
  };

  const handleUpdateWorldCountry = (countryId, patch) => {
    updateAlbumState((prev) => ({
      ...prev,
      countries: {
        ...prev.countries,
        [countryId]: { ...(prev.countries[countryId] || {}), ...patch },
      },
    }));
  };

  const handleAddPhotos = async (mode, id, newPhotos, taggedPlace) => {
    for (const p of newPhotos) {
      await savePhotoRecord(p);
    }
    setPhotos((prev) => [...newPhotos, ...prev]);

    const firstId = newPhotos[0]?.id;
    if (mode === 'peru') {
      const key = `PE-${id}`;
      updateAlbumState((prev) => {
        const cur = prev.regions[key] || {};
        const curDist = cur.visitedDistricts || [];
        const nextDist =
          taggedPlace && !curDist.includes(taggedPlace) ? [taggedPlace, ...curDist] : curDist;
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
            '604': { ...(prev.countries['604'] || {}), visited: true },
          },
        };
      });
    } else {
      updateAlbumState((prev) => {
        const cur = prev.countries[id] || {};
        const curCities = cur.cities || [];
        const nextCities =
          taggedPlace && !curCities.includes(taggedPlace) ? [taggedPlace, ...curCities] : curCities;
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

  const handlePrimaryExport = async () => {
    setExporting(true);
    try {
      const watermark = !isPro;
      if (activeTab === 'story_grid') {
        await exportPeruStoryPNG({
          profile: albumState.profile,
          regionsState: albumState.regions,
          photosById,
          photosByScope,
          watermark,
        });
        showToast(isPro ? 'Story Ultra HD sin marca descargada' : 'Story 1080×1920 descargada (Gratis)');
      } else if (activeTab === 'world_map') {
        await exportWorldMapPNG({
          profile: albumState.profile,
          countriesState: albumState.countries,
          peruVisitedCount,
          photosById,
          photosByScope,
          watermark,
        });
        showToast(isPro ? 'Mapa Mundial HD sin marca descargado' : 'Mapa Mundial descargado (Gratis)');
      } else {
        await exportPeruPosterPNG({
          profile: albumState.profile,
          regionsState: albumState.regions,
          photosById,
          photosByScope,
          watermark,
        });
        showToast(isPro ? 'Cuadro Perú 2400×3120 sin marca descargado' : 'Cuadro Perú HD descargado (Gratis)');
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
      version: 1,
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

  const lightboxIndex = lightboxPhotoId ? photos.findIndex((p) => p.id === lightboxPhotoId) : -1;
  const lightboxPhoto = lightboxIndex >= 0 ? photos[lightboxIndex] : null;

  const isWorldTab = activeTab === 'world_map';
  const drawerMode = isWorldTab ? 'world' : 'peru';
  const activeRegionId = isWorldTab ? selectedWorldCountry.id : selectedPeruId;
  const activeScopeKey = isWorldTab ? `WORLD-${selectedWorldCountry.id}` : `PE-${selectedPeruId}`;
  const activeEntryState = isWorldTab
    ? albumState.countries[selectedWorldCountry.id] || {}
    : albumState.regions[`PE-${selectedPeruId}`] || {};

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#141923] pb-20 md:pb-0">
      {/* Quiet, Refined Studio Header */}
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
                Álbum fotográfico de viajes · Perú y el Mundo
              </div>
            </div>
          </div>

          {/* Main View Switcher */}
          <nav
            aria-label="Vistas del álbum"
            className="hidden md:flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/90 shadow-xs"
          >
            {[
              { id: 'peru_map', label: 'Mapa de Perú', icon: Map },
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

          {/* Actions: Google Login / Account + Viajero Pro + Backup + Export HD */}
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
              disabled={exporting}
              onClick={handlePrimaryExport}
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
                      : 'Exportar Cuadro HD'}
              </span>
              <span className="sm:hidden">HD</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6">
        {!loaded ? (
          <div className="py-24 text-center text-sm text-slate-500">Cargando tu álbum de viajes...</div>
        ) : activeTab === 'timeline' ? (
          <MemoryTimeline
            photos={photos}
            onOpenLightbox={(photo) => setLightboxPhotoId(photo.id)}
            onSelectPeruRegion={(regionId) => {
              setSelectedPeruId(regionId);
              setActiveTab('peru_map');
              setMobileDrawerOpen(true);
            }}
            onToggleFavorite={(photoId, fav) => handleUpdatePhoto(photoId, { favorite: fav })}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_415px] gap-6 items-start">
            {/* LEFT CANVAS: Hero Map or Story Grid */}
            <section className="space-y-4">
              {/* Quiet Studio Bar for Peru Map */}
              {activeTab === 'peru_map' && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                  <div>
                    <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#141923]">
                      {albumState.profile.mapPrefix} {albumState.profile.travelerName}
                    </h1>
                    <p className="text-xs text-slate-500">
                      {peruVisitedCount} de 25 regiones · {totalPeruDistrictsVisited} de {TOTAL_PERU_DISTRICTS.toLocaleString('es-PE')} distritos del Perú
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
                            mapSurface: prev.profile.mapSurface === 'obsidian' ? 'paper' : 'obsidian',
                          },
                        }))
                      }
                      className="p-2 rounded-xl bg-white border border-slate-200 hover:border-slate-400 text-slate-700 transition"
                      title={albumState.profile.mapSurface === 'obsidian' ? 'Fondo papel blanco' : 'Fondo oscuro galería'}
                    >
                      {albumState.profile.mapSurface === 'obsidian' ? <Sun size={14} /> : <Moon size={14} />}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'peru_map' && (
                <>
                  {/* Quick thumb-friendly 25-region selector for mobile phones */}
                  <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 thin-scroll">
                    {PERU_REGIONS.map((reg) => {
                      const key = `PE-${reg.id}`;
                      const visited = Boolean(
                        albumState.regions[key]?.visited || (photosByScope[key] || []).length > 0
                      );
                      const isSel = selectedPeruId === reg.id;
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => {
                            setSelectedPeruId(reg.id);
                            setMobileDrawerOpen(true);
                          }}
                          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                            isSel
                              ? 'bg-[#141923] text-white border-[#141923]'
                              : visited
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {visited ? '✓ ' : ''}
                          {reg.name}
                        </button>
                      );
                    })}
                  </div>

                  <PeruPhotoMap
                    profile={albumState.profile}
                    regionsState={albumState.regions}
                    photosById={photosById}
                    photosByScope={photosByScope}
                    selectedRegionId={selectedPeruId}
                    onSelectRegion={(id) => {
                      setSelectedPeruId(id);
                      setMobileDrawerOpen(true);
                    }}
                    onEditName={openProfileEditor}
                  />
                </>
              )}

              {activeTab === 'story_grid' && (
                <PeruStoryGrid
                  profile={albumState.profile}
                  regionsState={albumState.regions}
                  photosById={photosById}
                  photosByScope={photosByScope}
                  selectedRegionId={selectedPeruId}
                  onSelectRegion={(id) => {
                    setSelectedPeruId(id);
                    setMobileDrawerOpen(true);
                  }}
                  onExportStory={handlePrimaryExport}
                  exporting={exporting}
                />
              )}

              {activeTab === 'world_map' && (
                <WorldScratchMap
                  profile={albumState.profile}
                  countriesState={albumState.countries}
                  peruVisitedCount={peruVisitedCount}
                  photosById={photosById}
                  photosByScope={photosByScope}
                  selectedCountryId={selectedWorldCountry.id}
                  onSelectCountry={(id, meta) => {
                    setSelectedWorldCountry(meta);
                    setMobileDrawerOpen(true);
                  }}
                  onOpenPeruDetailed={() => setActiveTab('peru_map')}
                />
              )}

              {/* Non-intrusive AdSense Banner below canvas for Free plan users (0 ads for Pro) */}
              <AdSenseBanner
                isPro={isPro}
                onUpgrade={() => setUpgradeModalState({ open: true, reason: null, regionName: '' })}
              />
            </section>

            {/* RIGHT PANEL (Desktop Sticky Album Drawer) */}
            <aside className="hidden lg:block sticky top-20">
              <RegionAlbumDrawer
                mode={drawerMode}
                regionId={activeRegionId}
                countryMeta={isWorldTab ? selectedWorldCountry : null}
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
                    : handleUpdatePeruRegion(selectedPeruId, patch)
                }
                onAddPhotos={(newPhotos, place) =>
                  handleAddPhotos(drawerMode, activeRegionId, newPhotos, place)
                }
                onUpdatePhoto={handleUpdatePhoto}
                onDeletePhoto={handleDeletePhoto}
                onOpenLightbox={(photo) => setLightboxPhotoId(photo.id)}
                onDrillIntoPeru={() => setActiveTab('peru_map')}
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
              regionId={activeRegionId}
              countryMeta={isWorldTab ? selectedWorldCountry : null}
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
                  : handleUpdatePeruRegion(selectedPeruId, patch)
              }
              onAddPhotos={(newPhotos, place) =>
                handleAddPhotos(drawerMode, activeRegionId, newPhotos, place)
              }
              onUpdatePhoto={handleUpdatePhoto}
              onDeletePhoto={handleDeletePhoto}
              onOpenLightbox={(photo) => setLightboxPhotoId(photo.id)}
              onDrillIntoPeru={() => {
                setMobileDrawerOpen(false);
                setActiveTab('peru_map');
              }}
              onClose={() => setMobileDrawerOpen(false)}
            />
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

      {/* Upgrade to Viajero Pro Modal (Yape/Plin QR + License) */}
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
          <div className="flex items-center justify-between text-white mb-3" onClick={(e) => e.stopPropagation()}>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold truncate">{lightboxPhoto.title}</h3>
              <div className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="text-[#D4AF6A]" />
                  {lightboxPhoto.districtName
                    ? `${lightboxPhoto.districtName}, ${lightboxPhoto.regionName}`
                    : lightboxPhoto.regionName}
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
                onClick={() => handleUpdatePhoto(lightboxPhoto.id, { favorite: !lightboxPhoto.favorite })}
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
                  setLightboxPhotoId(photos[(lightboxIndex - 1 + photos.length) % photos.length].id)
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
            { id: 'peru_map', label: 'Perú', icon: Map },
            { id: 'story_grid', label: 'Story 25', icon: Grid },
            { id: 'world_map', label: 'Mundo', icon: Globe2 },
            { id: 'timeline', label: `Álbum`, icon: BookOpen, badge: photos.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? 'text-[#141923] bg-[#F7F6F2]' : 'text-slate-500'
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[10px] font-semibold mt-0.5">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute top-1 right-4 px-1.5 min-w-[16px] h-4 rounded-full bg-[#B58A4A] text-white text-[9px] font-bold flex items-center justify-center">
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
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[80] px-4 py-2.5 rounded-full bg-[#141923] text-white text-xs font-semibold shadow-2xl border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}

