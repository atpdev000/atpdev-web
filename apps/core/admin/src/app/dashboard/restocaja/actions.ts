'use server';

import fs from 'node:fs';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';

export type RestoTenantStatus = 'active' | 'trial' | 'suspended';

export interface RestoTenantOverview {
  id: string;
  slug: string;
  businessName: string;
  businessSubtitle?: string;
  businessLogoUrl?: string;
  brandPrimaryColor?: string;
  brandAccentColor?: string;
  ownerName: string;
  ownerPhone: string;
  planName: string;
  monthlyPricePen: number;
  status: RestoTenantStatus;
  expiresAt: string;
  createdAt: string;
  notes?: string;
  isPrimary?: boolean;
  todaySales: number;
  monthSales: number;
  totalSalesAllTime: number;
  ticketsCount: number;
  productsCount: number;
  usersCount: number;
  isBlocked: boolean;
  blockReason: string;
  daysLeft: number | null;
}

export interface RestoCajaOverviewSnapshot {
  online: boolean;
  error?: string;
  providerName: string;
  supportWhatsapp: string;
  peruDate: string;
  totals: {
    totalTenants: number;
    activeTenants: number;
    suspendedOrExpired: number;
    expiringSoon: number;
    mrrPen: number;
    platformTodaySales: number;
    platformMonthSales: number;
  };
  tenants: RestoTenantOverview[];
}

function getRestoCajaBaseUrl(): string {
  return (process.env.RESTOCAJA_API_URL || 'http://127.0.0.1:3014').replace(/\/+$/, '');
}

function readLocalBridgeSecret(): string {
  if (process.env.RESTOCAJA_BRIDGE_SECRET?.trim()) {
    return process.env.RESTOCAJA_BRIDGE_SECRET.trim();
  }
  const candidates = [
    process.env.RESTOCAJA_REGISTRY_PATH || '',
    '/opt/restaurant/.data/tenants-registry.json',
    path.resolve(process.cwd(), '../restaurant/.data/tenants-registry.json'),
    path.resolve(process.cwd(), '../../../../restaurant/.data/tenants-registry.json'),
    'd:\\PROYECTOS\\restaurant\\.data\\tenants-registry.json',
  ].filter(Boolean);

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (parsed?.superAdminSecret) {
          return String(parsed.superAdminSecret);
        }
      }
    } catch {
      // try next path
    }
  }
  return '';
}

async function assertAdminSession(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Sesión de administrador requerida.');
  }
}

