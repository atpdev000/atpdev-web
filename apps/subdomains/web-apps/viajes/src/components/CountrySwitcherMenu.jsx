import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Map, Plus, Search, Check, Globe2 } from 'lucide-react';
import { ALL_WORLD_COUNTRIES, getCountryMeta } from '../data/worldCatalog';
import { normalizeText } from '../data/peruCatalog';

/**
 * Dynamic Country Map Menu (replaces static "Mapa de Perú" in the header!)
 * Displays the active country ("Mapa de Perú", "Mapa de Rusia", etc.) + badge of all
 * visited/selected countries + instant searchable picker for all 176 nations in the world.
 */
export default function CountrySwitcherMenu({
  activeTab,
  activeCountryId,
  myCountryIds,
  countryProgressById,
  onSelectCountryMap,
  onOpenWorldMap,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const activeMeta = getCountryMeta(activeCountryId);
  const isMapActive = activeTab === 'country_map';

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const myCountries = useMemo(
    () => myCountryIds.map((id) => getCountryMeta(id)),
    [myCountryIds]
  );

  const searchMatches = useMemo(() => {
    const q = normalizeText(query);
    if (!q) {
      // Quick popular suggestions not already in user's menu
      const popular = ['604', '643', '840', '724', '076', '484', '032', '170', '152', '250', '380', '392', '276', '826'];
      return popular
        .filter((id) => !myCountryIds.includes(id))
        .slice(0, 8)
        .map((id) => getCountryMeta(id));
    }
    return ALL_WORLD_COUNTRIES.filter(
      (c) =>
        normalizeText(c.name).includes(q) ||
        normalizeText(c.continent).includes(q) ||
        normalizeText(c.iso2).includes(q)
    ).slice(0, 14);
  }, [query, myCountryIds]);

  const handlePick = (id) => {
    onSelectCountryMap(id);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative flex items-center">
      {/* Split Button: Left activates Country Map, Right opens Country Switcher Popover */}
      <div
        className={`inline-flex items-center rounded-lg transition ${
          isMapActive
            ? 'bg-[#141923] text-white shadow-xs'
            : 'text-slate-600 hover:text-[#141923] hover:bg-slate-100/70'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectCountryMap(activeCountryId)}
          className="pl-3 pr-1.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 max-w-[175px]"
          title={`Abrir mapa detallado de ${activeMeta.name}`}
        >
          <Map size={14} className="shrink-0" />
          <span className="truncate">Mapa de {activeMeta.name}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setTimeout(() => inputRef.current?.focus(), 30);
          }}
          aria-label="Cambiar o agregar mapa de país"
          aria-expanded={open}
          className={`pr-2 pl-1 py-1.5 rounded-r-lg inline-flex items-center gap-1 text-[10px] font-bold transition ${
            isMapActive
              ? 'text-[#F6E2B3] hover:bg-white/10'
              : 'text-slate-500 hover:text-[#141923] hover:bg-slate-200/70'
          }`}
        >
          {myCountries.length > 1 && (
            <span
              className={`px-1.5 py-0.2 rounded-full ${
                isMapActive ? 'bg-white/15 text-[#F6E2B3]' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {myCountries.length}
            </span>
          )}
          <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Popover Dropdown: My Countries + Search All 176 Countries */}
      {open && (
        <div className="absolute left-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
          {/* Active / Visited Countries Section */}
          <div className="p-3 bg-[#F7F6F2] border-b border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tus mapas de países ({myCountries.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenWorldMap();
                }}
                className="text-[11px] font-semibold text-[#B58A4A] hover:underline inline-flex items-center gap-1"
              >
                <Globe2 size={11} /> Ver mundo
              </button>
            </div>

            <div className="space-y-1 max-h-44 overflow-y-auto thin-scroll">
              {myCountries.map((c) => {
                const prog = countryProgressById[c.id];
                const isCur = c.id === activeCountryId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handlePick(c.id)}
                    className={`w-full px-2.5 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition ${
                      isCur
                        ? 'bg-[#141923] text-white font-semibold'
                        : 'bg-white hover:bg-slate-100 text-[#141923] border border-slate-200/70'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-sm shrink-0">{c.flag}</span>
                      <span className="truncate font-semibold">{c.name}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isCur
                            ? 'bg-white/15 text-[#F6E2B3]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {prog?.visitedRegions || 0}/{c.regionCount}
                      </span>
                      {isCur && <Check size={13} className="text-[#D4AF6A]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Add ANY of the 176 Countries */}
          <div className="p-3 space-y-2">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Agregar país (Rusia, España, EE.UU., Japón...)"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F7F6F2] border border-slate-200 text-xs text-[#141923] placeholder:text-slate-400 focus:outline-none focus:border-[#B58A4A]"
              />
            </div>

            <div className="max-h-48 overflow-y-auto thin-scroll divide-y divide-slate-100">
              {searchMatches.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-500">
                  No se encontró ningún país con "{query}".
                </div>
              ) : (
                searchMatches.map((c) => {
                  const alreadyIn = myCountryIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handlePick(c.id)}
                      className="w-full px-2 py-2 text-left text-xs hover:bg-[#F7F6F2] rounded-lg flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-sm shrink-0">{c.flag}</span>
                        <span className="min-w-0">
                          <span className="font-semibold text-[#141923] block truncate">
                            {c.name}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {c.regionCount} {c.divisionLabel} · {c.continent}
                          </span>
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 inline-flex items-center gap-0.5 ${
                          alreadyIn
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {alreadyIn ? (
                          'Abrir'
                        ) : (
                          <>
                            <Plus size={10} /> Agregar
                          </>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

