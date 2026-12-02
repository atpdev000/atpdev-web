'use server';

import fs from 'node:fs';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { getSubdomainConfig, saveSubdomainConfig, SubdomainConfig } from '@atpdev/database';
import { createClient } from '@/utils/supabase/server';

export interface ViajesAdminUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  plan: 'free' | 'pro';
  planCycle: 'lifetime' | 'monthly' | 'annual' | null;
  planExpiresAt: string | null;
  authProviders: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface ViajesAdminOrder {
  id: string;
  orderCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  planCycle: 'lifetime' | 'monthly' | 'annual';
  planName: string;
  amountPen: number;
  amountUsd: number;
  method: 'yape' | 'plin' | string;
  operationCode: string;
  payerPhone?: string;
  status: 'pending' | 'paid' | 'rejected';
  createdAt: string;
  paidAt?: string;
}

export interface ViajesRedeemedLicense {
  code: string;
  userId: string;
  email: string;
  at: string;
}

export interface ViajesAdminSnapshot {
  apiOnline: boolean;
  apiLatencyMs: number | null;
  dataFileFound: boolean;
  users: ViajesAdminUser[];
  orders: ViajesAdminOrder[];
  redeemedLicenses: ViajesRedeemedLicense[];
  stats: {
    totalUsers: number;
    proUsers: number;
    pendingOrders: number;
    paidOrders: number;
    revenuePen: number;
    revenueUsd: number;
  };
}

function resolveViajesDataPath(): string {
  if (process.env.VIAJES_DATA_PATH?.trim()) {
    return process.env.VIAJES_DATA_PATH.trim();
  }
  const vpsPath = '/opt/atpdev-web/data/viajes-db.json';
  if (fs.existsSync(vpsPath) || fs.existsSync('/opt/atpdev-web/data')) {
    return vpsPath;
  }
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, '../../subdomains/web-apps/viajes/.data/viajes-db.json'),
    path.resolve(cwd, '../../../apps/subdomains/web-apps/viajes/.data/viajes-db.json'),
    path.resolve(cwd, 'apps/subdomains/web-apps/viajes/.data/viajes-db.json'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0];
}

function readViajesDbRaw(): {
  found: boolean;
  users: ViajesAdminUser[];
  orders: ViajesAdminOrder[];
  redeemedLicenses: ViajesRedeemedLicense[];
} {
  const filePath = resolveViajesDataPath();
  if (!fs.existsSync(filePath)) {
    return { found: false, users: [], orders: [], redeemedLicenses: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      found: true,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      redeemedLicenses: Array.isArray(parsed.redeemedLicenses) ? parsed.redeemedLicenses : [],
    };
  } catch {
    return { found: false, users: [], orders: [], redeemedLicenses: [] };
  }
}

function writeViajesDbRaw(data: {
  users: ViajesAdminUser[];
  orders: ViajesAdminOrder[];
  redeemedLicenses: ViajesRedeemedLicense[];
}) {
  const filePath = resolveViajesDataPath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Sesión de administrador requerida.');
}

