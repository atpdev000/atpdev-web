import { PDFDocument, degrees } from 'pdf-lib';

export interface CropMargins {
    topPercent: number;    // 0 to 95 (visual top edge)
    bottomPercent: number; // 0 to 95 (visual bottom edge)
    leftPercent: number;   // 0 to 95 (visual left edge)
    rightPercent: number;  // 0 to 95 (visual right edge)
}

export type CropOutputMode = 'exact' | 'fit-a4';

export interface CropOptions {
    pageIndices?: number[]; // if omitted, applies to all pages
    outputMode?: CropOutputMode;
}

const PT_TO_MM = 25.4 / 72;

export function pointsToMm(pt: number): number {
    return Math.round(pt * PT_TO_MM * 10) / 10;
}

/**
 * Converts visual normalized crop bounds (origin top-left, after page rotation)
 * into unrotated PDF user-space box (origin bottom-left).
 */
function computeUnrotatedCropRect(
    base: { x: number; y: number; width: number; height: number },
    rotationDeg: number,
    margins: CropMargins
) {
    const rot = ((Math.round(rotationDeg / 90) * 90) % 360 + 360) % 360;

    const left = Math.max(0, Math.min(0.95, margins.leftPercent / 100));
    const right = Math.max(left + 0.03, Math.min(1, 1 - margins.rightPercent / 100));
    const top = Math.max(0, Math.min(0.95, margins.topPercent / 100));
    const bottom = Math.max(top + 0.03, Math.min(1, 1 - margins.bottomPercent / 100));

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

    const newX = base.x + uMin * base.width;
    const newY = base.y + vMin * base.height;
    const newWidth = Math.max(12, (uMax - uMin) * base.width);
    const newHeight = Math.max(12, (vMax - vMin) * base.height);

    return { x: newX, y: newY, width: newWidth, height: newHeight, rotation: rot };
}

/**
 * Crops a PDF document accurately respecting existing CropBox and page rotation (0/90/180/270).
 * - outputMode 'exact': changes MediaBox/CropBox/TrimBox/BleedBox so output PDF has exact cropped dimensions.
 * - outputMode 'fit-a4': embeds cropped area centered & scaled onto an A4 sheet (auto portrait/landscape).
 */
