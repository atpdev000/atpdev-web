import { SITE_URL } from './siteConfig';

export const INDEXNOW_KEY =
  process.env.INDEXNOW_KEY?.trim() || '7f3c9a1e4b8d2056c9a4e1f7b3d82064';

export interface IndexNowResult {
  ok: boolean;
  status: number;
  submitted: number;
  error?: string;
}

/**
 * Envía un lote de URLs actualizadas al protocolo IndexNow (Bing, Edge, Yandex, Seznam)
 * para indexación en minutos en lugar de esperar días al rastreo orgánico.
 */
export async function submitUrlsToIndexNow(rawUrls: string[]): Promise<IndexNowResult> {
  const host = new URL(SITE_URL).hostname;
  const cleanOrigin = SITE_URL.replace(/\/$/, '');
  const uniqueUrls = Array.from(
    new Set(
      rawUrls
        .map((u) => (u.startsWith('http') ? u : `${cleanOrigin}${u.startsWith('/') ? u : `/${u}`}`))
        .filter((u) => u.startsWith(cleanOrigin))
    )
  ).slice(0, 500);

  if (uniqueUrls.length === 0) {
    return { ok: true, status: 204, submitted: 0 };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${cleanOrigin}/${INDEXNOW_KEY}.txt`,
        urlList: uniqueUrls,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      submitted: uniqueUrls.length,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      submitted: 0,
      error: err instanceof Error ? err.message : 'IndexNow request failed',
    };
  }
}

