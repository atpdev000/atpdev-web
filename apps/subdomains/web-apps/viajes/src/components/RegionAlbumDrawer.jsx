import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Upload,
  Check,
  Search,
  Star,
  Trash2,
  Image as ImageIcon,
  Sliders,
  X,
  Plus,
  ChevronRight,
  Compass,
  Crown,
  Lock,
  Camera,
} from 'lucide-react';
import AdSenseBanner from './AdSenseBanner';
import {
  PERU_REGION_BY_ID,
  searchDepartmentDistricts,
  getFlatDistrictsForDepartment,
} from '../data/peruCatalog';
import { getRegionScopeKey } from '../data/worldCatalog';
import { compressDataUrl, compressImageFile, generatePhotoId } from '../utils/storage';
import { captureNativeCameraDataUrl, isNativeMobileApp } from '../utils/mobileBridge';

/**
 * Unified Album & District/City Manager Panel
 * Works seamlessly for:
 *  - Any of the 25 regions of Peru (with full 1,874 INEI UBIGEO districts & provinces!)
 *  - Any state/province/oblast/prefecture of ALL 175 other countries in the world!
 *  - Any country on the World Map (with 1-click drill-down into its full states/regions map!)
 */
export default function RegionAlbumDrawer({
  mode = 'region', // 'region' | 'world'
  countryData = null, // Active ADM1 country bundle when mode === 'region'
  regionId, // Region ID inside countryData (e.g. "08", "MOW", "CA") or countryId when mode === 'world'
  regionMeta = null, // Region metadata from countryData.regionsList
  countryMeta = null, // Country metadata when mode === 'world'
  countryProgress = null, // { visitedRegions, totalPhotos } when mode === 'world'
  entryState, // { visited, coverPhotoId, coverCrop, visitedDistricts/cities, notes }
  photos = [],
  isPro = false,
  limits = { maxRegionsWithPhotos: 5, maxPhotosPerRegion: 3 },
  usedPhotoRegionsCount = 0,
  onRequireUpgrade,
  onUpdateEntry,
  onAddPhotos,
  onUpdatePhoto,
  onDeletePhoto,
  onOpenLightbox,
  onDrillIntoCountry,
  onClose,
}) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [districtSearch, setDistrictSearch] = useState('');
  const [activeDistrictFilter, setActiveDistrictFilter] = useState('ALL');
  const [selectedUploadDistrict, setSelectedUploadDistrict] = useState('');
  const [customCityInput, setCustomCityInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [showCropControls, setShowCropControls] = useState(false);
  const [editingPhotoId, setEditingPhotoId] = useState(null);

  const isRegionMode = mode === 'region';
  const isPeruRegion = isRegionMode && Boolean(countryData?.isCuratedPeru);
  const peruMeta = isPeruRegion ? PERU_REGION_BY_ID[regionId] : null;
  const scopeKey = isRegionMode
    ? getRegionScopeKey(countryData?.iso2 || 'XX', regionId)
    : `WORLD-${regionId}`;

  // Reset local filters when switching region or country
  useEffect(() => {
    setDistrictSearch('');
    setActiveDistrictFilter('ALL');
    setSelectedUploadDistrict('');
    setCustomCityInput('');
    setEditingPhotoId(null);
    setShowCropControls(false);
  }, [scopeKey]);

  const allDistricts = useMemo(
    () => (isPeruRegion ? getFlatDistrictsForDepartment(regionId) : []),
    [isPeruRegion, regionId]
  );
  const matchingDistricts = useMemo(
    () => (isPeruRegion ? searchDepartmentDistricts(regionId, districtSearch, 36) : []),
    [isPeruRegion, regionId, districtSearch]
  );

  const visitedPlaces = isRegionMode
    ? entryState?.visitedDistricts || []
    : entryState?.cities || [];

  const isVisited = Boolean(
    entryState?.visited ||
      photos.length > 0 ||
      visitedPlaces.length > 0 ||
      (!isRegionMode && (countryProgress?.visitedRegions || 0) > 0)
  );
  const coverPhoto =
    photos.find((p) => p.id === entryState?.coverPhotoId) || photos[0] || null;
  const coverCrop = entryState?.coverCrop || { zoom: 1.05, x: 50, y: 50 };

  const filteredPhotos = useMemo(() => {
    if (activeDistrictFilter === 'ALL') return photos;
    return photos.filter(
      (p) => (p.districtName || '').toLowerCase() === activeDistrictFilter.toLowerCase()
    );
  }, [photos, activeDistrictFilter]);

  const toggleVisited = () => {
    onUpdateEntry({ visited: !isVisited });
  };

  const togglePlace = (placeName) => {
    const clean = String(placeName || '').trim();
    if (!clean) return;
    const exists = visitedPlaces.includes(clean);
    const next = exists
      ? visitedPlaces.filter((d) => d !== clean)
      : [clean, ...visitedPlaces];

    if (isRegionMode) {
      onUpdateEntry({
        visitedDistricts: next,
        visited: next.length > 0 ? true : entryState?.visited,
      });
    } else {
      onUpdateEntry({
        cities: next,
        visited: next.length > 0 ? true : entryState?.visited,
      });
    }
  };

  const handleAddCustomCity = (e) => {
    e.preventDefault();
    const clean = customCityInput.trim();
    if (!clean) return;
    if (!visitedPlaces.includes(clean)) {
      togglePlace(clean);
    }
    setSelectedUploadDistrict(clean);
    setCustomCityInput('');
  };

  const maxPhotos = isPro ? null : (limits?.maxPhotosPerRegion ?? 3);
  const maxRegions = isPro ? null : (limits?.maxRegionsWithPhotos ?? 5);
  const regionBlockedByLimit = !isPro && photos.length === 0 && usedPhotoRegionsCount >= maxRegions;
  const photosFullInRegion = !isPro && photos.length >= maxPhotos;
  const remainingSlots = isPro ? Infinity : Math.max(0, maxPhotos - photos.length);

  const regionDisplayName = isRegionMode
    ? regionMeta?.name || peruMeta?.name || 'esta región'
    : countryMeta?.name || 'este país';

  const buildPhotoRecord = (compressed, cleanFileName = '') => {
    const defaultPlace =
      selectedUploadDistrict ||
      (activeDistrictFilter !== 'ALL' ? activeDistrictFilter : '') ||
      (isPeruRegion ? peruMeta?.capital || '' : visitedPlaces[0] || '');

    const matchedDist = isPeruRegion
      ? allDistricts.find((d) => d.name.toLowerCase() === defaultPlace.toLowerCase())
      : null;

    return {
      photo: {
        id: generatePhotoId(),
        scopeKey,
        countryId: isRegionMode ? countryData?.countryId : regionId,
        countryCode: isRegionMode ? countryData?.iso2 : countryMeta?.iso2 || regionId,
        countryName: isRegionMode ? countryData?.name : countryMeta?.name || '',
        countryFlag: isRegionMode ? countryData?.flag : countryMeta?.flag || '🌍',
        regionId: isRegionMode ? regionId : null,
        regionName: isRegionMode ? regionDisplayName : countryMeta?.name || '',
        districtName: defaultPlace,
        provinceName: matchedDist?.provinceName || '',
        title:
          cleanFileName ||
          (isRegionMode
            ? `Recuerdo en ${defaultPlace || regionDisplayName}`
            : `Viaje a ${countryMeta?.name}`),
        story: '',
        date: new Date().toISOString().slice(0, 10),
        companion: '',
        favorite: false,
        ...compressed,
        createdAt: Date.now(),
      },
      defaultPlace,
    };
  };

  const handleUploadTrigger = () => {
    if (regionBlockedByLimit) {
      onRequireUpgrade?.('region_limit', regionDisplayName);
      return;
    }
    if (photosFullInRegion) {
      onRequireUpgrade?.('photo_limit', regionDisplayName);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleCameraTrigger = async () => {
    if (regionBlockedByLimit) {
      onRequireUpgrade?.('region_limit', regionDisplayName);
      return;
    }
    if (photosFullInRegion) {
      onRequireUpgrade?.('photo_limit', regionDisplayName);
      return;
    }
    if (isNativeMobileApp()) {
      setUploading(true);
      try {
        const rawDataUrl = await captureNativeCameraDataUrl();
        if (!rawDataUrl) return;
        const compressed = await compressDataUrl(rawDataUrl);
        const { photo, defaultPlace } = buildPhotoRecord(compressed, '');
        await onAddPhotos([photo], defaultPlace);
      } catch (err) {
        console.warn('Native camera capture cancelled or failed:', err);
      } finally {
        setUploading(false);
      }
      return;
    }
    cameraInputRef.current?.click();
  };

  const handleFilesSelected = async (fileList) => {
    const allFiles = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (allFiles.length === 0) return;

    if (regionBlockedByLimit) {
      onRequireUpgrade?.('region_limit', regionDisplayName);
      return;
    }
    if (photosFullInRegion) {
      onRequireUpgrade?.('photo_limit', regionDisplayName);
      return;
    }

    const hitOverflow = !isPro && allFiles.length > remainingSlots;
    const files = isPro ? allFiles : allFiles.slice(0, remainingSlots);

    setUploading(true);
    try {
      const created = [];
      let taggedPlace = '';
      for (const file of files) {
        const compressed = await compressImageFile(file);
        const cleanFileName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 60);
        const { photo, defaultPlace } = buildPhotoRecord(compressed, cleanFileName);
        photo.createdAt = Date.now() + created.length;
        taggedPlace = defaultPlace;
        created.push(photo);
      }

      await onAddPhotos(created, taggedPlace);
      if (hitOverflow) {
        onRequireUpgrade?.('photo_limit', regionDisplayName);
      }
    } catch (err) {
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
    }
  };

  const title = isRegionMode
    ? regionDisplayName
    : `${countryMeta?.flag || '🌍'} ${countryMeta?.name || 'País'}`;

  const subtitle = isPeruRegion
    ? `${peruMeta?.macroRegion} · Capital: ${peruMeta?.capital} · ${allDistricts.length} distritos`
    : isRegionMode
      ? [
          `${countryData?.flag || ''} ${countryData?.name || ''}`.trim(),
          regionMeta?.type || '',
          regionMeta?.localName || '',
        ]
          .filter(Boolean)
          .join(' · ')
      : `${countryMeta?.continent || 'Mundo'} · ${countryMeta?.regionCount || 1} ${countryMeta?.divisionLabel || 'regiones'}`;

  const accentColor = isRegionMode
    ? regionMeta?.color || peruMeta?.color || '#147D5C'
    : countryMeta?.color || '#B58A4A';

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm flex flex-col overflow-hidden h-full max-h-[82vh] lg:max-h-[840px]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            <h2 className="font-serif text-xl font-semibold text-[#141923] truncate">{title}</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
          {isPeruRegion && peruMeta?.tagline && (
            <p className="text-xs text-slate-600 mt-1">{peruMeta.tagline}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleVisited}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-1.5 ${
              isVisited
                ? 'bg-[#147D5C] text-white border-[#147D5C]'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
            }`}
          >
            {isVisited ? <Check size={13} /> : <Plus size={13} />}
            <span>{isVisited ? 'Visitado' : 'Marcar visita'}</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* 1-Click Drill-Down Banner for EVERY Country when inspecting on the World Map (100% of countries!) */}
      {!isRegionMode && countryMeta?.hasDetailedMap && onDrillIntoCountry && (
        <div className="px-5 py-3 bg-[#F7F6F2] border-b border-slate-200/80 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-700 leading-snug">
            <strong className="text-[#141923]">Mapa por estados listo:</strong>{' '}
            {countryMeta.regionCount} {countryMeta.divisionLabel} de {countryMeta.name} con foto recortada
            {countryProgress?.visitedRegions > 0 && (
              <span className="text-emerald-700 font-semibold">
                {' '}
                ({countryProgress.visitedRegions}/{countryMeta.regionCount} visitados)
              </span>
            )}
            .
          </div>
          <button
            type="button"
            onClick={() => onDrillIntoCountry(countryMeta.id)}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-[#141923] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition shadow-xs"
          >
            <span>Abrir {countryMeta.name}</span>
            <ChevronRight size={14} className="text-[#D4AF6A]" />
          </button>
        </div>
      )}

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-5 space-y-6">
        {/* 1) Upload Memories Dropzone */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#141923] flex items-center gap-1.5">
              <ImageIcon size={15} className="text-[#B58A4A]" />
              <span>
                Recuerdos ({photos.length}
                {!isPro ? `/${maxPhotos}` : ''})
              </span>
            </h3>
            <div className="flex items-center gap-1.5">
              {!isPro ? (
                <button
                  type="button"
                  onClick={() => onRequireUpgrade?.(null, regionDisplayName)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition inline-flex items-center gap-1"
                  title="Límite del Plan Gratuito: hasta 5 regiones con máximo 3 fotos c/u"
                >
                  <Crown size={10} className="text-[#B58A4A]" />
                  <span>
                    {usedPhotoRegionsCount}/{maxRegions} reg.
                  </span>
                </button>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                  <Crown size={10} /> Pro Ilimitado
                </span>
              )}
              {coverPhoto && (
                <button
                  type="button"
                  onClick={() => setShowCropControls((v) => !v)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition flex items-center gap-1 ${
                    showCropControls
                      ? 'bg-[#141923] text-white border-[#141923]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Sliders size={12} />
                  <span>Encuadrar</span>
                </button>
              )}
            </div>
          </div>

          {/* District/City quick tag selector before uploading */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <MapPin size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              {isPeruRegion ? (
                <select
                  value={selectedUploadDistrict}
                  onChange={(e) => setSelectedUploadDistrict(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#B58A4A]"
                >
                  <option value="">
                    Etiquetar distrito al subir (opcional — por defecto {peruMeta?.capital})
                  </option>
                  {visitedPlaces.length > 0 && (
                    <optgroup label="Tus distritos visitados">
                      {visitedPlaces.map((d) => (
                        <option key={`vis-${d}`} value={d}>
                          {d}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label={`Todos los distritos de ${peruMeta?.name}`}>
                    {allDistricts.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name} ({d.provinceName})
                      </option>
                    ))}
                  </optgroup>
                </select>
              ) : (
                <input
                  type="text"
                  value={selectedUploadDistrict}
                  onChange={(e) => setSelectedUploadDistrict(e.target.value)}
                  placeholder={
                    isRegionMode
                      ? `Ciudad o lugar en ${regionDisplayName} (opcional)...`
                      : `Ciudad o lugar en ${countryMeta?.name || 'este país'}...`
                  }
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#B58A4A]"
                />
              )}
            </div>
          </div>

          {/* Dropzone button (or Upgrade prompt when Free quota reached) */}
          {regionBlockedByLimit || photosFullInRegion ? (
            <button
              type="button"
              onClick={handleUploadTrigger}
              className="w-full py-4 px-4 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/70 hover:bg-amber-50 transition flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-[#141923] text-[#F6E2B3] flex items-center justify-center">
                <Lock size={15} />
              </div>
              <span className="text-xs font-bold text-[#141923]">
                {regionBlockedByLimit
                  ? `Límite gratuito alcanzado (${usedPhotoRegionsCount}/${maxRegions} regiones con fotos)`
                  : `Límite gratuito en ${regionDisplayName} (${photos.length}/${maxPhotos} fotos)`}
              </span>
              <span className="text-[11px] text-amber-900 font-semibold inline-flex items-center gap-1">
                <Crown size={12} className="text-[#B58A4A]" /> Desbloquear fotos y regiones ilimitadas con Viajero Pro
              </span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleUploadTrigger}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  className="py-3.5 px-3 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#B58A4A] bg-[#F7F6F2]/80 hover:bg-[#F7F6F2] transition flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
                >
                  <Upload size={18} className="text-[#B58A4A]" />
                  <span className="text-xs font-bold text-[#141923]">
                    {uploading ? 'Guardando...' : 'Galería (varias)'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleCameraTrigger}
                  className="py-3.5 px-3 rounded-2xl border border-slate-200 hover:border-[#141923] bg-white hover:bg-slate-50 transition flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
                >
                  <Camera size={18} className="text-[#147D5C]" />
                  <span className="text-xs font-bold text-[#141923]">Tomar foto</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-500 text-center">
                {isPro
                  ? 'Viajero Pro activo · Fotos ilimitadas en todos los países y estados'
                  : `Plan Gratuito: te quedan ${remainingSlots} de ${maxPhotos} fotos en esta región`}
              </p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />

          {/* Live Map Cover Photo Crop / Zoom Controls */}
          {showCropControls && coverPhoto && (
            <div className="p-3.5 rounded-xl bg-[#F7F6F2] border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#141923]">
                <span>Ajustar portada dentro del contorno</span>
                <button
                  type="button"
                  onClick={() => onUpdateEntry({ coverCrop: { zoom: 1.05, x: 50, y: 50 } })}
                  className="text-[11px] text-[#B58A4A] hover:underline"
                >
                  Restablecer
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 text-[11px] text-slate-600">
                <label className="flex items-center gap-3">
                  <span className="w-16">Zoom</span>
                  <input
                    type="range"
                    min="1"
                    max="2.4"
                    step="0.05"
                    value={coverCrop.zoom ?? 1.05}
                    onChange={(e) =>
                      onUpdateEntry({ coverCrop: { ...coverCrop, zoom: Number(e.target.value) } })
                    }
                    className="flex-1 accent-[#B58A4A]"
                  />
                  <span className="w-9 text-right font-mono">{(coverCrop.zoom ?? 1.05).toFixed(2)}×</span>
                </label>
                <label className="flex items-center gap-3">
                  <span className="w-16">Izq / Der</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={coverCrop.x ?? 50}
                    onChange={(e) =>
                      onUpdateEntry({ coverCrop: { ...coverCrop, x: Number(e.target.value) } })
                    }
                    className="flex-1 accent-[#B58A4A]"
                  />
                  <span className="w-9 text-right font-mono">{coverCrop.x ?? 50}%</span>
                </label>
                <label className="flex items-center gap-3">
                  <span className="w-16">Arr / Aba</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={coverCrop.y ?? 50}
                    onChange={(e) =>
                      onUpdateEntry({ coverCrop: { ...coverCrop, y: Number(e.target.value) } })
                    }
                    className="flex-1 accent-[#B58A4A]"
                  />
                  <span className="w-9 text-right font-mono">{coverCrop.y ?? 50}%</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* 2) Districts (Peru UBIGEO) or Cities/Places (Any other country/state) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141923] flex items-center gap-1.5">
              <Compass size={15} className="text-[#147D5C]" />
              <span>
                {isPeruRegion
                  ? `Distritos visitados (${visitedPlaces.length}/${allDistricts.length})`
                  : `Ciudades o lugares visitados (${visitedPlaces.length})`}
              </span>
            </h3>
          </div>

          {visitedPlaces.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveDistrictFilter('ALL')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                  activeDistrictFilter === 'ALL'
                    ? 'bg-[#141923] text-white border-[#141923]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Todos ({photos.length})
              </button>
              {visitedPlaces.map((place) => {
                const count = photos.filter(
                  (p) => (p.districtName || '').toLowerCase() === place.toLowerCase()
                ).length;
                const isFiltered = activeDistrictFilter.toLowerCase() === place.toLowerCase();
                return (
                  <div
                    key={place}
                    className={`inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full text-[11px] font-semibold border transition ${
                      isFiltered
                        ? 'bg-[#147D5C] text-white border-[#147D5C]'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveDistrictFilter(isFiltered ? 'ALL' : place)}
                      className="inline-flex items-center gap-1"
                    >
                      <span>{place}</span>
                      {count > 0 && <span className="opacity-75">({count})</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePlace(place)}
                      aria-label={`Quitar ${place}`}
                      className="p-0.5 rounded-full hover:bg-black/10"
                    >
                      <X size={11} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {isPeruRegion ? (
            <div className="space-y-2.5">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder={`Buscar entre los ${allDistricts.length} distritos o provincias de ${peruMeta?.name}...`}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#147D5C]"
                />
              </div>

              {districtSearch.trim() ? (
                <div className="max-h-40 overflow-y-auto thin-scroll border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {matchingDistricts.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center">
                      No se encontró ningún distrito con "{districtSearch}".
                    </div>
                  ) : (
                    matchingDistricts.map((dist) => {
                      const active = visitedPlaces.includes(dist.name);
                      return (
                        <button
                          key={dist.id}
                          type="button"
                          onClick={() => {
                            togglePlace(dist.name);
                            setSelectedUploadDistrict(dist.name);
                          }}
                          className="w-full px-3 py-2 text-left text-xs hover:bg-[#F7F6F2] flex items-center justify-between gap-2 transition"
                        >
                          <div>
                            <span className="font-semibold text-[#141923]">{dist.name}</span>
                            <span className="text-slate-400 ml-1.5">· Prov. {dist.provinceName}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              active ? 'bg-[#147D5C] text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {active ? 'Visitado ✓' : '+ Marcar'}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              ) : (
                <div>
                  <p className="text-[11px] text-slate-500 mb-1.5">
                    Destinos populares en {peruMeta?.name} (o usa el buscador para los {allDistricts.length} distritos):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(peruMeta?.highlights || []).map((spot) => {
                      const active = visitedPlaces.includes(spot);
                      return (
                        <button
                          key={spot}
                          type="button"
                          onClick={() => {
                            togglePlace(spot);
                            setSelectedUploadDistrict(spot);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                            active
                              ? 'bg-[#147D5C] text-white border-[#147D5C]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {spot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleAddCustomCity} className="flex gap-2">
              <input
                type="text"
                value={customCityInput}
                onChange={(e) => setCustomCityInput(e.target.value)}
                placeholder={`Agrega una ciudad o lugar en ${regionDisplayName}...`}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#147D5C]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#141923] text-white text-xs font-semibold hover:bg-slate-800 transition"
              >
                Agregar
              </button>
            </form>
          )}
        </div>

        {/* 3) Photo Gallery */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141923]">
              {activeDistrictFilter === 'ALL'
                ? 'Galería de recuerdos'
                : `Recuerdos en ${activeDistrictFilter}`}
            </h3>
            {activeDistrictFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setActiveDistrictFilter('ALL')}
                className="text-xs text-[#B58A4A] font-semibold hover:underline"
              >
                Ver todos
              </button>
            )}
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#F7F6F2] border border-slate-200/70 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-700">
                Aún no hay fotos guardadas aquí
              </p>
              <p className="text-[11px] text-slate-500">
                Sube una foto arriba y aparecerá recortada exactamente dentro del mapa.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredPhotos.map((photo) => {
                const isCover = coverPhoto?.id === photo.id;
                const isEditing = editingPhotoId === photo.id;
                return (
                  <div
                    key={photo.id}
                    className={`rounded-xl overflow-hidden border bg-white transition flex flex-col ${
                      isCover ? 'border-[#B58A4A] ring-2 ring-[#B58A4A]/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden group">
                      <img
                        src={photo.thumbUrl || photo.dataUrl}
                        alt={photo.title || 'Recuerdo'}
                        onClick={() => onOpenLightbox(photo)}
                        className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-300"
                      />
                      {isCover && (
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#141923]/85 text-[#F6E2B3] text-[10px] font-bold backdrop-blur-sm">
                          Portada mapa
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onUpdatePhoto(photo.id, { favorite: !photo.favorite })}
                        aria-label="Marcar favorito"
                        className={`absolute top-1.5 right-1.5 p-1.5 rounded-full backdrop-blur-sm transition ${
                          photo.favorite
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-black/45 text-white hover:bg-black/70'
                        }`}
                      >
                        <Star size={12} fill={photo.favorite ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="p-2.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      {isEditing ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={photo.title || ''}
                            onChange={(e) => onUpdatePhoto(photo.id, { title: e.target.value })}
                            placeholder="Título del recuerdo"
                            className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-300 focus:outline-none focus:border-[#B58A4A]"
                          />
                          <input
                            type="text"
                            value={photo.districtName || ''}
                            onChange={(e) =>
                              onUpdatePhoto(photo.id, { districtName: e.target.value })
                            }
                            placeholder={isPeruRegion ? 'Distrito' : 'Ciudad o lugar'}
                            className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-300 focus:outline-none focus:border-[#B58A4A]"
                          />
                          <input
                            type="date"
                            value={photo.date || ''}
                            onChange={(e) => onUpdatePhoto(photo.id, { date: e.target.value })}
                            className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-300 focus:outline-none focus:border-[#B58A4A]"
                          />
                          <textarea
                            rows={2}
                            value={photo.story || ''}
                            onChange={(e) => onUpdatePhoto(photo.id, { story: e.target.value })}
                            placeholder="Anécdota o detalle del momento..."
                            className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-300 focus:outline-none focus:border-[#B58A4A] resize-none"
                          />
                          <button
                            type="button"
                            onClick={() => setEditingPhotoId(null)}
                            className="w-full py-1 rounded-lg bg-[#141923] text-white text-[11px] font-semibold"
                          >
                            Listo
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <p className="text-xs font-bold text-[#141923] truncate">
                              {photo.title}
                            </p>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5 truncate">
                              {photo.districtName && (
                                <span className="inline-flex items-center gap-0.5 truncate">
                                  <MapPin size={10} /> {photo.districtName}
                                </span>
                              )}
                              {photo.date && <span>· {photo.date}</span>}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 gap-1">
                            {!isCover ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateEntry({ coverPhotoId: photo.id, visited: true })
                                }
                                className="text-[10px] font-semibold text-[#B58A4A] hover:underline"
                              >
                                Usar en mapa
                              </button>
                            ) : (
                              <span className="text-[10px] font-semibold text-emerald-700">
                                En el mapa
                              </span>
                            )}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingPhotoId(photo.id)}
                                className="text-[10px] font-medium text-slate-500 hover:text-[#141923] px-1"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePhoto(photo.id)}
                                aria-label="Eliminar foto"
                                className="p-1 text-slate-400 hover:text-rose-600 rounded"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 4) Travel Journal Note */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <label className="text-xs font-bold text-slate-700 block">
            Bitácora del viaje en {regionDisplayName}
          </label>
          <textarea
            rows={2}
            value={entryState?.notes || ''}
            onChange={(e) => onUpdateEntry({ notes: e.target.value })}
            placeholder="Qué comida probaste, con quién viajaste, qué lugar te marcó más..."
            className="w-full px-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#B58A4A] resize-none"
          />
        </div>

        {/* Policy-compliant AdSense slot (Free plan only — hidden for Pro) */}
        <AdSenseBanner
          isPro={isPro}
          compact
          onUpgrade={() => onRequireUpgrade?.(null, regionDisplayName)}
        />
      </div>
    </div>
  );
}