export async function cropPdfMargins(
    pdfBytes: ArrayBuffer,
    margins: CropMargins,
    pageIndicesOrOptions?: number[] | CropOptions
): Promise<Uint8Array> {
    const options: CropOptions = Array.isArray(pageIndicesOrOptions)
        ? { pageIndices: pageIndicesOrOptions, outputMode: 'exact' }
        : (pageIndicesOrOptions ?? { outputMode: 'exact' });

    const outputMode: CropOutputMode = options.outputMode ?? 'exact';
    const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const srcPages = srcDoc.getPages();
    const targets = new Set(options.pageIndices ?? srcPages.map((_, i) => i));

    if (outputMode === 'exact') {
        for (let i = 0; i < srcPages.length; i++) {
            if (!targets.has(i)) continue;
            const page = srcPages[i];
            const media = page.getMediaBox();
            const crop = page.getCropBox();
            const base =
                crop && crop.width > 0 && crop.height > 0
                    ? crop
                    : media;
            const rotAngle = page.getRotation().angle || 0;
            const rect = computeUnrotatedCropRect(base, rotAngle, margins);

            page.setCropBox(rect.x, rect.y, rect.width, rect.height);
            page.setMediaBox(rect.x, rect.y, rect.width, rect.height);
            page.setTrimBox(rect.x, rect.y, rect.width, rect.height);
            page.setBleedBox(rect.x, rect.y, rect.width, rect.height);
        }
        return await srcDoc.save();
    }

    // outputMode === 'fit-a4': embed each page onto a fresh document, fitting cropped targets centered on A4
    const outDoc = await PDFDocument.create();
    const A4_SHORT = 595.28;
    const A4_LONG = 841.89;
    const PAGE_MARGIN = 28; // ~10 mm margin

    for (let i = 0; i < srcPages.length; i++) {
        if (!targets.has(i)) {
            const [copied] = await outDoc.copyPages(srcDoc, [i]);
            outDoc.addPage(copied);
            continue;
        }

        const page = srcPages[i];
        const media = page.getMediaBox();
        const crop = page.getCropBox();
        const base =
            crop && crop.width > 0 && crop.height > 0
                ? crop
                : media;
        const rotAngle = page.getRotation().angle || 0;
        const rect = computeUnrotatedCropRect(base, rotAngle, margins);

        const embedded = await outDoc.embedPage(page, {
            left: rect.x,
            bottom: rect.y,
            right: rect.x + rect.width,
            top: rect.y + rect.height,
        });

        const isQuarterTurn = rect.rotation === 90 || rect.rotation === 270;
        const visualW = isQuarterTurn ? rect.height : rect.width;
        const visualH = isQuarterTurn ? rect.width : rect.height;

        const isLandscape = visualW > visualH;
        const outW = isLandscape ? A4_LONG : A4_SHORT;
        const outH = isLandscape ? A4_SHORT : A4_LONG;

        const availW = outW - PAGE_MARGIN * 2;
        const availH = outH - PAGE_MARGIN * 2;
        const scale = Math.min(availW / visualW, availH / visualH);

        const drawnW = rect.width * scale;
        const drawnH = rect.height * scale;
        const visDrawnW = visualW * scale;
        const visDrawnH = visualH * scale;

        const offsetX = (outW - visDrawnW) / 2;
        const offsetY = (outH - visDrawnH) / 2;

        const outPage = outDoc.addPage([outW, outH]);

        // pdf-lib rotates CCW when given positive degrees(), while PDF page /Rotate is CW.
        let drawX = offsetX;
        let drawY = offsetY;
        let drawRotate = 0;

        if (rect.rotation === 90) {
            drawRotate = -90;
            drawX = offsetX;
            drawY = offsetY + visDrawnH;
        } else if (rect.rotation === 180) {
            drawRotate = 180;
            drawX = offsetX + visDrawnW;
            drawY = offsetY + visDrawnH;
        } else if (rect.rotation === 270) {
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

    return await outDoc.save();
}

/**
 * Scans a rendered PDF page canvas to auto-detect non-white content bounds
 * (ignoring isolated scanner dust speckles via a small row/col density threshold).
 */
export function detectContentBoundsFromCanvas(
    canvas: HTMLCanvasElement,
    paddingPercent = 2.5
): CropMargins | null {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 10 || h < 10) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const img = ctx.getImageData(0, 0, w, h).data;
    const step = Math.max(1, Math.floor(Math.min(w, h) / 400));

    // Count dark/colored pixels per sampled row & column to ignore scanner dust specks
    const rowCounts = new Uint32Array(h);
    const colCounts = new Uint32Array(w);

    for (let y = 0; y < h; y += step) {
        const rowOffset = y * w * 4;
        for (let x = 0; x < w; x += step) {
            const idx = rowOffset + x * 4;
            const r = img[idx];
            const g = img[idx + 1];
            const b = img[idx + 2];
            // Non-white pixel check (handles light gray scanner noise up to 240)
            if (r < 235 || g < 235 || b < 235) {
                rowCounts[y]++;
                colCounts[x]++;
            }
        }
    }

    const minRowHits = Math.max(2, Math.floor((w / step) * 0.015));
    const minColHits = Math.max(2, Math.floor((h / step) * 0.015));

    let minY = 0;
    while (minY < h && rowCounts[minY] < minRowHits) minY += step;
    let maxY = h - 1;
    while (maxY > minY && rowCounts[maxY] < minRowHits) maxY -= step;

    let minX = 0;
    while (minX < w && colCounts[minX] < minColHits) minX += step;
    let maxX = w - 1;
    while (maxX > minX && colCounts[maxX] < minColHits) maxX -= step;

    if (maxX <= minX || maxY <= minY) return null;

    const pad = Math.max(0, paddingPercent);
    const topPercent = Math.max(0, Math.min(90, Math.round(((minY / h) * 100 - pad) * 10) / 10));
    const bottomPercent = Math.max(0, Math.min(90, Math.round((((h - 1 - maxY) / h) * 100 - pad) * 10) / 10));
    const leftPercent = Math.max(0, Math.min(90, Math.round(((minX / w) * 100 - pad) * 10) / 10));
    const rightPercent = Math.max(0, Math.min(90, Math.round((((w - 1 - maxX) / w) * 100 - pad) * 10) / 10));

    if (leftPercent + rightPercent >= 94 || topPercent + bottomPercent >= 94) {
        return null;
    }

    return { topPercent, bottomPercent, leftPercent, rightPercent };
}
