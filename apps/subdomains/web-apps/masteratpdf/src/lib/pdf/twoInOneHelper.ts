import type { PDFDocument } from 'pdf-lib';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 24;
const MARGIN_Y = 24;
const CENTER_GAP = 16;

/**
 * Dibuja 1 o 2 páginas fuente de forma 100 % vectorial (sin pixelar firmas ni texto)
 * sobre una sola hoja A4 vertical: mitad superior (anverso) + mitad inferior (reverso).
 */
export async function drawTwoPagesOnA4(
    targetDoc: PDFDocument,
    topDoc: PDFDocument,
    topPageIndex: number,
    bottomDoc?: PDFDocument | null,
    bottomPageIndex?: number | null
): Promise<void> {
    const outPage = targetDoc.addPage([A4_WIDTH, A4_HEIGHT]);

    const slotWidth = A4_WIDTH - MARGIN_X * 2;
    const slotHeight = (A4_HEIGHT - MARGIN_Y * 2 - CENTER_GAP) / 2;

    const topSourcePage = topDoc.getPage(topPageIndex);
    const embeddedTop = await targetDoc.embedPage(topSourcePage);
    const topDims = embeddedTop.size();
    const topScale = Math.min(slotWidth / topDims.width, slotHeight / topDims.height);
    const topDrawW = topDims.width * topScale;
    const topDrawH = topDims.height * topScale;
    const topX = (A4_WIDTH - topDrawW) / 2;
    const topSlotBottomY = MARGIN_Y + slotHeight + CENTER_GAP;
    const topY = topSlotBottomY + (slotHeight - topDrawH) / 2;

    outPage.drawPage(embeddedTop, {
        x: topX,
        y: topY,
        width: topDrawW,
        height: topDrawH,
    });

    if (bottomDoc && typeof bottomPageIndex === 'number' && bottomPageIndex >= 0) {
        const bottomSourcePage = bottomDoc.getPage(bottomPageIndex);
        const embeddedBottom = await targetDoc.embedPage(bottomSourcePage);
        const botDims = embeddedBottom.size();
        const botScale = Math.min(slotWidth / botDims.width, slotHeight / botDims.height);
        const botDrawW = botDims.width * botScale;
        const botDrawH = botDims.height * botScale;
        const botX = (A4_WIDTH - botDrawW) / 2;
        const botY = MARGIN_Y + (slotHeight - botDrawH) / 2;

        outPage.drawPage(embeddedBottom, {
            x: botX,
            y: botY,
            width: botDrawW,
            height: botDrawH,
        });
    }
}

/**
 * Combina dos miniaturas (data URLs) en una vista previa vertical proporción A4
 * para que el usuario vea en vivo cómo queda su certificado 2 en 1.
 */
export async function combineThumbnailsVertical(
    topThumb: string,
    bottomThumb: string
): Promise<string> {
    const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });

    try {
        const [imgTop, imgBottom] = await Promise.all([loadImg(topThumb), loadImg(bottomThumb)]);
        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 510;
        const ctx = canvas.getContext('2d');
        if (!ctx) return topThumb;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const padX = 16;
        const padY = 16;
        const gap = 12;
        const slotW = canvas.width - padX * 2;
        const slotH = (canvas.height - padY * 2 - gap) / 2;

        const drawFit = (img: HTMLImageElement, topOffset: number) => {
            const scale = Math.min(slotW / img.width, slotH / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            const x = (canvas.width - w) / 2;
            const y = topOffset + (slotH - h) / 2;
            ctx.drawImage(img, x, y, w, h);
        };

        drawFit(imgTop, padY);
        drawFit(imgBottom, padY + slotH + gap);

        // Línea divisoria sutil de referencia visual (no se imprime en el PDF final)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padX, padY + slotH + gap / 2);
        ctx.lineTo(canvas.width - padX, padY + slotH + gap / 2);
        ctx.stroke();

        return canvas.toDataURL('image/jpeg', 0.85);
    } catch {
        return topThumb;
    }
}
