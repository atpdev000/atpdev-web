'use server';

import { revalidatePath } from 'next/cache';
import { getSubdomainConfig, saveSubdomainConfig, SubdomainConfig } from '@atpdev/database';
import { createClient } from '@/utils/supabase/server';

export interface PlatformProbeResult {
  label: string;
  url: string;
  online: boolean;
  statusCode: number | null;
  latencyMs: number | null;
}

export async function probePlatformEndpointsAction(
  endpoints: Array<{ label: string; url: string }>
): Promise<PlatformProbeResult[]> {
  return Promise.all(
    endpoints.map(async (ep) => {
      const start = Date.now();
      try {
        const res = await fetch(ep.url, {
          cache: 'no-store',
          signal: AbortSignal.timeout(3500),
        });
        return {
          label: ep.label,
          url: ep.url,
          online: res.status >= 200 && res.status < 500,
          statusCode: res.status,
          latencyMs: Date.now() - start,
        };
      } catch {
        return {
          label: ep.label,
          url: ep.url,
          online: false,
          statusCode: null,
          latencyMs: null,
        };
      }
    })
  );
}

export async function saveGenericPlatformConfigAction(
  subdomainId: string,
  dashboardPath: string,
  updates: Partial<SubdomainConfig>
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false as const, error: 'Sesión de administrador requerida.' };

    const res = saveSubdomainConfig(subdomainId, updates);
    revalidatePath(dashboardPath);
    return { ok: true as const, config: res.config };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'No se pudo guardar la configuración',
      config: getSubdomainConfig(subdomainId),
    };
  }
}

