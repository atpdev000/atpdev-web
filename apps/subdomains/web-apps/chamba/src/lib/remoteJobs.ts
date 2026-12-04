export interface RemoteJobItem {
  id: string;
  title: string;
  company: string;
  companyLogo?: string;
  category: string;
  region: string;
  salary: string;
  jobType: string;
  publishedAt: string;
  applyUrl: string;
  source: 'Remotive' | 'Jobicy';
  tags: string[];
  excerpt: string;
}

const EXCLUDED_GEO_REGEX =
  /\b(usa only|us only|united states only|uk only|united kingdom only|europe only|eu only|canada only|germany only|france only|australia only|india only|apac only|emea only)\b/i;

const OPEN_TO_PERU_REGEX =
  /\b(worldwide|anywhere|global|latam|latin america|south america|americas|peru|perú|remote|international|hispanic|spanish)\b/i;

function normalizeCategory(raw: string): string {
  const c = (raw || '').toLowerCase();
  if (/software|dev|engineer|data|devops|qa|cyber|cloud|it|tech|program|ai|machine/.test(c)) {
    return 'Desarrollo & TI';
  }
  if (/design|ux|ui|product|creative|video|art/.test(c)) {
    return 'Diseño & Producto';
  }
  if (/market|seo|content|copy|social|growth|sales|business|account/.test(c)) {
    return 'Marketing & Ventas';
  }
  if (/support|customer|success|operations|admin|assistant|project|hr|recruit|people/.test(c)) {
    return 'Soporte & Operaciones';
  }
  if (/finance|account|legal|tax|bookkeep/.test(c)) {
    return 'Finanzas & Legal';
  }
  return 'Otros Remotos';
}

function stripHtml(html: string): string {
  return (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function isAccessibleFromPeru(geo: string): boolean {
  const g = (geo || '').trim();
  if (!g) return true;
  if (EXCLUDED_GEO_REGEX.test(g)) return false;
  return OPEN_TO_PERU_REGEX.test(g);
}

function formatJobType(raw: string): string {
  const t = (raw || '').toLowerCase();
  if (t.includes('full')) return 'Tiempo Completo';
  if (t.includes('part')) return 'Medio Tiempo';
  if (t.includes('contract') || t.includes('freelance')) return 'Contrato / Freelance';
  if (t.includes('intern')) return 'Prácticas Remotas';
  return 'Remoto Flexible';
}

async function fetchRemotiveJobs(): Promise<RemoteJobItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const res = await fetch('https://remotive.com/api/remote-jobs?limit=45', {
      signal: controller.signal,
      headers: { 'User-Agent': 'ConvocatoriasPeru/1.0' },
      next: { revalidate: 3600 },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const jobs: any[] = Array.isArray(data?.jobs) ? data.jobs : [];

    return jobs
      .filter((j) => isAccessibleFromPeru(j.candidate_required_location || ''))
      .map((j) => ({
        id: `remotive-${j.id}`,
        title: stripHtml(j.title || ''),
        company: stripHtml(j.company_name || 'Empresa Internacional'),
        companyLogo: j.company_logo_url || j.company_logo || undefined,
        category: normalizeCategory(j.category || ''),
        region: stripHtml(j.candidate_required_location || 'Worldwide (Abierto a Perú)'),
        salary: stripHtml(j.salary || '') || 'Competitivo en USD (según perfil)',
        jobType: formatJobType(j.job_type || ''),
        publishedAt: j.publication_date || new Date().toISOString(),
        applyUrl: j.url || 'https://remotive.com',
        source: 'Remotive' as const,
        tags: Array.isArray(j.tags) ? j.tags.slice(0, 4).map((t: string) => stripHtml(t)) : [],
        excerpt: stripHtml(j.description || '').slice(0, 175),
      }))
      .filter((j) => j.title && j.applyUrl);
  } catch {
    return [];
  }
}

async function fetchJobicyJobs(): Promise<RemoteJobItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const res = await fetch('https://jobicy.com/api/v2/remote-jobs?count=30&geo=latam', {
      signal: controller.signal,
      headers: { 'User-Agent': 'ConvocatoriasPeru/1.0' },
      next: { revalidate: 3600 },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const jobs: any[] = Array.isArray(data?.jobs) ? data.jobs : [];

    return jobs
      .filter((j) => isAccessibleFromPeru(j.jobGeo || 'LATAM'))
      .map((j) => {
        const min = Number(j.annualSalaryMin || 0);
        const max = Number(j.annualSalaryMax || 0);
        const curr = j.salaryCurrency || 'USD';
        const salaryText =
          min && max
            ? `${curr} ${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')} / año`
            : min
            ? `Desde ${curr} ${min.toLocaleString('en-US')} / año`
            : 'Competitivo en USD (según perfil)';
        const rawIndustries = Array.isArray(j.jobIndustry) ? j.jobIndustry.join(' ') : String(j.jobIndustry || '');
        const rawTypes = Array.isArray(j.jobType) ? j.jobType.join(' ') : String(j.jobType || '');
        return {
          id: `jobicy-${j.id}`,
          title: stripHtml(j.jobTitle || ''),
          company: stripHtml(j.companyName || 'Empresa Internacional'),
          companyLogo: j.companyLogo || undefined,
          category: normalizeCategory(`${rawIndustries} ${j.jobTitle || ''}`),
          region: stripHtml(j.jobGeo || 'LATAM / Anywhere'),
          salary: salaryText,
          jobType: formatJobType(rawTypes),
          publishedAt: j.pubDate || new Date().toISOString(),
          applyUrl: j.url || 'https://jobicy.com',
          source: 'Jobicy' as const,
          tags: [
            j.jobLevel && j.jobLevel !== 'Any' ? stripHtml(j.jobLevel) : '',
            rawTypes ? formatJobType(rawTypes) : '',
          ].filter(Boolean),
          excerpt: stripHtml(j.jobExcerpt || '').slice(0, 175),
        };
      })
      .filter((j) => j.title && j.applyUrl);
  } catch {
    return [];
  }
}

export async function getInternationalRemoteJobs(): Promise<RemoteJobItem[]> {
  const [remotive, jobicy] = await Promise.all([
    fetchRemotiveJobs(),
    fetchJobicyJobs(),
  ]);

  const seen = new Set<string>();
  const merged: RemoteJobItem[] = [];
  for (const job of [...jobicy, ...remotive]) {
    const key = `${job.title.toLowerCase().slice(0, 48)}::${job.company.toLowerCase().slice(0, 32)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(job);
  }

  return merged.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

