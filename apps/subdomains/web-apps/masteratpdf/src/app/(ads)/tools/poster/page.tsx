'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Grid2x2, Trash2 } from 'lucide-react';
import { getTool } from '@/lib/tools';
import { formatBytes, validateFiles } from '@/lib/files';
import { useToolFlow } from '@/hooks/useToolFlow';
import { loadPdfDocument, formatPdfError } from '@/lib/pdf/pdfHelper';
import {
    createPosterPdf,
    resolveSheetMm,
    type PosterOrientation,
    type PosterPaperSize,
} from '@/lib/pdf/pdfPoster';
import { ToolUpload } from '@/components/tool/ToolUpload';
import { Workspace, SidebarSection, Segmented, StatRow, Notice } from '@/components/tool/Workspace';
import { ProcessingView, DownloadView } from '@/components/tool/FlowViews';

const GRID_PRESETS: { cols: number; rows: number; label: string; sub: string }[] = [
    { cols: 1, rows: 2, label: '1 × 2', sub: '2 hojas (alto)' },
    { cols: 2, rows: 1, label: '2 × 1', sub: '2 hojas (ancho)' },
    { cols: 2, rows: 2, label: '2 × 2', sub: '4 hojas · Póster' },
    { cols: 2, rows: 3, label: '2 × 3', sub: '6 hojas (alto)' },
    { cols: 3, rows: 2, label: '3 × 2', sub: '6 hojas (ancho)' },
    { cols: 3, rows: 3, label: '3 × 3', sub: '9 hojas · Mural' },
];

