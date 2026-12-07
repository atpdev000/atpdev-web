'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Maximize2,
    RefreshCw,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { getTool } from '@/lib/tools';
import { formatBytes, validateFiles } from '@/lib/files';
import { useToolFlow } from '@/hooks/useToolFlow';
import { loadPdfDocument, formatPdfError } from '@/lib/pdf/pdfHelper';
import {
    cropPdfMargins,
    detectContentBoundsFromCanvas,
    pointsToMm,
    type CropMargins,
    type CropOutputMode,
} from '@/lib/pdf/pdfCropper';
import { ToolUpload } from '@/components/tool/ToolUpload';
import { Workspace, SidebarSection, Segmented, StatRow, Notice } from '@/components/tool/Workspace';
import { ProcessingView, DownloadView } from '@/components/tool/FlowViews';

type DragHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragState {
    handle: DragHandle;
    startX: number;
    startY: number;
    rect: DOMRect;
    startMargins: CropMargins;
}

const MIN_BOX_PERCENT = 5;

function clamp1(v: number, min: number, max: number): number {
    return Math.round(Math.max(min, Math.min(max, v)) * 10) / 10;
}

export default function CropPage() {
    const tool = getTool('crop');
    const { stage, progress, message, run, download, backToEdit, reset, error, setError } = useToolFlow();

    const [file, setFile] = useState<File | null>(null);
    const [numPages, setNumPages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState<number>(0);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [pageSizePt, setPageSizePt] = useState<{ width: number; height: number } | null>(null);
    const [applyScope, setApplyScope] = useState<'all' | 'current'>('all');
    const [outputMode, setOutputMode] = useState<CropOutputMode>('exact');
    const [previewCroppedOnly, setPreviewCroppedOnly] = useState<boolean>(false);
    const [isDragging, setIsDragging] = useState<boolean>(false);

    const [margins, setMargins] = useState<CropMargins>({
        topPercent: 10,
        bottomPercent: 10,
        leftPercent: 10,
        rightPercent: 10,
    });

    const stageRef = useRef<HTMLDivElement | null>(null);
    const renderedCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const dragRef = useRef<DragState | null>(null);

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

                // Scale 1 gives exact visual page dimensions in PDF points (respecting rotation)
                const vpBase = page.getViewport({ scale: 1 });
                if (!cancelled) {
                    setPageSizePt({ width: vpBase.width, height: vpBase.height });
                }

                const vp = page.getViewport({ scale: 1.6 });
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

    const handlePointerMove = useCallback((e: PointerEvent) => {
        const d = dragRef.current;
        if (!d || d.rect.width <= 0 || d.rect.height <= 0) return;

        const dxPct = ((e.clientX - d.startX) / d.rect.width) * 100;
        const dyPct = ((e.clientY - d.startY) / d.rect.height) * 100;
        const s = d.startMargins;

        let nextTop = s.topPercent;
        let nextBottom = s.bottomPercent;
        let nextLeft = s.leftPercent;
        let nextRight = s.rightPercent;

        if (d.handle === 'move') {
            const boxW = 100 - s.leftPercent - s.rightPercent;
            const boxH = 100 - s.topPercent - s.bottomPercent;
            nextLeft = clamp1(s.leftPercent + dxPct, 0, 100 - boxW);
            nextRight = clamp1(100 - boxW - nextLeft, 0, 100 - boxW);
            nextTop = clamp1(s.topPercent + dyPct, 0, 100 - boxH);
            nextBottom = clamp1(100 - boxH - nextTop, 0, 100 - boxH);
        } else {
            if (d.handle.includes('n')) {
                nextTop = clamp1(s.topPercent + dyPct, 0, 100 - s.bottomPercent - MIN_BOX_PERCENT);
            }
            if (d.handle.includes('s')) {
                nextBottom = clamp1(s.bottomPercent - dyPct, 0, 100 - s.topPercent - MIN_BOX_PERCENT);
            }
            if (d.handle.includes('w')) {
                nextLeft = clamp1(s.leftPercent + dxPct, 0, 100 - s.rightPercent - MIN_BOX_PERCENT);
            }
            if (d.handle.includes('e')) {
                nextRight = clamp1(s.rightPercent - dxPct, 0, 100 - s.leftPercent - MIN_BOX_PERCENT);
            }
        }

        setMargins({
            topPercent: nextTop,
            bottomPercent: nextBottom,
            leftPercent: nextLeft,
            rightPercent: nextRight,
        });
    }, []);

    const handlePointerUp = useCallback(() => {
        dragRef.current = null;
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (!isDragging) return;
        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };
    }, [isDragging, handlePointerMove, handlePointerUp]);

    const startDrag = (handle: DragHandle) => (e: React.PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!stageRef.current) return;
        const rect = stageRef.current.getBoundingClientRect();
        dragRef.current = {
            handle,
            startX: e.clientX,
            startY: e.clientY,
            rect,
            startMargins: { ...margins },
        };
        setIsDragging(true);
    };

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
            setPreviewCroppedOnly(false);
            setMargins({ topPercent: 10, bottomPercent: 10, leftPercent: 10, rightPercent: 10 });
        }
    };

    const handleAutoDetect = () => {
        if (!renderedCanvasRef.current) return;
        const detected = detectContentBoundsFromCanvas(renderedCanvasRef.current, 2.5);
        if (!detected) {
            setError('No se detectaron márgenes blancos suficientes en esta página. Ajusta el marco manualmente.');
            return;
        }
        setError(null);
        setPreviewCroppedOnly(false);
        setMargins(detected);
    };

    const handleUpdateSingleMargin = (key: keyof CropMargins, rawVal: number) => {
        setMargins((prev) => {
            const val = Math.max(0, Math.min(95, Number.isFinite(rawVal) ? rawVal : 0));
            const next = { ...prev, [key]: clamp1(val, 0, 95) };
            if (key === 'leftPercent' && next.leftPercent + next.rightPercent > 100 - MIN_BOX_PERCENT) {
                next.leftPercent = clamp1(100 - MIN_BOX_PERCENT - next.rightPercent, 0, 95);
            }
            if (key === 'rightPercent' && next.leftPercent + next.rightPercent > 100 - MIN_BOX_PERCENT) {
                next.rightPercent = clamp1(100 - MIN_BOX_PERCENT - next.leftPercent, 0, 95);
            }
            if (key === 'topPercent' && next.topPercent + next.bottomPercent > 100 - MIN_BOX_PERCENT) {
                next.topPercent = clamp1(100 - MIN_BOX_PERCENT - next.bottomPercent, 0, 95);
            }
            if (key === 'bottomPercent' && next.topPercent + next.bottomPercent > 100 - MIN_BOX_PERCENT) {
                next.bottomPercent = clamp1(100 - MIN_BOX_PERCENT - next.topPercent, 0, 95);
            }
            return next;
        });
    };

    const handleCrop = () => {
        if (!file) return;
        if (
            margins.leftPercent + margins.rightPercent > 100 - MIN_BOX_PERCENT ||
            margins.topPercent + margins.bottomPercent > 100 - MIN_BOX_PERCENT
        ) {
            setError('El área seleccionada es demasiado pequeña. Conserva al menos el 5% de ancho y alto.');
            return;
        }

        run(async (setProgress) => {
            setProgress(25, 'Calculando coordenadas exactas del recorte…');
            const buffer = await file.arrayBuffer();
            const indices = applyScope === 'current' ? [currentPage] : undefined;

            setProgress(
                65,
                outputMode === 'fit-a4'
                    ? 'Recortando y ajustando el área en hoja A4…'
                    : 'Aplicando nuevo tamaño de hoja (CropBox y MediaBox)…'
            );
            const bytes = await cropPdfMargins(buffer, margins, {
                pageIndices: indices,
                outputMode,
            });
            setProgress(100, '¡PDF recortado con éxito!');

            const baseName = file.name.replace(/\.pdf$/i, '');
            return {
                blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
                fileName: `${baseName}-recortado.pdf`,
            };
        });
    };

    const handleResetMargins = () => {
        setPreviewCroppedOnly(false);
        setMargins({ topPercent: 0, bottomPercent: 0, leftPercent: 0, rightPercent: 0 });
    };

    const handleRestart = () => {
        setFile(null);
        setPreviewUrl(null);
        setPageSizePt(null);
        setNumPages(0);
        setPreviewCroppedOnly(false);
        renderedCanvasRef.current = null;
        reset();
    };

    const keptWidthPct = Math.max(MIN_BOX_PERCENT, clamp1(100 - margins.leftPercent - margins.rightPercent, MIN_BOX_PERCENT, 100));
    const keptHeightPct = Math.max(MIN_BOX_PERCENT, clamp1(100 - margins.topPercent - margins.bottomPercent, MIN_BOX_PERCENT, 100));

    const origWmm = pageSizePt ? pointsToMm(pageSizePt.width) : null;
    const origHmm = pageSizePt ? pointsToMm(pageSizePt.height) : null;
    const outWmm = origWmm !== null ? Math.round((origWmm * keptWidthPct) / 100) : null;
    const outHmm = origHmm !== null ? Math.round((origHmm * keptHeightPct) / 100) : null;

    if (!file && stage === 'edit') {
        return (
            <ToolUpload
                tool={tool}
                accept=".pdf,application/pdf"
                multiple={false}
                buttonLabel="Seleccionar archivo PDF"
                dropLabel="o arrastra y suelta el PDF aquí"
                error={error}
                onFiles={handleUpload}
            />
        );
    }

    if (stage === 'processing') {
        return <ProcessingView title="Recortando páginas del PDF…" progress={progress} message={message} />;
    }

    if (stage === 'done') {
        return (
            <DownloadView
                title="¡PDF recortado con éxito!"
                downloadLabel="Descargar PDF Recortado"
                onDownload={download}
                onBack={backToEdit}
                onRestart={handleRestart}
                toolId="crop"
            />
        );
    }

    return (
        <Workspace
            title={tool.name}
            actionLabel="Recortar PDF"
            onAction={handleCrop}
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
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                            disabled={currentPage <= 0}
                            aria-label="Página anterior"
                            className="p-1.5 rounded-lg bg-surface border border-line text-ink hover:border-line-strong disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(Math.max(0, numPages - 1), p + 1))}
                            disabled={currentPage >= numPages - 1}
                            aria-label="Página siguiente"
                            className="p-1.5 rounded-lg bg-surface border border-line text-ink hover:border-line-strong disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleAutoDetect}
                            disabled={!previewUrl}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand/10 hover:bg-brand/20 border border-brand/30 text-xs font-bold text-brand disabled:opacity-40 cursor-pointer transition-colors"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Auto-recortar blancos</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setPreviewCroppedOnly((v) => !v)}
                            disabled={!previewUrl}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                                previewCroppedOnly
                                    ? 'bg-ink text-surface border-ink'
                                    : 'bg-surface border-line text-ink hover:border-ink/40'
                            }`}
                        >
                            {previewCroppedOnly ? <Maximize2 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{previewCroppedOnly ? 'Volver a editar' : 'Ver resultado'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleResetMargins}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink cursor-pointer"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Restablecer</span>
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
                    <SidebarSection title="Atajos de recorte rápido">
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={handleAutoDetect}
                                disabled={!previewUrl}
                                className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand/10 hover:bg-brand/20 border border-brand/30 text-xs font-bold text-brand cursor-pointer transition-colors disabled:opacity-40"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Detectar contenido automáticamente</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewCroppedOnly(false);
                                    setMargins({ topPercent: 0, bottomPercent: 50, leftPercent: 0, rightPercent: 0 });
                                }}
                                className="px-2.5 py-2 rounded-lg bg-surface hover:bg-canvas border border-line text-[11px] font-semibold text-ink cursor-pointer transition-colors"
                            >
                                Mitad superior
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewCroppedOnly(false);
                                    setMargins({ topPercent: 50, bottomPercent: 0, leftPercent: 0, rightPercent: 0 });
                                }}
                                className="px-2.5 py-2 rounded-lg bg-surface hover:bg-canvas border border-line text-[11px] font-semibold text-ink cursor-pointer transition-colors"
                            >
                                Mitad inferior
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewCroppedOnly(false);
                                    setMargins({ topPercent: 12, bottomPercent: 52, leftPercent: 15, rightPercent: 15 });
                                }}
                                className="px-2.5 py-2 rounded-lg bg-surface hover:bg-canvas border border-line text-[11px] font-semibold text-ink cursor-pointer transition-colors"
                            >
                                Solo DNI arriba
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewCroppedOnly(false);
                                    setMargins({ topPercent: 48, bottomPercent: 18, leftPercent: 15, rightPercent: 15 });
                                }}
                                className="px-2.5 py-2 rounded-lg bg-surface hover:bg-canvas border border-line text-[11px] font-semibold text-ink cursor-pointer transition-colors"
                            >
                                Solo DNI abajo
                            </button>
                        </div>
                    </SidebarSection>

                    <SidebarSection title="Tamaño de hoja de salida">
                        <Segmented
                            value={outputMode}
                            onChange={(v) => setOutputMode(v as CropOutputMode)}
                            options={[
                                { value: 'exact', label: 'Tamaño del recorte' },
                                { value: 'fit-a4', label: 'Ajustar en A4' },
                            ]}
                        />
                        <p className="text-[11px] text-muted leading-relaxed">
                            {outputMode === 'exact'
                                ? 'La hoja del PDF resultante medirá exactamente el área que seleccionaste (elimina todo lo que queda fuera).'
                                : 'Recorta el área elegida y la centra ampliada dentro de una hoja A4 lista para imprimir.'}
                        </p>
                    </SidebarSection>

                    <SidebarSection title="Aplicar recorte a">
                        <Segmented
                            value={applyScope}
                            onChange={(v) => setApplyScope(v as 'all' | 'current')}
                            options={[
                                { value: 'all', label: 'Todas las páginas' },
                                { value: 'current', label: `Solo pág. ${currentPage + 1}` },
                            ]}
                        />
                    </SidebarSection>

                    <SidebarSection title="Ajuste fino de márgenes (%)">
                        <div className="space-y-3">
                            {(
                                [
                                    { key: 'topPercent', label: 'Superior' },
                                    { key: 'bottomPercent', label: 'Inferior' },
                                    { key: 'leftPercent', label: 'Izquierdo' },
                                    { key: 'rightPercent', label: 'Derecho' },
                                ] as const
                            ).map((item) => (
                                <div key={item.key} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs font-semibold text-ink">
                                        <span>{item.label}</span>
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="number"
                                                min={0}
                                                max={95}
                                                step={0.5}
                                                aria-label={`Margen ${item.label} en porcentaje`}
                                                value={margins[item.key]}
                                                onChange={(e) => handleUpdateSingleMargin(item.key, Number(e.target.value))}
                                                className="w-14 px-1.5 py-0.5 text-right text-xs font-bold tabular-nums text-brand bg-surface border border-line rounded-md focus:outline-none focus:border-brand"
                                            />
                                            <span className="text-[11px] text-muted">%</span>
                                        </div>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={95}
                                        step={0.5}
                                        value={margins[item.key]}
                                        onChange={(e) => handleUpdateSingleMargin(item.key, Number(e.target.value))}
                                        className="w-full accent-[var(--brand)] cursor-pointer"
                                    />
                                </div>
                            ))}
                        </div>
                    </SidebarSection>

                    <SidebarSection title="Dimensiones de salida">
                        {origWmm !== null && origHmm !== null && (
                            <StatRow label="Hoja original" value={`${Math.round(origWmm)} × ${Math.round(origHmm)} mm`} />
                        )}
                        <StatRow
                            label={outputMode === 'fit-a4' ? 'Hoja final' : 'Hoja recortada'}
                            value={
                                outputMode === 'fit-a4'
                                    ? outWmm && outHmm && outWmm > outHmm
                                        ? '297 × 210 mm (A4 Horiz.)'
                                        : '210 × 297 mm (A4)'
                                    : outWmm !== null && outHmm !== null
                                        ? `${outWmm} × ${outHmm} mm`
                                        : `${keptWidthPct}% × ${keptHeightPct}%`
                            }
                        />
                        <StatRow label="Área conservada" value={`${keptWidthPct}% × ${keptHeightPct}%`} />
                        <StatRow label="Alcance" value={applyScope === 'all' ? `${numPages || 1} pág.` : `Página ${currentPage + 1}`} />
                    </SidebarSection>

                    <Notice tone="info">
                        Arrastra cualquier esquina, borde o el centro del recuadro azul directamente sobre la hoja para recortar el tamaño exacto que necesitas.
                    </Notice>
                </div>
            }
        >
            <div className="flex flex-col items-center gap-3">
                {previewUrl && !previewCroppedOnly && (
                    <p className="text-xs text-muted text-center">
                        Arrastra los puntos azules de las esquinas o bordes para recortar libremente · Arrastra el centro para mover el recuadro.
                    </p>
                )}

                {previewCroppedOnly && previewUrl ? (
                    <div className="flex flex-col items-center gap-3 w-full">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-line text-xs font-semibold text-ink shadow-xs">
                            <span>Vista previa del resultado final</span>
                            {outWmm !== null && outHmm !== null && (
                                <span className="text-brand font-bold tabular-nums">
                                    {outputMode === 'fit-a4'
                                        ? 'Ajustado a A4'
                                        : `${outWmm} × ${outHmm} mm`}
                                </span>
                            )}
                        </div>
                        <div
                            className="relative bg-white rounded-xl shadow-lift border border-line overflow-hidden max-w-full"
                            style={{
                                width: 'min(560px, 90vw)',
                                aspectRatio: `${(pageSizePt?.width || 595) * (keptWidthPct / 100)} / ${(pageSizePt?.height || 842) * (keptHeightPct / 100)}`,
                                maxHeight: '72vh',
                            }}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={previewUrl}
                                alt="Vista previa recortada"
                                draggable={false}
                                className="absolute max-w-none select-none pointer-events-none"
                                style={{
                                    width: `${(100 / keptWidthPct) * 100}%`,
                                    height: `${(100 / keptHeightPct) * 100}%`,
                                    left: `${-(margins.leftPercent / keptWidthPct) * 100}%`,
                                    top: `${-(margins.topPercent / keptHeightPct) * 100}%`,
                                }}
                            />
                        </div>
                    </div>
                ) : (
                    <div
                        ref={stageRef}
                        className="relative inline-block bg-white rounded-xl shadow-lift border border-line select-none touch-none"
                    >
                        {previewUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={previewUrl}
                                alt={`Página ${currentPage + 1}`}
                                className="block max-h-[72vh] w-auto object-contain select-none pointer-events-none rounded-xl"
                                draggable={false}
                            />
                        ) : (
                            <div className="w-[420px] max-w-[85vw] h-[560px] flex items-center justify-center text-xs text-muted">
                                Renderizando página…
                            </div>
                        )}

                        {previewUrl && (
                            <>
                                {/* Dark outer mask (exact trimmed regions) */}
                                <div
                                    className="absolute top-0 left-0 right-0 bg-slate-950/55 pointer-events-none rounded-t-xl"
                                    style={{ height: `${margins.topPercent}%` }}
                                />
                                <div
                                    className="absolute bottom-0 left-0 right-0 bg-slate-950/55 pointer-events-none rounded-b-xl"
                                    style={{ height: `${margins.bottomPercent}%` }}
                                />
                                <div
                                    className="absolute bg-slate-950/55 pointer-events-none"
                                    style={{
                                        top: `${margins.topPercent}%`,
                                        bottom: `${margins.bottomPercent}%`,
                                        left: 0,
                                        width: `${margins.leftPercent}%`,
                                    }}
                                />
                                <div
                                    className="absolute bg-slate-950/55 pointer-events-none"
                                    style={{
                                        top: `${margins.topPercent}%`,
                                        bottom: `${margins.bottomPercent}%`,
                                        right: 0,
                                        width: `${margins.rightPercent}%`,
                                    }}
                                />

                                {/* Interactive Draggable & Resizable Crop Frame */}
                                <div
                                    onPointerDown={startDrag('move')}
                                    className="absolute border-2 border-sky-500 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] cursor-move"
                                    style={{
                                        top: `${margins.topPercent}%`,
                                        bottom: `${margins.bottomPercent}%`,
                                        left: `${margins.leftPercent}%`,
                                        right: `${margins.rightPercent}%`,
                                    }}
                                >
                                    {/* Subtle rule-of-thirds alignment grid */}
                                    <div className="absolute inset-0 pointer-events-none">
                                        <div className="absolute top-1/3 left-0 right-0 h-px bg-white/50" />
                                        <div className="absolute top-2/3 left-0 right-0 h-px bg-white/50" />
                                        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/50" />
                                        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/50" />
                                    </div>

                                    {/* Live dimensions badge */}
                                    {outWmm !== null && outHmm !== null && (
                                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-slate-900/90 text-white text-[11px] font-bold tabular-nums shadow-sm pointer-events-none">
                                            {outWmm} × {outHmm} mm
                                        </div>
                                    )}

                                    {/* 4 Corner Handles */}
                                    <div
                                        onPointerDown={startDrag('nw')}
                                        title="Ajustar esquina superior izquierda"
                                        className="absolute -top-2 -left-2 w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-md cursor-nwse-resize hover:scale-125 transition-transform"
                                    />
                                    <div
                                        onPointerDown={startDrag('ne')}
                                        title="Ajustar esquina superior derecha"
                                        className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-md cursor-nesw-resize hover:scale-125 transition-transform"
                                    />
                                    <div
                                        onPointerDown={startDrag('sw')}
                                        title="Ajustar esquina inferior izquierda"
                                        className="absolute -bottom-2 -left-2 w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-md cursor-nesw-resize hover:scale-125 transition-transform"
                                    />
                                    <div
                                        onPointerDown={startDrag('se')}
                                        title="Ajustar esquina inferior derecha"
                                        className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-md cursor-nwse-resize hover:scale-125 transition-transform"
                                    />

                                    {/* 4 Edge Handles */}
                                    <div
                                        onPointerDown={startDrag('n')}
                                        title="Ajustar borde superior"
                                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-sky-500 border-2 border-white shadow-sm cursor-ns-resize hover:scale-110 transition-transform"
                                    />
                                    <div
                                        onPointerDown={startDrag('s')}
                                        title="Ajustar borde inferior"
                                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-sky-500 border-2 border-white shadow-sm cursor-ns-resize hover:scale-110 transition-transform"
                                    />
                                    <div
                                        onPointerDown={startDrag('w')}
                                        title="Ajustar borde izquierdo"
                                        className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-8 rounded-full bg-sky-500 border-2 border-white shadow-sm cursor-ew-resize hover:scale-110 transition-transform"
                                    />
                                    <div
                                        onPointerDown={startDrag('e')}
                                        title="Ajustar borde derecho"
                                        className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-8 rounded-full bg-sky-500 border-2 border-white shadow-sm cursor-ew-resize hover:scale-110 transition-transform"
                                    />
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </Workspace>
    );
}
