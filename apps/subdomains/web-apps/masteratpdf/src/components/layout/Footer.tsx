import Link from 'next/link';
import React from 'react';
import { Files, ShieldCheck, Cpu, ArrowUpRight, Zap, Heart } from 'lucide-react';
import { TOOLS } from '@/lib/tools';

export const Footer = () => {
    const currentYear = new Date().getFullYear();

    const organizeTools = TOOLS.filter(t => t.category === 'organize');
    const convertTools = TOOLS.filter(t => t.category === 'to-pdf' || t.category === 'from-pdf');
    const optimizeTools = TOOLS.filter(t => t.category === 'optimize' || t.category === 'security');

    return (
        <footer className="w-full border-t border-line bg-surface mt-20 transition-colors">
            {/* Top highlight bar */}
            <div className="border-b border-line bg-canvas">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-ink-2">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span><strong>Privacidad por Diseño:</strong> Procesamiento local WebAssembly + conversión efímera con borrado automático inmediato.</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted">
                            <Cpu className="w-4 h-4 text-brand shrink-0" />
                            <span>Acelerado con WebAssembly, PDF.js v5 & Motor PyMuPDF</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Columns */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8">

                    {/* Brand Column */}
                    <div className="md:col-span-2 space-y-4 pr-4">
                        <Link href="/" className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
                                <Files className="w-4 h-4" />
                            </div>
                            <span className="text-lg font-black text-ink tracking-tight">
                                MasterAt<span className="text-brand">PDF</span> <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand/10 text-brand font-bold border border-brand/20">PRO</span>
                            </span>
                        </Link>
                        <p className="text-xs text-ink-2 leading-relaxed max-w-sm">
                            La suite integral de 24 herramientas PDF con arquitectura híbrida profesional. Une, divide, comprime, recorta, imprime en póster, rota, cifra con AES-256, convierte a Office y organiza documentos de hasta 250 MB con total privacidad y velocidad.
                        </p>
                        <div className="pt-2 flex flex-col gap-1.5">
                            <a
                                href="https://www.atpdev.dev"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                            >
                                <span>Explorar Ecosistema ATP DEV</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                            <a
                                href="https://convocatoriaspe.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-2 hover:text-brand hover:underline"
                            >
                                <span>ConvocatoriasPE — Convocatorias Perú CAS y Empleos</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                        </div>
                    </div>

                    {/* Column 1: Organizar */}
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-ink mb-3.5">
                            Organizar PDF
                        </p>
                        <ul className="space-y-2 text-xs">
                            {organizeTools.map(t => (
                                <li key={t.id}>
                                    <Link
                                        href={t.href}
                                        className="text-ink-2 hover:text-brand transition-colors flex items-center gap-1.5"
                                    >
                                        <span>{t.name}</span>
                                        {t.isNew && (
                                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-brand-soft text-brand font-bold">
                                                NUEVO
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Column 2: Conversión */}
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-ink mb-3.5">
                            Conversión
                        </p>
                        <ul className="space-y-2 text-xs">
                            {convertTools.map(t => (
                                <li key={t.id}>
                                    <Link
                                        href={t.href}
                                        className="text-ink-2 hover:text-brand transition-colors flex items-center gap-1.5"
                                    >
                                        <span>{t.name}</span>
                                        {t.isNew && (
                                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-brand-soft text-brand font-bold">
                                                NUEVO
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Column 3: Optimización y Seguridad */}
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-ink mb-3.5">
                            Optimizar & Más
                        </p>
                        <ul className="space-y-2 text-xs">
                            {optimizeTools.map(t => (
                                <li key={t.id}>
                                    <Link
                                        href={t.href}
                                        className="text-ink-2 hover:text-brand transition-colors flex items-center gap-1.5"
                                    >
                                        <span>{t.name}</span>
                                        {t.isNew && (
                                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-brand-soft text-brand font-bold">
                                                NUEVO
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
                    <p>© {currentYear} MasterAtPDF · Diseñado con precisión por ATP DEV Ecosystem.</p>
                    <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
                        <Link href="/sobre-nosotros" className="hover:text-brand transition-colors">
                            Sobre Nosotros
                        </Link>
                        <Link href="/privacidad" className="hover:text-brand transition-colors">
                            Privacidad
                        </Link>
                        <Link href="/politica-de-cookies" className="hover:text-brand transition-colors">
                            Política de Cookies
                        </Link>
                        <a href="#cookies-config" className="hover:text-brand transition-colors">
                            Configurar Cookies
                        </a>
                        <Link href="/terminos" className="hover:text-brand transition-colors">
                            Términos de Uso
                        </Link>
                        <Link href="/contacto" className="hover:text-brand transition-colors">
                            Contacto
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};
