import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export type PosterPaperSize = 'a4' | 'letter' | 'legal';
export type PosterOrientation = 'auto' | 'portrait' | 'landscape';

export interface PosterOptions {
    cols: number;                  // 1 to 5
    rows: number;                  // 1 to 5
    paperSize?: PosterPaperSize;   // default 'a4'
    orientation?: PosterOrientation; // default 'auto'
    marginMm?: number;             // printer safe margin in mm (default 8)
    overlapMm?: number;            // glue overlap between adjacent tiles in mm (default 5)
    showCutMarks?: boolean;        // draw subtle dashed border + tile label (default true)
    pageIndices?: number[];        // if omitted, applies to all pages
}

const MM_TO_PT = 72 / 25.4;

export const PAPER_MM: Record<PosterPaperSize, { short: number; long: number; label: string }> = {
    a4: { short: 210, long: 297, label: 'A4 (210 × 297 mm)' },
    letter: { short: 215.9, long: 279.4, label: 'Carta (216 × 279 mm)' },
    legal: { short: 215.9, long: 355.6, label: 'Oficio (216 × 356 mm)' },
};

export function resolveSheetMm(
    paperSize: PosterPaperSize,
    orientation: PosterOrientation,
    srcVisualWidth: number,
    srcVisualHeight: number,
    cols: number,
    rows: number
): { widthMm: number; heightMm: number; isLandscape: boolean } {
    const dim = PAPER_MM[paperSize];
    if (orientation === 'portrait') {
        return { widthMm: dim.short, heightMm: dim.long, isLandscape: false };
    }
    if (orientation === 'landscape') {
        return { widthMm: dim.long, heightMm: dim.short, isLandscape: true };
    }

    // Auto: pick portrait or landscape sheet orientation that maximizes scale of source doc
    const pScale = Math.min((cols * dim.short) / srcVisualWidth, (rows * dim.long) / srcVisualHeight);
    const lScale = Math.min((cols * dim.long) / srcVisualWidth, (rows * dim.short) / srcVisualHeight);
    if (lScale > pScale * 1.02) {
        return { widthMm: dim.long, heightMm: dim.short, isLandscape: true };
    }
    return { widthMm: dim.short, heightMm: dim.long, isLandscape: false };
}

function visualNormToUnrotatedBox(
    base: { x: number; y: number; width: number; height: number },
    rot: number,
    left: number,
    top: number,
    right: number,
    bottom: number
) {
    let uMin = left;
    let uMax = right;
    let vMin = 1 - bottom;
    let vMax = 1 - top;

    if (rot === 90) {
        uMin = top;
        uMax = bottom;
        vMin = left;
        vMax = right;
    } else if (rot === 180) {
        uMin = 1 - right;
        uMax = 1 - left;
        vMin = top;
        vMax = bottom;
    } else if (rot === 270) {
        uMin = 1 - bottom;
        uMax = 1 - top;
        vMin = 1 - right;
        vMax = 1 - left;
    }

    const x = base.x + uMin * base.width;
    const y = base.y + vMin * base.height;
    const width = Math.max(1, (uMax - uMin) * base.width);
    const height = Math.max(1, (vMax - vMin) * base.height);
    return { x, y, width, height };
}

/**
 * Splits/enlarges each selected PDF page into a cols × rows multi-page poster PDF
 * using pure vector clipping (embedPage), preserving infinite text sharpness.
 */