async function callRestoCajaSuperAdmin<T>(
  endpoint: string,
  init?: RequestInit
): Promise<T> {
  const secret = readLocalBridgeSecret();
  if (!secret) {
    throw new Error(
      'No se encontró el archivo tenants-registry.json de RestoCaja Pro en el servidor.'
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${getRestoCajaBaseUrl()}${endpoint}`, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'X-SuperAdmin-Bridge': secret,
        ...(init?.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Error ${res.status} en RestoCaja Pro`);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRestoCajaOverviewAction(): Promise<RestoCajaOverviewSnapshot> {
  try {
    await assertAdminSession();
    const res = await callRestoCajaSuperAdmin<{
      providerName: string;
      supportWhatsapp: string;
      peruDate: string;
      totals: RestoCajaOverviewSnapshot['totals'];
      tenants: RestoTenantOverview[];
    }>('/api/superadmin/tenants');
    return {
      online: true,
      ...res,
    };
  } catch (err) {
    return {
      online: false,
      error: err instanceof Error ? err.message : 'No se pudo conectar con RestoCaja Pro (:3014)',
      providerName: 'RestoCaja Pro',
      supportWhatsapp: '',
      peruDate: '',
      totals: {
        totalTenants: 0,
        activeTenants: 0,
        suspendedOrExpired: 0,
        expiringSoon: 0,
        mrrPen: 0,
        platformTodaySales: 0,
        platformMonthSales: 0,
      },
      tenants: [],
    };
  }
}

export async function createRestoCajaTenantAction(payload: {
  businessName: string;
  slug?: string;
  businessSubtitle?: string;
  ownerName?: string;
  ownerPhone?: string;
  planName?: string;
  monthlyPricePen?: number;
  status?: RestoTenantStatus;
  expiresAt?: string;
  adminPin: string;
  brandPrimaryColor?: string;
  brandAccentColor?: string;
  template?: 'peru-starter' | 'blank';
  notes?: string;
}) {
  try {
    await assertAdminSession();
    const res = await callRestoCajaSuperAdmin<{
      ok: boolean;
      tenant: RestoTenantOverview;
      adminPin: string;
      waiterPin: string;
    }>('/api/superadmin/tenants', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    revalidatePath('/dashboard/restocaja');
    return {
      ok: true as const,
      tenant: res.tenant,
      adminPin: res.adminPin,
      waiterPin: res.waiterPin,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'No se pudo crear el restaurante',
    };
  }
}

export async function updateRestoCajaTenantAction(
  slug: string,
  payload: {
    businessName?: string;
    businessSubtitle?: string;
    ownerName?: string;
    ownerPhone?: string;
    planName?: string;
    monthlyPricePen?: number;
    status?: RestoTenantStatus;
    expiresAt?: string;
    extendDays?: number;
    resetAdminPin?: string;
    notes?: string;
  }
) {
  try {
    await assertAdminSession();
    const res = await callRestoCajaSuperAdmin<{ ok: boolean; tenant: RestoTenantOverview }>(
      `/api/superadmin/tenants/${encodeURIComponent(slug)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    revalidatePath('/dashboard/restocaja');
    return { ok: true as const, tenant: res.tenant };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'No se pudo actualizar el restaurante',
    };
  }
}

export async function deleteRestoCajaTenantAction(slug: string) {
  try {
    await assertAdminSession();
    await callRestoCajaSuperAdmin<{ ok: boolean }>(
      `/api/superadmin/tenants/${encodeURIComponent(slug)}`,
      { method: 'DELETE' }
    );
    revalidatePath('/dashboard/restocaja');
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'No se pudo eliminar el restaurante',
    };
  }
}

export async function saveRestoCajaPlatformSettingsAction(payload: {
  providerName?: string;
  supportWhatsapp?: string;
}) {
  try {
    await assertAdminSession();
    const res = await callRestoCajaSuperAdmin<{
      ok: boolean;
      providerName: string;
      supportWhatsapp: string;
    }>('/api/superadmin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    revalidatePath('/dashboard/restocaja');
    return {
      ok: true as const,
      providerName: res.providerName,
      supportWhatsapp: res.supportWhatsapp,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'No se pudo guardar configuración',
    };
  }
}

export interface RestoCajaBackupSummary {
  backups: Array<{
    filename: string;
    sizeBytes: number;
    createdAt: string;
  }>;
  latest: {
    filename: string;
    sizeBytes: number;
    createdAt: string;
  } | null;
  totalCount: number;
  totalSizeBytes: number;
  apkAvailable: boolean;
  apkSizeBytes: number;
  apkUpdatedAt: string;
}

export async function fetchRestoCajaBackupsAction(): Promise<RestoCajaBackupSummary> {
  try {
    await assertAdminSession();
    return await callRestoCajaSuperAdmin<RestoCajaBackupSummary>('/api/superadmin/backups');
  } catch {
    return {
      backups: [],
      latest: null,
      totalCount: 0,
      totalSizeBytes: 0,
      apkAvailable: false,
      apkSizeBytes: 0,
      apkUpdatedAt: '',
    };
  }
}

export async function createRestoCajaBackupAction() {
  try {
    await assertAdminSession();
    const res = await callRestoCajaSuperAdmin<
      RestoCajaBackupSummary & { ok: boolean; created: { filename: string; sizeBytes: number; tenantsCount: number } }
    >('/api/superadmin/backups', { method: 'POST' });
    revalidatePath('/dashboard/restocaja');
    return {
      ok: true as const,
      summary: {
        backups: res.backups,
        latest: res.latest,
        totalCount: res.totalCount,
        totalSizeBytes: res.totalSizeBytes,
        apkAvailable: res.apkAvailable,
        apkSizeBytes: res.apkSizeBytes,
        apkUpdatedAt: res.apkUpdatedAt,
      },
      created: res.created,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'No se pudo generar el backup',
    };
  }
}

