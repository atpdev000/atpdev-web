'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Grid2x2,
    LayoutGrid,
    Printer,
    Trash2,
    X,
    ZoomIn,
} from 'lucide-react';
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

interface TilePreview {
    index: number;
    row: number;
    col: number;
    dataUrl: string;
    label: string;
}

/**
 * Generates exact visual sheet previews matching pdfPoster.ts geometry:
 * each tile shows the real white sheet, printer margin, cut marks, label,
 * and exact cropped/scaled slice of the source page.
 */
function buildSheetPreviews(
    srcCanvas: HTMLCanvasElement,
    cols: number,
    rows: number,
    sheetWmm: number,
    sheetHmm: number,
    marginMm: number,
    overlapMm: number,
    showCutMarks: boolean,
    pageNumLabel?: string
): TilePreview[] {
    const srcW = srcCanvas.width;
    const srcH = srcCanvas.height;
    if (srcW < 10 || srcH < 10) return [];

    // Choose comfortable preview pixel size per sheet (higher res when fewer tiles)
    const maxEdgePx = cols * rows <= 4 ? 520 : cols * rows <= 9 ? 380 : 280;
    const pxPerMm = maxEdgePx / Math.max(sheetWmm, sheetHmm);
    const canvasW = Math.max(120, Math.round(sheetWmm * pxPerMm));
    const canvasH = Math.max(120, Math.round(sheetHmm * pxPerMm));

    const marginPx = marginMm * pxPerMm;
    const printW = Math.max(20, canvasW - marginPx * 2);
    const printH = Math.max(20, canvasH - marginPx * 2);
    const safeOverlapX = cols > 1 ? Math.min(overlapMm * pxPerMm, printW * 0.25) : 0;
    const safeOverlapY = rows > 1 ? Math.min(overlapMm * pxPerMm, printH * 0.25) : 0;

    const stepX = printW - safeOverlapX;
    const stepY = printH - safeOverlapY;
    const totalPosterW = cols * printW - (cols - 1) * safeOverlapX;
    const totalPosterH = rows * printH - (rows - 1) * safeOverlapY;

    const scale = Math.min(totalPosterW / srcW, totalPosterH / srcH);
    const scaledW = srcW * scale;
    const scaledH = srcH * scale;
    const padX = (totalPosterW - scaledW) / 2;
    const padY = (totalPosterH - scaledH) / 2;

    const totalTiles = cols * rows;
    const previews: TilePreview[] = [];
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = canvasW;
    tileCanvas.height = canvasH;
    const ctx = tileCanvas.getContext('2d');
    if (!ctx) return [];

    let idx = 0;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            idx++;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvasW, canvasH);

            const tileLeft = c * stepX;
            const tileRight = tileLeft + printW;
            const tileTop = r * stepY;
            const tileBottom = tileTop + printH;

            const ix1 = Math.max(tileLeft, padX);
            const ix2 = Math.min(tileRight, padX + scaledW);
            const iy1 = Math.max(tileTop, padY);
            const iy2 = Math.min(tileBottom, padY + scaledH);

            if (ix2 > ix1 + 0.5 && iy2 > iy1 + 0.5) {
                const sx = ((ix1 - padX) / scaledW) * srcW;
                const sy = ((iy1 - padY) / scaledH) * srcH;
                const sw = ((ix2 - ix1) / scaledW) * srcW;
                const sh = ((iy2 - iy1) / scaledH) * srcH;

                const dx = marginPx + (ix1 - tileLeft);
                const dy = marginPx + (iy1 - tileTop);
                const dw = ix2 - ix1;
                const dh = iy2 - iy1;

                ctx.drawImage(srcCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
            }

            if (showCutMarks) {
                ctx.save();
                ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 4]);
                ctx.strokeRect(marginPx + 0.5, marginPx + 0.5, printW - 1, printH - 1);
                ctx.setLineDash([]);

                // Corner crosshairs
                const mark = Math.min(10, Math.max(4, marginPx * 0.7));
                ctx.strokeStyle = 'rgba(71, 85, 105, 0.85)';
                const corners = [
                    { x: marginPx, y: marginPx, dx: -1, dy: -1 },
                    { x: marginPx + printW, y: marginPx, dx: 1, dy: -1 },
                    { x: marginPx, y: marginPx + printH, dx: -1, dy: 1 },
                    { x: marginPx + printW, y: marginPx + printH, dx: 1, dy: 1 },
                ];
                for (const k of corners) {
                    ctx.beginPath();
                    ctx.moveTo(k.x, k.y);
                    ctx.lineTo(k.x + k.dx * mark, k.y);
                    ctx.moveTo(k.x, k.y);
                    ctx.lineTo(k.x, k.y + k.dy * mark);
                    ctx.stroke();
                }

                if (marginPx >= 10) {
                    const prefix = pageNumLabel ? `${pageNumLabel} · ` : '';
                    const txt = `${prefix}Fila ${r + 1}, Col ${c + 1} (${idx}/${totalTiles})`;
                    ctx.fillStyle = '#475569';
                    ctx.font = `600 ${Math.max(8, Math.min(11, Math.round(marginPx * 0.6)))}px system-ui, sans-serif`;
                    ctx.fillText(txt, marginPx + 2, Math.max(9, marginPx - 3));
                }
                ctx.restore();
            }

            previews.push({
                index: idx,
                row: r + 1,
                col: c + 1,
                dataUrl: tileCanvas.toDataURL('image/jpeg', 0.88),
                label: `Hoja ${idx} · Fila ${r + 1}, Col ${c + 1}`,
            });
        }
    }

    return previews;
}

