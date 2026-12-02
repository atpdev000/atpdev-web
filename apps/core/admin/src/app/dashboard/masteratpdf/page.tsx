import { getSubdomainConfig } from '@atpdev/database';
import { probePlatformEndpointsAction } from '../_shared/platform-actions';
import PlatformCmsConsole from '../_shared/PlatformCmsConsole';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'MasterATPDF (:3007 / :8001) | ATP DEV Admin',
  description: 'Panel de control, salud del motor Python FastAPI y SEO de MasterATPDF.',
};

const ENDPOINTS = [
  { label: 'Frontend Next.js (:3007)', url: 'http://127.0.0.1:3007/' },
  { label: 'Motor PDF Python (:8001)', url: 'http://127.0.0.1:8001/api/health' },
];

export default async function MasterAtPdfAdminPage() {
  const [config, probes] = await Promise.all([
    Promise.resolve(getSubdomainConfig('masteratpdf')),
    probePlatformEndpointsAction(ENDPOINTS),
  ]);

  return (
    <PlatformCmsConsole
      subdomainId="masteratpdf"
      dashboardPath="/dashboard/masteratpdf"
      badgeText="MASTERATPDF — MASTERATPDF.ATPDEV.DEV • :3007 + API :8001"
      title="MasterATPDF · Suite PDF Profesional"
      description="Monitoreo en tiempo real del frontend Next.js y del backend conversor Python FastAPI, control de módulos PDF, SEO internacional y AdSense."
      publicUrl="https://masteratpdf.atpdev.dev"
      accentGradient="from-rose-950/60 via-slate-900 to-indigo-950/40"
      accentBorder="border-rose-500/30"
      endpoints={ENDPOINTS}
      moduleDefs={[
        { key: 'merge_split_enabled', label: 'Unir y Dividir PDF', desc: 'Herramientas básicas de combinación y separación.' },
        { key: 'compress_enabled', label: 'Compresor PDF', desc: 'Reducción de peso manteniendo calidad.' },
        { key: 'word_convert_enabled', label: 'PDF ↔ Word / Office', desc: 'Conversión vía motor Python FastAPI (:8001).' },
        { key: 'ocr_enabled', label: 'OCR / Texto', desc: 'Extracción de texto en documentos escaneados.' },
        { key: 'adsense_enabled', label: 'Google AdSense', desc: 'Bloques publicitarios en páginas de herramientas.' },
      ]}
      initialConfig={config}
      initialProbes={probes}
    />
  );
}

