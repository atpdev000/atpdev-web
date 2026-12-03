import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_PDF_PAGES = 10; // Las primeras 10 páginas contienen toda la Hoja de Vida / Ficha Resumen
const MAX_TEXT_CHARS = 15000;
const PDF_PARSE_BUDGET_MS = 8500;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No se envió ningún archivo para extraer.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      return NextResponse.json(
        {
          success: false,
          error: `El archivo pesa ${sizeMb} MB y supera el límite de 10 MB. Sube solo tu CV resumen (1 a 8 páginas) sin certificados escaneados, o pega tu texto directamente.`,
        },
        { status: 413 }
      );
    }

    const fileName = file.name.toLowerCase();
    let extractedText = '';
    let totalPages = 1;
    let pagesScanned = 1;
    let truncated = false;

    if (fileName.endsWith('.txt')) {
      extractedText = (await file.text()).slice(0, MAX_TEXT_CHARS);
    } else if (fileName.endsWith('.docx')) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      extractedText = (result.value || '').slice(0, MAX_TEXT_CHARS);
    } else if (fileName.endsWith('.pdf')) {
      const startedAt = Date.now();
      const arrayBuffer = await file.arrayBuffer();
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      // @ts-expect-error pdf.worker.mjs lacks type declarations in pdfjs-dist
      await import('pdfjs-dist/legacy/build/pdf.worker.mjs');

      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(arrayBuffer),
        useSystemFonts: true,
        disableFontFace: true,
        verbosity: 0,
      });

      const doc = await loadingTask.promise;
      totalPages = doc.numPages;
      const pagesToRead = Math.min(doc.numPages, MAX_PDF_PAGES);
      const pagesText: string[] = [];
      let accumulatedChars = 0;
      pagesScanned = 0;

      try {
        for (let i = 1; i <= pagesToRead; i++) {
          if (Date.now() - startedAt > PDF_PARSE_BUDGET_MS && pagesScanned >= 1) {
            truncated = true;
            break;
          }
          const page = await doc.getPage(i);
          const textContent = await page.getTextContent();
          const pageStr = textContent.items
            .map((item: unknown) =>
              item && typeof item === 'object' && 'str' in item && typeof item.str === 'string'
                ? item.str
                : ''
            )
            .join(' ')
            .trim();

          pagesScanned = i;
          if (pageStr) {
            pagesText.push(pageStr);
            accumulatedChars += pageStr.length;
          }

          try {
            page.cleanup();
          } catch {
            // ignore cleanup errors
          }

          if (accumulatedChars >= MAX_TEXT_CHARS) {
            truncated = i < doc.numPages;
            break;
          }
        }
        if (doc.numPages > pagesToRead) {
          truncated = true;
        }
      } finally {
        try {
          await doc.destroy();
        } catch {
          // ignore destroy errors
        }
      }

      extractedText = pagesText.join('\n\n').slice(0, MAX_TEXT_CHARS);
    } else if (fileName.endsWith('.doc')) {
      return NextResponse.json(
        {
          success: false,
          error: 'El formato .doc es antiguo. Guárdalo como .docx o .pdf (máx. 10 MB), o pega el texto directamente.',
        },
        { status: 400 }
      );
    } else {
      return NextResponse.json(
        {
          success: false,
          error: `Formato no soportado (${file.name}). Sube un archivo PDF, Word (.docx) o Texto (.txt) de hasta 10 MB.`,
        },
        { status: 400 }
      );
    }

    const cleaned = extractedText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!cleaned || cleaned.length < 5) {
      return NextResponse.json(
        {
          success: false,
          error:
            'No encontramos texto seleccionable en las primeras páginas del PDF (posiblemente está escaneado como imagen). Copia y pega un resumen de tu perfil abajo para evaluarlo al instante.',
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      fileName: file.name,
      text: cleaned,
      charCount: cleaned.length,
      totalPages,
      pagesScanned,
      truncated,
    });
  } catch (err: unknown) {
    console.error('Error al extraer texto del CV:', err);
    const message =
      err instanceof Error ? err.message : 'Error interno al procesar el archivo.';
    return NextResponse.json(
      {
        success: false,
        error: `No se pudo leer el archivo (${message}). Prueba subiendo solo tu CV resumen (máx. 10 MB) o pega el texto directamente.`,
      },
      { status: 500 }
    );
  }
}
