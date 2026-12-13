import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Limita el búfer ISR en RAM a 16 MB (el caché en disco .next/cache sigue sirviendo en <5ms)
  cacheMaxMemorySize: 16 * 1024 * 1024,
  experimental: {
    cpus: 4,
    inlineCss: true,
  },
  turbopack: {
    root: path.resolve(__dirname, '../../../..'),
    resolveAlias: {
      '@atpdev/database': './packages/database/src/index.ts',
    },
  },
  webpack: (config) => {
    config.resolve.alias = config.resolve.alias || {};
    config.resolve.alias['@atpdev/database'] = path.resolve(__dirname, '../../../../packages/database/src/index.ts');
    return config;
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'raw.githubusercontent.com' },
      { protocol: 'https', hostname: 'yeeupdgjfrkkaurytyrs.supabase.co' }
    ],
  },
  transpilePackages: ['@atpdev/database'],
  async headers() {
    return [
      {
        source: '/logos/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/(favicon-48\\.png|icon-192\\.png|icon\\.svg)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' http://localhost:3001 https://admin.atpdev.dev https://admin.atpdev.pe http://localhost:3003;",
          },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // microphone=(self) habilita el dictado por voz nativo en /crear-cv-cas
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/privacy', destination: '/politica-de-privacidad', permanent: true },
      { source: '/privacidad', destination: '/politica-de-privacidad', permanent: true },
      { source: '/privacy-policy', destination: '/politica-de-privacidad', permanent: true },
      { source: '/guardadas', destination: '/mis-postulaciones', permanent: true },
      { source: '/entidades/:slug', destination: '/entidad/:slug', permanent: true },
      { source: '/politica-privacidad', destination: '/politica-de-privacidad', permanent: true },
      { source: '/terms', destination: '/terminos-y-condiciones', permanent: true },
      { source: '/terms-of-service', destination: '/terminos-y-condiciones', permanent: true },
      { source: '/about', destination: '/quienes-somos', permanent: true },
      { source: '/about-us', destination: '/quienes-somos', permanent: true },
      { source: '/contact', destination: '/contacto', permanent: true },
      { source: '/calculadora-sueldo-cas', destination: '/calculadora-sueldo', permanent: true },
      { source: '/comparador-cas', destination: '/comparador-regimenes', permanent: true },
      { source: '/entrevista-ia', destination: '/simulador-entrevista-ia', permanent: true },
      { source: '/generar-cv', destination: '/crear-cv-cas', permanent: true },
      { source: '/cv', destination: '/crear-cv-cas', permanent: true },
      { source: '/convocatorias', destination: '/empleos', permanent: true },
      { source: '/instituciones', destination: '/organizaciones', permanent: true },
      { source: '/entidades', destination: '/organizaciones', permanent: true },
      { source: '/publicar-oferta', destination: '/publicar-empleo', permanent: true },
      { source: '/publicar', destination: '/publicar-empleo', permanent: true },
      { source: '/buscador', destination: '/empleos', permanent: true },
      { source: '/blog', destination: '/guias', permanent: true },
      { source: '/blog/:slug', destination: '/guias/:slug', permanent: true },
      { source: '/logos/sedapal.svg', destination: '/logos/orgs/th-imagen-SERVICIO-DE-AGUA-POTABLE-Y-ALCANTARILLADO-DE-LIMA-SEDAPAL.jpg', permanent: true }
    ];
  }
};

export default nextConfig;