async function probeViajesApi(): Promise<{ online: boolean; latencyMs: number | null }> {
  const start = Date.now();
  try {
    const res = await fetch('http://127.0.0.1:3013/api/billing/config', {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    return { online: res.ok, latencyMs: Date.now() - start };
  } catch {
    return { online: false, latencyMs: null };
  }
}

export async function fetchViajesAdminSnapshotAction(): Promise<ViajesAdminSnapshot> {
  const [probe, db] = await Promise.all([probeViajesApi(), Promise.resolve(readViajesDbRaw())]);
  const paidOrders = db.orders.filter((o) => o.status === 'paid');
  const pendingOrders = db.orders.filter((o) => o.status === 'pending');
  const proUsers = db.users.filter((u) => {
    if (u.plan !== 'pro') return false;
    if (u.planExpiresAt && new Date(u.planExpiresAt).getTime() < Date.now()) return false;
    return true;
  });

  return {
    apiOnline: probe.online,
    apiLatencyMs: probe.latencyMs,
    dataFileFound: db.found,
    users: db.users,
    orders: db.orders,
    redeemedLicenses: db.redeemedLicenses,
    stats: {
      totalUsers: db.users.length,
      proUsers: proUsers.length,
      pendingOrders: pendingOrders.length,
      paidOrders: paidOrders.length,
      revenuePen: Number(paidOrders.reduce((acc, o) => acc + Number(o.amountPen || 0), 0).toFixed(2)),
      revenueUsd: Number(paidOrders.reduce((acc, o) => acc + Number(o.amountUsd || 0), 0).toFixed(2)),
    },
  };
}

export async function approveViajesOrderAction(orderId: string) {
  try {
    await assertAdmin();
    const db = readViajesDbRaw();
    const order = db.orders.find((o) => o.id === orderId || o.orderCode === orderId);
    if (!order) return { ok: false as const, error: 'Orden no encontrada' };

    const now = new Date();
    order.status = 'paid';
    order.paidAt = now.toISOString();

    const user = db.users.find((u) => u.id === order.userId || u.email.toLowerCase() === order.userEmail.toLowerCase());
    if (user) {
      user.plan = 'pro';
      user.planCycle = order.planCycle || 'lifetime';
      if (order.planCycle === 'monthly') {
        user.planExpiresAt = new Date(now.getTime() + 31 * 86400000).toISOString();
      } else if (order.planCycle === 'annual') {
        user.planExpiresAt = new Date(now.getTime() + 366 * 86400000).toISOString();
      } else {
        user.planExpiresAt = null;
      }
      user.updatedAt = now.toISOString();
    }

    writeViajesDbRaw({
      users: db.users,
      orders: db.orders,
      redeemedLicenses: db.redeemedLicenses,
    });
    revalidatePath('/dashboard/viajes');
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'No se pudo aprobar la orden' };
  }
}

export async function rejectViajesOrderAction(orderId: string) {
  try {
    await assertAdmin();
    const db = readViajesDbRaw();
    const order = db.orders.find((o) => o.id === orderId || o.orderCode === orderId);
    if (!order) return { ok: false as const, error: 'Orden no encontrada' };
    order.status = 'rejected';
    writeViajesDbRaw({
      users: db.users,
      orders: db.orders,
      redeemedLicenses: db.redeemedLicenses,
    });
    revalidatePath('/dashboard/viajes');
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'No se pudo rechazar la orden' };
  }
}

export async function setViajesUserPlanAction(
  userId: string,
  plan: 'free' | 'pro',
  planCycle: 'lifetime' | 'monthly' | 'annual' | null
) {
  try {
    await assertAdmin();
    const db = readViajesDbRaw();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { ok: false as const, error: 'Usuario no encontrado' };
    const now = new Date();
    user.plan = plan;
    user.planCycle = plan === 'pro' ? planCycle || 'lifetime' : null;
    if (plan === 'free') {
      user.planExpiresAt = null;
    } else if (planCycle === 'monthly') {
      user.planExpiresAt = new Date(now.getTime() + 31 * 86400000).toISOString();
    } else if (planCycle === 'annual') {
      user.planExpiresAt = new Date(now.getTime() + 366 * 86400000).toISOString();
    } else {
      user.planExpiresAt = null;
    }
    user.updatedAt = now.toISOString();
    writeViajesDbRaw({
      users: db.users,
      orders: db.orders,
      redeemedLicenses: db.redeemedLicenses,
    });
    revalidatePath('/dashboard/viajes');
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'No se pudo actualizar el plan' };
  }
}

export async function saveViajesConfigAction(updates: Partial<SubdomainConfig>) {
  try {
    await assertAdmin();
    const res = saveSubdomainConfig('viajes', updates);
    revalidatePath('/dashboard/viajes');
    return { ok: res.success, config: res.config };
  } catch (err) {
    return {
      ok: false,
      config: getSubdomainConfig('viajes'),
      error: err instanceof Error ? err.message : 'No se pudo guardar',
    };
  }
}

