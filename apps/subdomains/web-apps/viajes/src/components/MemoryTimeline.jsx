import React, { useMemo, useState } from 'react';
import { MapPin, Star, Search, Calendar, Image as ImageIcon } from 'lucide-react';
import { normalizeText } from '../data/peruCatalog';
import { getCountryMeta } from '../data/worldCatalog';

export default function MemoryTimeline({
  photos,
  onOpenLightbox,
  onSelectDestination,
  onToggleFavorite,
}) {
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const countriesPresent = useMemo(() => {
    const map = new Map();
    for (const p of photos) {
      const cid = p.countryId || (p.scopeKey?.startsWith('PE-') ? '604' : p.scopeKey?.replace('WORLD-', ''));
      if (!cid) continue;
      if (!map.has(cid)) {
        const meta = getCountryMeta(cid, p.countryName);
        map.set(cid, { id: cid, name: p.countryName || meta.name, flag: p.countryFlag || meta.flag });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [photos]);

  const scopesPresent = useMemo(() => {
    const map = new Map();
    for (const p of photos) {
      const cid = p.countryId || (p.scopeKey?.startsWith('PE-') ? '604' : p.scopeKey?.replace('WORLD-', ''));
      if (countryFilter !== 'ALL' && cid !== countryFilter) continue;
      if (!map.has(p.scopeKey)) {
        const flag = p.countryFlag || (p.scopeKey?.startsWith('PE-') ? '🇵🇪' : '🌍');
        map.set(p.scopeKey, `${flag} ${p.regionName || p.scopeKey}`);
      }
    }
    return Array.from(map.entries());
  }, [photos, countryFilter]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return photos.filter((p) => {
      if (onlyFavorites && !p.favorite) return false;
      const cid = p.countryId || (p.scopeKey?.startsWith('PE-') ? '604' : p.scopeKey?.replace('WORLD-', ''));
      if (countryFilter !== 'ALL' && cid !== countryFilter) return false;
      if (regionFilter !== 'ALL' && p.scopeKey !== regionFilter) return false;
      if (!q) return true;
      const hay = normalizeText(
        `${p.title || ''} ${p.countryName || ''} ${p.regionName || ''} ${p.districtName || ''} ${p.provinceName || ''} ${p.story || ''}`
      );
      return hay.includes(q);
    });
  }, [photos, query, countryFilter, regionFilter, onlyFavorites]);

  if (photos.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center bg-white border border-slate-200 rounded-2xl space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#F7F6F2] border border-slate-200 flex items-center justify-center mx-auto text-[#B58A4A]">
          <ImageIcon size={22} />
        </div>
        <h3 className="font-serif text-xl font-semibold text-[#141923]">
          Tu álbum mundial de recuerdos está esperando su primera foto
        </h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Elige cualquier país del mundo y sus estados, departamentos o provincias para subir tus recuerdos y recortarlos dentro del mapa.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-2">
          {[
            { countryId: '604', regionId: '08', label: '🇵🇪 Cusco, Perú' },
            { countryId: '643', regionId: null, label: '🇷🇺 Rusia (86 regiones)' },
            { countryId: '724', regionId: null, label: '🇪🇸 España (52 provincias)' },
            { countryId: '840', regionId: null, label: '🇺🇸 Estados Unidos (51 estados)' },
            { countryId: '392', regionId: null, label: '🇯🇵 Japón (47 prefecturas)' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectDestination(item.countryId, item.regionId)}
              className="px-3 py-1.5 rounded-full bg-[#F7F6F2] hover:bg-[#141923] hover:text-white text-xs font-semibold text-[#141923] border border-slate-200 transition"
            >
              + {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por país, estado, distrito, ciudad o anécdota..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-[#141923] focus:outline-none focus:border-[#B58A4A]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {countriesPresent.length > 1 && (
            <select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setRegionFilter('ALL');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#B58A4A]"
            >
              <option value="ALL">Todos los países ({countriesPresent.length})</option>
              {countriesPresent.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#B58A4A]"
          >
            <option value="ALL">Todas las regiones ({photos.length})</option>
            {scopesPresent.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
              onlyFavorites
                ? 'bg-amber-400 text-slate-950 border-amber-400'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Star size={13} fill={onlyFavorites ? 'currentColor' : 'none'} />
            <span>Favoritos</span>
          </button>
        </div>
      </div>

      {/* Photo Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
          Ningún recuerdo coincide con ese filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((photo) => {
            const cid =
              photo.countryId ||
              (photo.scopeKey?.startsWith('PE-') ? '604' : photo.scopeKey?.replace('WORLD-', ''));
            return (
              <article
                key={photo.id}
                className="group bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-md transition flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={photo.thumbUrl || photo.dataUrl}
                    alt={photo.title || 'Recuerdo'}
                    onClick={() => onOpenLightbox(photo)}
                    className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-300"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(photo.id, !photo.favorite)}
                    aria-label="Favorito"
                    className={`absolute top-2.5 right-2.5 p-1.5 rounded-full backdrop-blur-sm transition ${
                      photo.favorite
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-black/45 text-white hover:bg-black/70'
                    }`}
                  >
                    <Star size={13} fill={photo.favorite ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectDestination(cid, photo.regionId || null)}
                    className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/68 hover:bg-black/85 backdrop-blur-sm text-white text-[10px] font-semibold transition"
                  >
                    {photo.countryFlag ? `${photo.countryFlag} ` : ''}
                    {photo.regionName}
                  </button>
                </div>

                <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-serif font-semibold text-sm text-[#141923] line-clamp-1">
                      {photo.title}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                      {photo.districtName && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} className="text-[#147D5C]" />
                          {photo.districtName}
                        </span>
                      )}
                      {photo.date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={11} />
                          {photo.date}
                        </span>
                      )}
                    </div>
                    {photo.story && (
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {photo.story}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
