import { SHORTENER_API, SHORTENER_TYPE, CUSTOM_SHORTENER_API_KEY } from '../config/appConfig';

/**
 * URL Shortener Utility supporting Custom Redis API or direct compressed URLs.
 * Skips third-party CORS-blocked public shorteners when SHORTENER_TYPE is 'direct'.
 * @param {string} longUrl - The original long URL to shorten
 * @returns {Promise<string>} - The shortened URL or original if direct/unavailable
 */
export const shortenUrl = async (longUrl) => {
    if (!longUrl) return '';

    if (SHORTENER_TYPE === 'custom' && SHORTENER_API) {
        const endpoints = ['/api/v1/shorten', '/api/shorten', '/shorten'];

        for (const path of endpoints) {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);
            try {
                const response = await fetch(`${SHORTENER_API}${path}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: longUrl, key: CUSTOM_SHORTENER_API_KEY }),
                    signal: controller.signal,
                });

                if (response.ok) {
                    const data = await response.json();
                    const resolved = data.short_url || data.result_url || data.shortUrl;
                    if (resolved) return resolved;
                }
            } catch {
                // Fall through to next endpoint or direct URL
            } finally {
                clearTimeout(timeout);
            }
        }
    }

    return longUrl;
};
