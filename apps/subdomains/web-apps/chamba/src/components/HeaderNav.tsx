'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Briefcase,
  ChevronDown,
  Calculator,
  Scale,
  UserCheck,
  FileSpreadsheet,
  Building2,
  FileText,
  ShieldCheck,
  PlusCircle,
  FileCheck2,
  Bookmark,
  ArrowRight,
} from 'lucide-react';
import { ChambaThemeToggle } from './ChambaThemeToggle';
import { MobileNavMenu } from './MobileNavMenu';
import { getSavedJobs, SAVED_JOBS_EVENT } from '@/lib/savedJobs';

const HERRAMIENTAS = [
  {
    title: 'Evaluador Curricular',
    desc: 'Coteja tu CV en PDF o Word contra las bases de cada plaza.',
    href: '/match-cv',
    icon: FileCheck2,
  },
  {
    title: 'Generador de CV CAS',
    desc: 'Formato oficial SERVIR y sector privado listo para descargar.',
    href: '/crear-cv-cas',
    icon: FileSpreadsheet,
  },
  {
    title: 'Simulador de Entrevista',
    desc: 'Practica casos reales ante comités de selección públicos.',
    href: '/simulador-entrevista-ia',
    icon: UserCheck,
  },
  {
    title: 'Calculadora de Sueldo',
    desc: 'Estima tu ingreso neto con AFP, ONP y 5ta categoría.',
    href: '/calculadora-sueldo',
    icon: Calculator,
  },
  {
    title: 'Comparador de Regímenes',
    desc: 'Diferencias clave entre CAS 1057, D.L. 728 y D.L. 276.',
    href: '/comparador-regimenes',
    icon: Scale,
  },
  {
    title: 'Plantillas y Anexos',
    desc: 'Declaraciones juradas y anexos editables de postulación.',
    href: '/plantillas-anexos',
    icon: FileText,
  },
  {
    title: 'Entidades del Estado',
    desc: 'Directorio verificado de ministerios, gobiernos y municipios.',
    href: '/organizaciones',
    icon: Building2,
  },
  {
    title: 'Quiénes Somos',
    desc: 'Metodología de verificación oficial y transparencia.',
    href: '/quienes-somos',
    icon: ShieldCheck,
  },
];

export function HeaderNav() {
  const pathname = usePathname();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncSaved = () => setSavedCount(getSavedJobs().length);
    syncSaved();
    window.addEventListener(SAVED_JOBS_EVENT, syncSaved);
    window.addEventListener('storage', syncSaved);
    return () => {
      window.removeEventListener(SAVED_JOBS_EVENT, syncSaved);
      window.removeEventListener('storage', syncSaved);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setToolsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const prevPathname = useRef(pathname);
  useEffect(() => {
    if (prevPathname.current !== pathname) {
      prevPathname.current = pathname;
      setToolsOpen(false);
    }
  }, [pathname]);

  const isToolActive = HERRAMIENTAS.some((h) => pathname === h.href);

  const handleLogoClick = (e: React.MouseEvent) => {
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#090e1a]/95 backdrop-blur-md border-b border-slate-200 dark:border-white/8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <Link
          href="/"
          onClick={handleLogoClick}
          className="flex items-center gap-2.5 shrink-0 group"
          title="Ir al inicio de Convocatorias Perú"
        >
          <div className="w-9 h-9 rounded-lg bg-emerald-700 dark:bg-emerald-700 text-white flex items-center justify-center transition-colors group-hover:bg-emerald-800 dark:group-hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40">
            <Briefcase size={18} />
          </div>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white block">
              convocatorias<span className="text-emerald-700 dark:text-emerald-400">pe</span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
              Convocatorias y Empleos del Perú
            </span>
          </div>
        </Link>

        {/* Primary Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold">
          <Link
            href="/empleos"
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              pathname === '/empleos' || pathname.startsWith('/empleos/') || pathname.startsWith('/convocatorias/')
                ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5'
            }`}
          >
            Convocatorias
          </Link>

          <Link
            href="/match-cv"
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              pathname.startsWith('/match-cv')
                ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5'
            }`}
          >
            Evaluador CV
          </Link>

          <Link
            href="/trabajo-remoto"
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              pathname.startsWith('/trabajo-remoto')
                ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5'
            }`}
          >
            Remoto
          </Link>

          <Link
            href="/guias"
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              pathname.startsWith('/guias')
                ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5'
            }`}
          >
            Guías CAS
          </Link>

          {/* Tools Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={toolsOpen}
              className={`px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                toolsOpen || isToolActive
                  ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5'
              }`}
            >
              <span>Herramientas</span>
              <ChevronDown
                size={15}
                className={`text-slate-400 transition-transform duration-150 ${toolsOpen ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''}`}
              />
            </button>

            {toolsOpen && (
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[600px] p-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)] grid grid-cols-2 gap-1.5 z-50">
                {HERRAMIENTAS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setToolsOpen(false)}
                      className={`p-3 rounded-xl transition-colors flex items-start gap-3 group ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 flex items-center justify-center shrink-0 transition-colors">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <span className="font-display font-bold text-[13px] text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors block">
                          {item.title}
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-snug font-normal">
                          {item.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}

                <div className="col-span-2 mt-1 pt-2.5 px-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Acceso libre y gratuito para postulantes</span>
                  <Link
                    href="/mis-postulaciones"
                    onClick={() => setToolsOpen(false)}
                    className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Mis Postulaciones</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/mis-postulaciones"
            title="Mis Postulaciones y Checklist CAS"
            className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              pathname === '/mis-postulaciones'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <Bookmark size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="hidden md:inline">Guardadas</span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-mono-num font-bold leading-none">
                {savedCount}
              </span>
            )}
          </Link>

          <Link
            href="/publicar-empleo"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            <PlusCircle size={14} />
            <span>Publicar Oferta</span>
          </Link>

          <ChambaThemeToggle />
          <MobileNavMenu />
        </div>
      </div>
    </header>
  );
}