export default function PosterPage() {
    const tool = getTool('poster');
    const { stage, progress, message, run, download, backToEdit, reset, error, setError } = useToolFlow();

    const [file, setFile] = useState<File | null>(null);
    const [numPages, setNumPages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState<number>(0);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [pageSizePt, setPageSizePt] = useState<{ width: number; height: number } | null>(null);

    const [cols, setCols] = useState<number>(2);
    const [rows, setRows] = useState<number>(2);
    const [paperSize, setPaperSize] = useState<PosterPaperSize>('a4');
    const [orientation, setOrientation] = useState<PosterOrientation>('auto');
    const [marginMm, setMarginMm] = useState<number>(8);
    const [overlapMm, setOverlapMm] = useState<number>(5);
    const [showCutMarks, setShowCutMarks] = useState<boolean>(true);
    const [applyScope, setApplyScope] = useState<'current' | 'all'>('current');

    useEffect(() => {
        let cancelled = false;
        const renderPage = async () => {
            if (!file) return;
            try {
                const buf = await file.arrayBuffer();
                const pdf = await loadPdfDocument(buf);
                if (cancelled) return;
                setNumPages(pdf.numPages);
                const page = await pdf.getPage(Math.min(currentPage + 1, pdf.numPages));
                const vpBase = page.getViewport({ scale: 1 });
                if (!cancelled) {
                    setPageSizePt({ width: vpBase.width, height: vpBase.height });
                }

                const vp = page.getViewport({ scale: 1.5 });
                const canvas = document.createElement('canvas');
                canvas.width = vp.width;
                canvas.height = vp.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
                    if (!cancelled) setPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
                }
            } catch (err) {
                if (!cancelled) setError(formatPdfError(err));
            }
        };
        renderPage();
        return () => {
            cancelled = true;
        };
    }, [file, currentPage, setError]);

    const handleUpload = (files: File[]) => {
        const { valid, errors } = validateFiles(files, {
            accept: ['.pdf', 'application/pdf'],
            maxFiles: 1,
        });
        if (errors.length > 0) {
            setError(errors.map((e) => e.error).join(' · '));
            return;
        }
        if (valid.length > 0) {
            setFile(valid[0]);
            setCurrentPage(0);
            setPreviewUrl(null);
            setPageSizePt(null);
        }
    };

    const handleGeneratePoster = () => {
        if (!file) return;
        run(async (setProgress) => {
            setProgress(20, 'Preparando cuadrícula vectorial sin pérdida de calidad…');
            const buffer = await file.arrayBuffer();
            const pageIndices = applyScope === 'current' ? [currentPage] : undefined;

            setProgress(60, `Generando mosaico ${cols}×${rows} (${cols * rows} hojas por página)…`);
            const bytes = await createPosterPdf(buffer, {
                cols,
                rows,
                paperSize,
                orientation,
                marginMm,
                overlapMm,
                showCutMarks,
                pageIndices,
            });
            setProgress(100, '¡PDF en formato póster listo para imprimir!');

            const baseName = file.name.replace(/\.pdf$/i, '');
            return {
                blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
                fileName: `${baseName}-poster-${cols}x${rows}.pdf`,
            };
        });
    };

    const handleRestart = () => {
        setFile(null);
        setPreviewUrl(null);
        setPageSizePt(null);
        setNumPages(0);
        reset();
    };

    const srcW = pageSizePt?.width ?? 595;
    const srcH = pageSizePt?.height ?? 842;
    const resolvedSheet = resolveSheetMm(paperSize, orientation, srcW, srcH, cols, rows);
    const printableW = Math.max(20, resolvedSheet.widthMm - marginMm * 2);
    const printableH = Math.max(20, resolvedSheet.heightMm - marginMm * 2);
    const assembledWcm = Math.round(((cols * printableW - Math.max(0, cols - 1) * overlapMm) / 10) * 10) / 10;
    const assembledHcm = Math.round(((rows * printableH - Math.max(0, rows - 1) * overlapMm) / 10) * 10) / 10;

    const pagesToConvert = applyScope === 'current' ? 1 : Math.max(1, numPages);
    const totalOutputSheets = cols * rows * pagesToConvert;

    if (!file && stage === 'edit') {
        return (
            <ToolUpload
                tool={tool}
                accept=".pdf,application/pdf"
                multiple={false}
                buttonLabel="Seleccionar archivo PDF"
                dropLabel="o arrastra y suelta el PDF que quieres ampliar en varias hojas"
                error={error}
                onFiles={handleUpload}
            />
        );
    }

    if (stage === 'processing') {
        return <ProcessingView title="Dividiendo en varias hojas…" progress={progress} message={message} />;
    }

    if (stage === 'done') {
        return (
            <DownloadView
                title="¡PDF en póster listo para imprimir!"
                downloadLabel={`Descargar PDF (${totalOutputSheets} hojas)`}
                onDownload={download}
                onBack={backToEdit}
                onRestart={handleRestart}
                toolId="poster"
            />
        );
    }

    return (
        <Workspace
            title={tool.name}
            actionLabel={`Generar Póster (${totalOutputSheets} hojas)`}
            onAction={handleGeneratePoster}
            actionDisabled={!file}
            error={error}
            toolbar={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold uppercase tracking-wider text-ink-2 shrink-0">
                            Página {currentPage + 1} de {numPages || 1}
                        </span>
                        {file && (
                            <span className="text-xs text-muted truncate max-w-[220px] sm:max-w-[320px]">
                                ({file.name} · {formatBytes(file.size)})
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                            disabled={currentPage <= 0}
                            aria-label="Página anterior"
                            className="p-1.5 rounded-lg bg-surface border border-line disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(Math.max(0, numPages - 1), p + 1))}
                            disabled={currentPage >= numPages - 1}
                            aria-label="Página siguiente"
                            className="p-1.5 rounded-lg bg-surface border border-line disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleRestart}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-line hover:border-danger hover:text-danger text-xs font-semibold text-muted cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Cambiar archivo</span>
                        </button>
                    </div>
                </div>
            }
            options={
                <div className="space-y-5">
                    <SidebarSection title="Tamaño del póster (hojas)">
                        <div className="grid grid-cols-2 gap-2">
                            {GRID_PRESETS.map((p) => {
                                const active = cols === p.cols && rows === p.rows;
                                return (
                                    <button
                                        key={p.label}
                                        type="button"
                                        onClick={() => {
                                            setCols(p.cols);
                                            setRows(p.rows);
                                        }}
                                        className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                            active
                                                ? 'bg-brand/10 border-brand text-brand shadow-xs'
                                                : 'bg-surface border-line text-ink hover:border-ink/30'
                                        }`}
                                    >
                                        <span className="block text-xs font-extrabold">{p.label}</span>
                                        <span className="block text-[10px] text-muted">{p.sub}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-1">
                            <div className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold text-ink">
                                    <span>Columnas</span>
                                    <span className="text-brand tabular-nums">{cols}</span>
                                </div>
                                <input
                                    type="range"
                                    min={1}
                                    max={5}
                                    step={1}
                                    value={cols}
                                    onChange={(e) => setCols(Number(e.target.value))}
                                    className="w-full accent-[var(--brand)] cursor-pointer"
                                />
                            </div>
                            <div className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold text-ink">
                                    <span>Filas</span>
                                    <span className="text-brand tabular-nums">{rows}</span>
                                </div>
                                <input
                                    type="range"
                                    min={1}
                                    max={5}
                                    step={1}
                                    value={rows}
                                    onChange={(e) => setRows(Number(e.target.value))}
                                    className="w-full accent-[var(--brand)] cursor-pointer"
                                />
                            </div>
                        </div>
                    </SidebarSection>

                    <SidebarSection title="Papel de tu impresora">
                        <Segmented
                            value={paperSize}
                            onChange={(v) => setPaperSize(v as PosterPaperSize)}
                            options={[
                                { value: 'a4', label: 'A4' },
                                { value: 'letter', label: 'Carta' },
                                { value: 'legal', label: 'Oficio' },
                            ]}
                        />
                        <Segmented
                            value={orientation}
                            onChange={(v) => setOrientation(v as PosterOrientation)}
                            options={[
                                { value: 'auto', label: 'Auto' },
                                { value: 'portrait', label: 'Vertical' },
                                { value: 'landscape', label: 'Horizontal' },
                            ]}
                        />
                    </SidebarSection>

                    <SidebarSection title="Márgenes y armado">
                        <div className="space-y-3">
                            <div className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold text-ink">
                                    <span>Margen de impresora</span>
                                    <span className="text-brand tabular-nums">{marginMm} mm</span>
                                </div>
                                <input
                                    type="range"
                                    min={0}
                                    max={20}
                                    step={1}
                                    value={marginMm}
                                    onChange={(e) => setMarginMm(Number(e.target.value))}
                                    className="w-full accent-[var(--brand)] cursor-pointer"
                                />
                            </div>
                            <div className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold text-ink">
                                    <span>Pestaña de pegado (solape)</span>
                                    <span className="text-brand tabular-nums">{overlapMm} mm</span>
                                </div>
                                <input
                                    type="range"
                                    min={0}
                                    max={15}
                                    step={1}
                                    value={overlapMm}
                                    onChange={(e) => setOverlapMm(Number(e.target.value))}
                                    className="w-full accent-[var(--brand)] cursor-pointer"
                                />
                            </div>
                            <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={showCutMarks}
                                    onChange={(e) => setShowCutMarks(e.target.checked)}
                                    className="rounded accent-[var(--brand)] cursor-pointer"
                                />
                                <span>Añadir guías de corte y etiqueta (Fila · Col)</span>
                            </label>
                        </div>
                    </SidebarSection>

                    {numPages > 1 && (
                        <SidebarSection title="Páginas a ampliar">
                            <Segmented
                                value={applyScope}
                                onChange={(v) => setApplyScope(v as 'current' | 'all')}
                                options={[
                                    { value: 'current', label: `Solo pág. ${currentPage + 1}` },
                                    { value: 'all', label: `Todas (${numPages})` },
                                ]}
                            />
                        </SidebarSection>
                    )}

                    <SidebarSection title="Resumen de impresión">
                        <StatRow
                            label="Hojas a imprimir"
                            value={`${totalOutputSheets} hojas (${paperSize.toUpperCase()} ${resolvedSheet.isLandscape ? 'Horiz.' : 'Vert.'})`}
                        />
                        <StatRow label="Tamaño armado" value={`${assembledWcm} × ${assembledHcm} cm`} />
                        <StatRow label="Calidad" value="100% Vectorial (nítido)" />
                    </SidebarSection>

                    <Notice tone="info">
                        Al imprimir el PDF descargado, elige <strong>Escala 100% (Tamaño real)</strong> en tu impresora. Luego recorta por la línea punteada y pega siguiendo el orden <strong>Fila · Col</strong>.
                    </Notice>
                </div>
            }
        >
            <div className="flex flex-col items-center gap-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-line text-xs font-semibold text-ink shadow-xs">
                    <Grid2x2 className="w-3.5 h-3.5 text-brand" />
                    <span>
                        Cuadrícula {cols}×{rows} ({cols * rows} hojas {paperSize.toUpperCase()}) · Mural armado:{' '}
                        <strong className="text-brand">{assembledWcm} × {assembledHcm} cm</strong>
                    </span>
                </div>

                <div className="relative inline-block bg-white rounded-xl shadow-lift border border-line overflow-hidden select-none">
                    {previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={previewUrl}
                            alt={`Vista previa póster página ${currentPage + 1}`}
                            className="block max-h-[72vh] w-auto object-contain select-none pointer-events-none"
                            draggable={false}
                        />
                    ) : (
                        <div className="w-[420px] max-w-[85vw] h-[560px] flex items-center justify-center text-xs text-muted">
                            Renderizando página…
                        </div>
                    )}

                    {previewUrl && (
                        <div
                            className="absolute inset-0 grid pointer-events-none"
                            style={{
                                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                            }}
                        >
                            {Array.from({ length: cols * rows }).map((_, idx) => {
                                const r = Math.floor(idx / cols) + 1;
                                const c = (idx % cols) + 1;
                                return (
                                    <div
                                        key={idx}
                                        className="relative border border-dashed border-sky-600/80 bg-sky-500/[0.04] flex items-center justify-center"
                                    >
                                        <span className="px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] sm:text-[11px] font-bold tabular-nums shadow-sm">
                                            Hoja {idx + 1} · F{r}C{c}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </Workspace>
    );
}
