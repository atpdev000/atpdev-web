"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, MapPin, ShieldCheck, FileCheck2, ArrowRight } from "lucide-react";
import type { SubdomainBranding } from "@atpdev/database";

interface JobSearchHeroProps {
  totalJobs: number;
  totalVacancies: number;
  branding?: SubdomainBranding;
  accentColor?: string;
}

const POPULAR_SEARCHES = [
  { tag: "CAS 1057", q: "CAS" },
  { tag: "SUNAT", q: "SUNAT" },
  { tag: "MINEDU", q: "MINEDU" },
  { tag: "EsSalud", q: "EsSalud" },
  { tag: "Poder Judicial", q: "Poder Judicial" },
  { tag: "Ingeniería", q: "Ingeniero" },
  { tag: "Contabilidad", q: "Contador" },
];

const REGIONS = [
  "Amazonas",
  "Áncash",
  "Apurímac",
  "Arequipa",
  "Ayacucho",
  "Cajamarca",
  "Callao",
  "Cusco",
  "Huancavelica",
  "Huánuco",
  "Ica",
  "Junín",
  "La Libertad",
  "Lambayeque",
  "Lima",
  "Loreto",
  "Madre de Dios",
  "Moquegua",
  "Pasco",
  "Piura",
  "Puno",
  "San Martín",
  "Tacna",
  "Tumbes",
  "Ucayali",
  "Nacional / Remoto",
];

export function JobSearchHero({ totalJobs, totalVacancies, branding }: JobSearchHeroProps) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (region) params.set("region", region);
    startTransition(() => {
      router.push(`/empleos?${params.toString()}`);
    });
  };

  return (
    <section className="bg-white dark:bg-[#0c1222] border-b border-slate-200 dark:border-white/8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="max-w-4xl space-y-7">
          {/* Headline & Lead */}
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-[1.12] text-balance">
              Convocatorias oficiales y empleo formal en todo el Perú
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {branding?.hero_description ||
                "Busca plazas vigentes en el Estado (CAS 1057, D.L. 728, D.L. 276) y empresas verificadas. Bases en PDF y postulación directa en portales institucionales, sin registros ni intermediarios."}
            </p>
          </div>

          {/* Unified Single-Surface Search Bar */}
          <form
            onSubmit={handleSearch}
            className="bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-2xl p-2 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.12)] dark:shadow-[0_16px_40px_-14px_rgba(0,0,0,0.65)] flex flex-col sm:flex-row sm:items-center gap-2 focus-within:border-emerald-600 dark:focus-within:border-emerald-500 transition-colors"
          >
            <div className="flex-1 flex items-center gap-3 px-3 py-2.5">
              <Search size={19} className="text-slate-400 shrink-0" />
              <label htmlFor="search-input" className="sr-only">
                Puesto, profesión o institución
              </label>
              <input
                id="search-input"
                aria-label="Puesto, profesión o institución"
                type="text"
                placeholder="Puesto, carrera o entidad (ej. Enfermera, SUNAT, Contador...)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="hidden sm:block w-px h-8 bg-slate-200 dark:bg-slate-800 shrink-0" />

            <div className="flex items-center gap-2.5 px-3 py-2.5 sm:w-56 border-t sm:border-t-0 border-slate-200 dark:border-slate-800">
              <MapPin size={18} className="text-slate-400 shrink-0" />
              <label htmlFor="search-region-select" className="sr-only">
                Departamento o región
              </label>
              <select
                id="search-region-select"
                aria-label="Departamento o región"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-white dark:bg-slate-900">
                  Todo el Perú (25 regiones)
                </option>
                {REGIONS.map((reg) => (
                  <option key={reg} value={reg} className="bg-white dark:bg-slate-900">
                    {reg === "Lima" ? "Lima y Callao" : reg}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-75 transition-colors"
            >
              {isPending ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Buscando</span>
                </>
              ) : (
                <span>Buscar plazas</span>
              )}
            </button>
          </form>

          {/* Popular Quick Queries */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium mr-1">
              Populares:
            </span>
            {POPULAR_SEARCHES.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => router.push(`/empleos?q=${encodeURIComponent(item.q)}`)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800/80 dark:hover:bg-emerald-950/50 text-slate-700 hover:text-emerald-800 dark:text-slate-300 dark:hover:text-emerald-300 transition-colors cursor-pointer font-medium"
              >
                {item.tag}
              </button>
            ))}
          </div>

          {/* Quiet Live Telemetry Strip & Direct CV Matcher Link */}
          <div className="pt-5 border-t border-slate-200 dark:border-white/8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>
                  <strong suppressHydrationWarning className="font-mono-num text-slate-900 dark:text-white">
                    {totalJobs.toLocaleString("es-PE")}
                  </strong>{" "}
                  convocatorias vigentes
                </span>
              </div>
              <div>
                <strong suppressHydrationWarning className="font-mono-num text-slate-900 dark:text-white">
                  {totalVacancies.toLocaleString("es-PE")}
                </strong>{" "}
                vacantes abiertas
              </div>
              <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Enlaces verificados a Gob.pe y portales oficiales</span>
              </div>
            </div>

            <Link
              href="/match-cv"
              className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-semibold group shrink-0"
            >
              <FileCheck2 size={15} />
              <span>Cotejar mi CV con las bases</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
