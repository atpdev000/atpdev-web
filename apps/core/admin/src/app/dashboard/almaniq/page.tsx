import { getSubdomainConfig } from '@atpdev/database';
import { probePlatformEndpointsAction } from '../_shared/platform-actions';
import PlatformCmsConsole from '../_shared/PlatformCmsConsole';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Almaniq (:3008) | ATP DEV Admin',
  description: 'Panel de control, salud en vivo, SEO internacional y monetización de Almaniq.',
};

const ENDPOINTS = [
  { label: 'App Almaniq (:3008)', url: 'http://127.0.0.1:3008/' },
];

export default async function AlmaniqAdminPage() {
  const [config, probes] = await Promise.all([
    Promise.resolve(getSubdomainConfig('almaniq')),
    probePlatformEndpointsAction(ENDPOINTS),
  ]);

  return (
    <PlatformCmsConsole
      subdomainId="almaniq"
      dashboardPath="/dashboard/almaniq"
      badgeText="ALMANIQ — ALMANIQ.ATPDEV.DEV • PUERTO 3008"
      title="Almaniq · Plataforma Editorial"
      description="Control de estado en vivo, configuración SEO internacional, módulos editoriales y monetización AdSense de Almaniq."
      publicUrl="https://almaniq.atpdev.dev"
      accentGradient="from-amber-950/60 via-slate-900 to-indigo-950/40"
      accentBorder="border-amber-500/30"
      endpoints={ENDPOINTS}
      moduleDefs={[
        { key: 'daily_articles_enabled', label: 'Artículos & Efemérides', desc: 'Publicación diaria de contenido editorial.' },
        { key: 'bilingual_enabled', label: 'Contenido Bilingüe (ES/EN)', desc: 'Alcance orgánico internacional.' },
        { key: 'adsense_enabled', label: 'Google AdSense', desc: 'Monetización por tráfico orgánico.' },
      ]}
      initialConfig={config}
      initialProbes={probes}
    />
  );
}

