import { getSubdomainConfig } from '@atpdev/database';
import { probePlatformEndpointsAction } from '../_shared/platform-actions';
import PlatformCmsConsole from '../_shared/PlatformCmsConsole';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'CodeHistory (:3009) | ATP DEV Admin',
  description: 'Panel de control, salud en vivo, SEO tech internacional y AdSense de CodeHistory.',
};

const ENDPOINTS = [
  { label: 'App CodeHistory (:3009)', url: 'http://127.0.0.1:3009/' },
];

export default async function CodeHistoryAdminPage() {
  const [config, probes] = await Promise.all([
    Promise.resolve(getSubdomainConfig('codehistory')),
    probePlatformEndpointsAction(ENDPOINTS),
  ]);

  return (
    <PlatformCmsConsole
      subdomainId="codehistory"
      dashboardPath="/dashboard/codehistory"
      badgeText="CODEHISTORY — CODEHISTORY.ATPDEV.DEV • PUERTO 3009"
      title="CodeHistory · Historia del Código"
      description="Monitoreo en vivo, SEO internacional para tráfico tech en inglés y español, módulos interactivos y AdSense."
      publicUrl="https://codehistory.atpdev.dev"
      accentGradient="from-indigo-950/60 via-slate-900 to-emerald-950/40"
      accentBorder="border-indigo-500/30"
      endpoints={ENDPOINTS}
      moduleDefs={[
        { key: 'timeline_enabled', label: 'Línea de Tiempo Interactiva', desc: 'Evolución histórica de lenguajes y frameworks.' },
        { key: 'bilingual_enabled', label: 'Alcance EN / ES', desc: 'Tráfico internacional de alto RPM.' },
        { key: 'adsense_enabled', label: 'Google AdSense', desc: 'Anuncios en artículos técnicos.' },
      ]}
      initialConfig={config}
      initialProbes={probes}
    />
  );
}

