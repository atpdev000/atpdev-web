'use client';

export function getBackendUrl(): string {
    const configured = (
        process.env.NEXT_PUBLIC_PDF_BACKEND_URL ||
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        ''
    ).trim();
    if (configured) {
        return configured.replace(/\/$/, '');
    }
    if (typeof window !== 'undefined') {
        const host = window.location.hostname;
        if (host !== 'localhost' && host !== '127.0.0.1') {
            return '';
        }
    }
    return 'http://localhost:8000';
}

export interface BackendProgressEvent {
    phase: 'upload' | 'processing' | 'download';
    /** 0..100 within the current phase */
    percent: number;
    loaded?: number;
    total?: number;
}

function parseRawHeaders(raw: string): Headers {
    const headers = new Headers();
    for (const line of raw.trim().split(/[\r\n]+/)) {
        const idx = line.indexOf(':');
        if (idx > 0) {
            headers.append(line.slice(0, idx).trim(), line.slice(idx + 1).trim());
        }
    }
    return headers;
}

export async function postToBackend(
    path: string,
    formData: FormData,
    timeoutMs: number = 120000,
    onProgress?: (event: BackendProgressEvent) => void
): Promise<Response> {
    // Use XHR when progress callback is requested to get real byte-level upload & download progress
    if (onProgress && typeof XMLHttpRequest !== 'undefined') {
        return await new Promise<Response>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `${getBackendUrl()}${path}`, true);
            xhr.responseType = 'blob';
            xhr.timeout = timeoutMs;

            xhr.upload.onprogress = (ev) => {
                if (ev.lengthComputable && ev.total > 0) {
                    const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
                    onProgress({ phase: 'upload', percent: pct, loaded: ev.loaded, total: ev.total });
                }
            };

            xhr.upload.onload = () => {
                onProgress({ phase: 'processing', percent: 0 });
            };

            xhr.onprogress = (ev) => {
                if (ev.lengthComputable && ev.total > 0) {
                    const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
                    onProgress({ phase: 'download', percent: pct, loaded: ev.loaded, total: ev.total });
                }
            };

            xhr.onerror = () => {
                reject(new Error('Failed to fetch'));
            };

            xhr.ontimeout = () => {
                reject(new Error('La operación superó el tiempo máximo de espera del servidor.'));
            };

            xhr.onload = async () => {
                const headers = parseRawHeaders(xhr.getAllResponseHeaders());
                const blob: Blob = xhr.response instanceof Blob ? xhr.response : new Blob();

                if (xhr.status < 200 || xhr.status >= 300) {
                    let detail = `Error del servidor (${xhr.status})`;
                    try {
                        const text = await blob.text();
                        const json = JSON.parse(text);
                        if (json?.detail) detail = String(json.detail);
                    } catch {
                        // ignore json parse failure
                    }
                    const err = new Error(detail) as Error & { status?: number };
                    err.status = xhr.status;
                    reject(err);
                    return;
                }

                onProgress({ phase: 'download', percent: 100 });
                resolve(new Response(blob, { status: xhr.status, statusText: xhr.statusText, headers }));
            };

            xhr.send(formData);
        });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const res = await fetch(`${getBackendUrl()}${path}`, {
            method: 'POST',
            body: formData,
            signal: controller.signal,
        });

        if (!res.ok) {
            let detail = `Error del servidor (${res.status})`;
            try {
                const json = await res.json();
                if (json?.detail) detail = String(json.detail);
            } catch {
                // ignore json parse failure
            }
            const err = new Error(detail) as Error & { status?: number };
            err.status = res.status;
            throw err;
        }

        return res;
    } finally {
        clearTimeout(timer);
    }
}

export function isHttpClientError(err: unknown): err is Error & { status: number } {
    if (typeof err !== 'object' || err === null || !('status' in err)) return false;
    const status = (err as { status?: unknown }).status;
    return typeof status === 'number' && status >= 400 && status < 500;
}