export default function PosterPage() {
    const tool = getTool('poster');
    const { stage, progress, message, run, download, backToEdit, reset, error, setError } = useToolFlow();

    const [file, setFile] = useState<File | null>(null);
    const [numPages, setNumPages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState<number>(0);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [pageSizePt, setPageSizePt] = useState<{ width: number; height: number } | null>(null);
    const [canvasVersion, setCanvasVersion] = useState<number>(0);

    const [cols, setCols] = useState<number>(2);
    const [rows, setRows] = useState<number>(2);
    const [paperSize, setPaperSize] = useState<PosterPaperSize>('a4');
    const [orientation, setOrientation] = useState<PosterOrientation>('auto');
    const [marginMm, setMarginMm] = useState<number>(8);
    const [overlapMm, setOverlapMm] = useState<number>(5);
    const [showCutMarks, setShowCutMarks] = useState<boolean>(true);
    const [applyScope, setApplyScope] = useState<'current' | 'all'>('current');
    const [viewMode, setViewMode] = useState<'grid' | 'sheets'>('grid');
    const [zoomedTileIdx, setZoomedTileIdx] = useState<number | null>(null);

    const renderedCanvasRef = useRef<HTMLCanvasElement | null>(null);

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

                const vp = page.getViewport({ scale: 1.8 });
                const canvas = document.createElement('canvas');
                canvas.width = vp.width;
                canvas.height = vp.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
                    if (!cancelled) {
                        renderedCanvasRef.current = canvas;
                        setPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
                        setCanvasVersion((v) => v + 1);
                    }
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

    const srcW = pageSizePt?.width ?? 595;
    const srcH = pageSizePt?.height ?? 842;
    const resolvedSheet = resolveSheetMm(paperSize, orientation, srcW, srcH, cols, rows);

    const sheetPreviews = useMemo<TilePreview[]>(() => {
        if (!renderedCanvasRef.current || canvasVersion === 0) return [];
        return buildSheetPreviews(
            renderedCanvasRef.current,
            cols,
            rows,
            resolvedSheet.widthMm,
            resolvedSheet.heightMm,
            marginMm,
            overlapMm,
            showCutMarks,
            numPages > 1 && applyScope === 'all' ? `Pág. ${currentPage + 1}` : undefined
        );
    }, [
        canvasVersion,
        cols,
        rows,
        resolvedSheet.widthMm,
        resolvedSheet.heightMm,
        marginMm,
        overlapMm,
        showCutMarks,
        numPages,
        applyScope,
        currentPage,
    ]);

    useEffect(() => {
        if (zoomedTileIdx !== null && zoomedTileIdx >= sheetPreviews.length) {
            setZoomedTileIdx(null);
        }
    }, [sheetPreviews.length, zoomedTileIdx]);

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
            setZoomedTileIdx(null);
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
        setZoomedTileIdx(null);
        renderedCanvasRef.current = null;
        setCanvasVersion(0);
        reset();
    };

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

    const activeZoomTile = zoomedTileIdx !== null ? sheetPreviews[zoomedTileIdx] : null;

    return (
        <>
            <Workspace
                title={tool.name}
                actionLabel={`Generar Póster (${totalOutputSheets} hojas)`}
                onAction={handleGeneratePoster}
                actionDisabled={!file}
                error={error}
                toolbar={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-bold uppercase tracking-wider text-ink shrink-0">
                                Página {currentPage + 1} de {numPages || 1}
                            </span>
                            {file && (
                                <span className="text-xs text-ink-2 truncate max-w-[200px] sm:max-w-[300px]">
                                    ({file.name} · {formatBytes(file.size)})
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {/* View mode switch: Mural Grid vs Real Sheet-by-Sheet Print Preview */}
                            <div className="inline-flex rounded-xl bg-surface border border-line p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        viewMode === 'grid'
                                            ? 'bg-brand text-white shadow-xs'
                                            : 'text-ink-2 hover:text-ink'
                                    }`}
                                >
                                    <Grid2x2 className="w-3.5 h-3.5" />
                                    <span>Mural</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('sheets')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        viewMode === 'sheets'
                                            ? 'bg-brand text-white shadow-xs'
                                            : 'text-ink-2 hover:text-ink'
                                    }`}
                                >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Vista previa ({cols * rows} hojas)</span>
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                                disabled={currentPage <= 0}
                                aria-label="Página anterior"
                                className="p-1.5 rounded-lg bg-surface border border-line text-ink hover:border-line-strong disabled:opacity-40 cursor-pointer transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.min(Math.max(0, numPages - 1), p + 1))}
                                disabled={currentPage >= numPages - 1}
                                aria-label="Página siguiente"
                                className="p-1.5 rounded-lg bg-surface border border-line text-ink hover:border-line-strong disabled:opacity-40 cursor-pointer transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={handleRestart}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-line hover:border-danger hover:text-danger text-xs font-semibold text-ink-2 cursor-pointer transition-colors"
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
                                                    ? 'bg-brand/15 border-brand text-brand shadow-xs'
                                                    : 'bg-surface border-line text-ink hover:border-line-strong'
                                            }`}
                                        >
                                            <span className="block text-xs font-extrabold">{p.label}</span>
                                            <span className="block text-[10px] text-ink-2">{p.sub}</span>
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
                            Usa <strong>Vista previa ({cols * rows} hojas)</strong> para revisar cada hoja exacta antes de descargar. Al imprimir elige <strong>Escala 100% (Tamaño real)</strong>.
                        </Notice>
                    </div>
                }
            >
                <div className="flex flex-col items-center gap-4">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-line text-xs font-semibold text-ink shadow-xs">
                            <LayoutGrid className="w-3.5 h-3.5 text-brand" />
                            <span>
                                Cuadrícula {cols}×{rows} ({cols * rows} hojas {paperSize.toUpperCase()} {resolvedSheet.isLandscape ? 'Horiz.' : 'Vert.'}) · Mural:{' '}
                                <strong className="text-brand">{assembledWcm} × {assembledHcm} cm</strong>
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setViewMode(viewMode === 'grid' ? 'sheets' : 'grid')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line hover:border-brand text-xs font-semibold text-ink transition-colors cursor-pointer"
                        >
                            <Eye className="w-3.5 h-3.5 text-brand" />
                            <span>{viewMode === 'grid' ? 'Ver hoja por hoja' : 'Ver mural completo'}</span>
                        </button>
                    </div>

                    {viewMode === 'sheets' ? (
                        <div className="w-full max-w-4xl space-y-3">
                            <p className="text-xs text-ink-2 text-center">
                                Así saldrá exactamente cada hoja en tu impresora (con margen de {marginMm} mm y solape de {overlapMm} mm). Haz clic en cualquier hoja para ampliarla.
                            </p>
                            <div
                                className="grid gap-4 mx-auto"
                                style={{
                                    gridTemplateColumns: `repeat(${Math.min(cols, 3)}, minmax(0, 1fr))`,
                                }}
                            >
                                {sheetPreviews.map((tile, i) => (
                                    <button
                                        key={tile.index}
                                        type="button"
                                        onClick={() => setZoomedTileIdx(i)}
                                        className="group relative flex flex-col items-center gap-2 p-3 rounded-2xl bg-surface border border-line hover:border-brand shadow-card hover:shadow-lift transition-all cursor-pointer text-left"
                                    >
                                        <div className="relative w-full overflow-hidden rounded-lg border border-line bg-white shadow-xs">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={tile.dataUrl}
                                                alt={tile.label}
                                                className="w-full h-auto block select-none"
                                                draggable={false}
                                            />
                                            <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                                <ZoomIn className="w-3.5 h-3.5" />
                                            </span>
                                        </div>
                                        <div className="w-full flex items-center justify-between text-[11px] font-bold text-ink px-0.5">
                                            <span>Hoja {tile.index}</span>
                                            <span className="text-ink-2 font-semibold">
                                                Fila {tile.row} · Col {tile.col}
                                            </span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <>
                            <p className="text-xs text-ink-2 text-center">
                                Haz clic sobre cualquier cuadrante para inspeccionar cómo saldrá esa hoja impresa.
                            </p>
                            <div className="relative inline-block bg-white rounded-xl shadow-lift border border-line overflow-hidden select-none">
                                {previewUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={previewUrl}
                                        alt={`Vista previa póster página ${currentPage + 1}`}
                                        className="block max-h-[70vh] w-auto object-contain select-none pointer-events-none"
                                        draggable={false}
                                    />
                                ) : (
                                    <div className="w-[420px] max-w-[85vw] h-[560px] flex items-center justify-center text-xs text-muted">
                                        Renderizando página…
                                    </div>
                                )}

                                {previewUrl && (
                                    <div
                                        className="absolute inset-0 grid"
                                        style={{
                                            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                                            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                                        }}
                                    >
                                        {Array.from({ length: cols * rows }).map((_, idx) => {
                                            const r = Math.floor(idx / cols) + 1;
                                            const c = (idx % cols) + 1;
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setZoomedTileIdx(idx)}
                                                    title={`Ampliar Hoja ${idx + 1} (Fila ${r}, Col ${c})`}
                                                    className="group relative border border-dashed border-sky-600/80 bg-sky-500/[0.03] hover:bg-sky-500/15 transition-colors flex items-center justify-center cursor-pointer"
                                                >
                                                    <span className="px-2 py-0.5 rounded-md bg-slate-900/85 group-hover:bg-brand text-white text-[10px] sm:text-[11px] font-bold tabular-nums shadow-sm transition-colors">
                                                        Hoja {idx + 1} · F{r}C{c}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </Workspace>

            {/* Full-screen single-sheet Print Preview Zoom Modal */}
            {activeZoomTile && zoomedTileIdx !== null && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
                    onClick={() => setZoomedTileIdx(null)}
                >
                    <div
                        className="relative w-full max-w-2xl bg-surface border border-line rounded-2xl shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-surface-2">
                            <div>
                                <p className="text-sm font-bold text-ink">{activeZoomTile.label}</p>
                                <p className="text-[11px] text-ink-2">
                                    Papel {paperSize.toUpperCase()} ({resolvedSheet.widthMm} × {resolvedSheet.heightMm} mm) · Margen {marginMm} mm · Solape {overlapMm} mm
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setZoomedTileIdx(null)}
                                aria-label="Cerrar vista previa"
                                className="p-1.5 rounded-lg bg-surface border border-line text-ink hover:border-brand cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-5 bg-canvas flex justify-center max-h-[72vh] overflow-auto">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={activeZoomTile.dataUrl}
                                alt={activeZoomTile.label}
                                className="max-h-[64vh] w-auto rounded-lg shadow-lift border border-line bg-white"
                            />
                        </div>

                        <div className="flex items-center justify-between px-4 py-3 border-t border-line bg-surface">
                            <button
                                type="button"
                                disabled={zoomedTileIdx <= 0}
                                onClick={() => setZoomedTileIdx((i) => (i !== null ? Math.max(0, i - 1) : null))}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 border border-line text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Hoja anterior</span>
                            </button>
                            <span className="text-xs font-bold text-ink-2 tabular-nums">
                                Hoja {zoomedTileIdx + 1} de {sheetPreviews.length}
                            </span>
                            <button
                                type="button"
                                disabled={zoomedTileIdx >= sheetPreviews.length - 1}
                                onClick={() =>
                                    setZoomedTileIdx((i) =>
                                        i !== null ? Math.min(sheetPreviews.length - 1, i + 1) : null
                                    )
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 border border-line text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer"
                            >
                                <span>Hoja siguiente</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
