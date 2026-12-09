/**
 * Configuración central de dominio y URLs para Convocatorias Perú (convocatoriaspe.com)
 */

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://convocatoriaspe.com')
).replace(/\/$/, '');

export function getPeruYear(): number {
  try {
    return Number(
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', year: 'numeric' }).format(new Date())
    );
  } catch {
    return new Date().getFullYear();
  }
}

export const SITE_NAME = 'ConvocatoriasPE';
export const SITE_SHORT_NAME = 'ConvocatoriasPE';
export const SITE_TAGLINE = `Convocatorias Perú CAS ${getPeruYear()}, Empleos del Estado y Trabajo Remoto`;
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'contacto@atpdev.dev';
export const ADSENSE_CLIENT_ID = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || 'ca-pub-5414009811868137';
export const ADSENSE_PUB_ID = process.env.ADSENSE_PUB_ID || 'pub-5414009811868137';