export async function createPosterPdf(
    pdfBytes: ArrayBuffer,
    options: PosterOptions
): Promise<Uint8Array> {
    const cols = Math.max(1, Math.min(5, Math.round(options.cols)));
    const rows = Math.max(1, Math.min(5, Math.round(options.rows)));
    const paperSize: PosterPaperSize = options.paperSize ?? 'a4';
    const orientation: PosterOrientation = options.orientation ?? 'auto';
    const marginMm = Math.max(0, Math.min(25, options.marginMm ?? 8));
    const overlapMm = Math.max(0, Math.min(25, options.overlapMm ?? 5));
    const showCutMarks = options.showCutMarks ?? true;

    const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const srcPages = srcDoc.getPages();
    const targets = options.pageIndices && options.pageIndices.length > 0
        ? options.pageIndices.filter((i) => i >= 0 && i < srcPages.length)
        : srcPages.map((_, i) => i);

    const outDoc = await PDFDocument.create();
    const labelFont = showCutMarks ? await outDoc.embedFont(StandardFonts.Helvetica) : null;

    const marginPt = marginMm * MM_TO_PT;
    const overlapPt = overlapMm * MM_TO_PT;

    for (const pageIdx of targets) {
        const srcPage = srcPages[pageIdx];
        const media = srcPage.getMediaBox();
        const crop = srcPage.getCropBox();
        const base = crop && crop.width > 0 && crop.height > 0 ? crop : media;
        const rot = ((Math.round((srcPage.getRotation().angle || 0) / 90) * 90) % 360 + 360) % 360;
        const isQuarterTurn = rot === 90 || rot === 270;

        const visSrcW = isQuarterTurn ? base.height : base.width;
        const visSrcH = isQuarterTurn ? base.width : base.height;

        const sheetMm = resolveSheetMm(paperSize, orientation, visSrcW, visSrcH, cols, rows);
        const sheetW = sheetMm.widthMm * MM_TO_PT;
        const sheetH = sheetMm.heightMm * MM_TO_PT;

        const printW = Math.max(40, sheetW - marginPt * 2);
        const printH = Math.max(40, sheetH - marginPt * 2);
        const safeOverlapX = cols > 1 ? Math.min(overlapPt, printW * 0.25) : 0;
        const safeOverlapY = rows > 1 ? Math.min(overlapPt, printH * 0.25) : 0;

        const stepX = printW - safeOverlapX;
        const stepY = printH - safeOverlapY;

        const totalPosterW = cols * printW - (cols - 1) * safeOverlapX;
        const totalPosterH = rows * printH - (rows - 1) * safeOverlapY;

        const scale = Math.min(totalPosterW / visSrcW, totalPosterH / visSrcH);
        const scaledW = visSrcW * scale;
        const scaledH = visSrcH * scale;
        const padX = (totalPosterW - scaledW) / 2;
        const padY = (totalPosterH - scaledH) / 2;

        const totalTiles = cols * rows;
        let tileNumber = 0;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                tileNumber++;
                const outPage = outDoc.addPage([sheetW, sheetH]);

                const tileLeft = c * stepX;
                const tileRight = tileLeft + printW;
                const tileTop = r * stepY;
                const tileBottom = tileTop + printH;

                const ix1 = Math.max(tileLeft, padX);
                const ix2 = Math.min(tileRight, padX + scaledW);
                const iy1 = Math.max(tileTop, padY);
                const iy2 = Math.min(tileBottom, padY + scaledH);

                if (ix2 > ix1 + 0.5 && iy2 > iy1 + 0.5) {
                    const srcLeft = Math.max(0, Math.min(1, (ix1 - padX) / scaledW));
                    const srcRight = Math.max(0, Math.min(1, (ix2 - padX) / scaledW));
                    const srcTop = Math.max(0, Math.min(1, (iy1 - padY) / scaledH));
                    const srcBottom = Math.max(0, Math.min(1, (iy2 - padY) / scaledH));

                    const clipBox = visualNormToUnrotatedBox(base, rot, srcLeft, srcTop, srcRight, srcBottom);
                    const embedded = await outDoc.embedPage(srcPage, {
                        left: clipBox.x,
                        bottom: clipBox.y,
                        right: clipBox.x + clipBox.width,
                        top: clipBox.y + clipBox.height,
                    });

                    const visDrawnW = ix2 - ix1;
                    const visDrawnH = iy2 - iy1;
                    const drawnW = isQuarterTurn ? visDrawnH : visDrawnW;
                    const drawnH = isQuarterTurn ? visDrawnW : visDrawnH;

                    // Convert visual top-left offset inside printable area to PDF bottom-left coordinates
                    const offsetX = marginPt + (ix1 - tileLeft);
                    const offsetY = sheetH - marginPt - (iy2 - tileTop);

                    let drawX = offsetX;
                    let drawY = offsetY;
                    let drawRotate = 0;

                    if (rot === 90) {
                        drawRotate = -90;
                        drawX = offsetX;
                        drawY = offsetY + visDrawnH;
                    } else if (rot === 180) {
                        drawRotate = 180;
                        drawX = offsetX + visDrawnW;
                        drawY = offsetY + visDrawnH;
                    } else if (rot === 270) {
                        drawRotate = 90;
                        drawX = offsetX + visDrawnW;
                        drawY = offsetY;
                    }

                    outPage.drawPage(embedded, {
                        x: drawX,
                        y: drawY,
                        width: drawnW,
                        height: drawnH,
                        rotate: degrees(drawRotate),
                    });
                }

                if (showCutMarks) {
                    // Subtle dashed border around printable tile area for clean cutting/pasting
                    outPage.drawRectangle({
                        x: marginPt,
                        y: marginPt,
                        width: printW,
                        height: printH,
                        borderColor: rgb(0.68, 0.72, 0.78),
                        borderWidth: 0.6,
                        borderDashArray: [4, 4],
                    });

                    // Corner crosshairs
                    const markLen = Math.min(10, Math.max(4, marginPt * 0.7));
                    const corners = [
                        { x: marginPt, y: marginPt, dx: -1, dy: -1 },
                        { x: marginPt + printW, y: marginPt, dx: 1, dy: -1 },
                        { x: marginPt, y: marginPt + printH, dx: -1, dy: 1 },
                        { x: marginPt + printW, y: marginPt + printH, dx: 1, dy: 1 },
                    ];
                    for (const k of corners) {
                        outPage.drawLine({
                            start: { x: k.x, y: k.y },
                            end: { x: k.x + k.dx * markLen, y: k.y },
                            thickness: 0.5,
                            color: rgb(0.45, 0.5, 0.58),
                        });
                        outPage.drawLine({
                            start: { x: k.x, y: k.y },
                            end: { x: k.x, y: k.y + k.dy * markLen },
                            thickness: 0.5,
                            color: rgb(0.45, 0.5, 0.58),
                        });
                    }

                    // Discrete assembly label in top margin
                    if (labelFont && marginPt >= 10) {
                        const pagePrefix = targets.length > 1 ? `Pág. ${pageIdx + 1} · ` : '';
                        const label = `${pagePrefix}Fila ${r + 1}, Col ${c + 1}  (Hoja ${tileNumber} de ${totalTiles})`;
                        outPage.drawText(label, {
                            x: marginPt + 2,
                            y: sheetH - marginPt + Math.min(6, (marginPt - 7) / 2),
                            size: 7.5,
                            font: labelFont,
                            color: rgb(0.42, 0.46, 0.54),
                        });
                    }
                }
            }
        }
    }

    return await outDoc.save();
}
