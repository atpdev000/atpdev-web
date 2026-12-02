import { fetchRestoCajaBackupsAction, fetchRestoCajaOverviewAction } from './actions';
import RestoCajaAdminClient from './RestoCajaAdminClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'RestoCaja Pro SaaS (:3014) | ATP DEV Admin',
  description:
    'Consola Multi-Restaurante de RestoCaja Pro: gestión de clientes alquilados, bases de datos aisladas, vencimientos, suspensiones, backups y APK.',
};

export default async function RestoCajaAdminPage() {
  const [initialOverview, initialBackups] = await Promise.all([
    fetchRestoCajaOverviewAction(),
    fetchRestoCajaBackupsAction(),
  ]);
  return <RestoCajaAdminClient initialOverview={initialOverview} initialBackups={initialBackups} />;
}

