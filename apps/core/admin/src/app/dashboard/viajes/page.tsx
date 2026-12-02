import { getSubdomainConfig } from '@atpdev/database';
import { fetchViajesAdminSnapshotAction } from './actions';
import ViajesAdminClient from './ViajesAdminClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Viajes Pro (MapaVivo) :3013 | ATP DEV Admin',
  description: 'Gestión de usuarios, pagos Yape/Plin, licencias Viajero Pro y SEO de viajes.atpdev.dev.',
};

export default async function ViajesAdminPage() {
  const [config, snapshot] = await Promise.all([
    Promise.resolve(getSubdomainConfig('viajes')),
    fetchViajesAdminSnapshotAction(),
  ]);
  return <ViajesAdminClient initialConfig={config} initialSnapshot={snapshot} />;
}

