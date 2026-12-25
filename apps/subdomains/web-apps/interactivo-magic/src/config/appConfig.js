// Production Domain Configuration
export const PRODUCTION_DOMAIN = 'https://magic.atpdev.dev';
export const SHORTENER_API = 'https://magic.atpdev.dev'; // Self-hosted SQLite shortener (/api/v1/shorten & /api/v1/get/:id)
export const SHORTENER_TYPE = 'custom'; // Uses self-hosted shortener so links are always short (?v=<code>) even with 16+ HD photos
export const CUSTOM_SHORTENER_API_KEY = '';
export const LOCAL_DEV_IP = '192.168.1.13';

// Get the appropriate base URL based on environment
export const getBaseUrl = () => {
    if (typeof window !== 'undefined') {
        const isLocalhost = window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1' ||
            window.location.hostname.includes('capacitor');

        if (isLocalhost) {
            return PRODUCTION_DOMAIN;
        }

        return window.location.origin;
    }

    return PRODUCTION_DOMAIN;
};
