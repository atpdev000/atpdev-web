import { getJobPostings, JobPosting } from './jobs';

export type OrganizationCategory =
  | 'Todos'
  | 'Ministerios'
  | 'Organismos Autónomos'
  | 'Poder Judicial y Fiscalía'
  | 'Salud y Seguridad Social'
  | 'Reguladores y Fiscalización'
  | 'Gobiernos Regionales'
  | 'Municipalidades'
  | 'Universidades'
  | 'Empresas'
  | 'Otros';

export type OrganizationItem = {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  category: OrganizationCategory;
  logo?: string;
  jobCount: number;
  vacanciesCount: number;
  regions: string[];
  sectors: string[];
  salaryText?: string;
  officialUrl?: string;
  featured: boolean;
};

// Mapa curado de entidades clave del Estado peruano con sus siglas oficiales, categorías y logos
const KNOWN_ORGANIZATIONS_METADATA: Record<string, {
  shortName: string;
  category: OrganizationCategory;
  logo?: string;
  officialUrl?: string;
}> = {
  'OFICINA NACIONAL DE PROCESOS ELECTORALES': {
    shortName: 'ONPE',
    category: 'Organismos Autónomos',
    logo: '/logos/onpe.jpg',
    officialUrl: 'https://reclutamiento.onpe.gob.pe'
  },
  'INSTITUTO NACIONAL DE ESTADÍSTICA E INFORMÁTICA - INEI': {
    shortName: 'INEI',
    category: 'Organismos Autónomos',
    logo: '/logos/inei.jpg',
    officialUrl: 'https://uneteservicios.inei.gob.pe/'
  },
  'JURADO NACIONAL DE ELECCIONES - JNE': {
    shortName: 'JNE',
    category: 'Organismos Autónomos',
    logo: '/logos/jne.jpg',
    officialUrl: 'https://seleccionpersonal.jne.gob.pe/'
  },
  'SEGURO SOCIAL DE SALUD - ESSALUD': {
    shortName: 'ESSALUD',
    category: 'Salud y Seguridad Social',
    logo: '/logos/essalud.jpg',
    officialUrl: 'https://convocatorias.essalud.gob.pe/'
  },
  'SUPERINTENDENCIA NACIONAL DE ADUANAS Y DE ADMINISTRACIÓN TRIBUTARIA - SUNAT': {
    shortName: 'SUNAT',
    category: 'Reguladores y Fiscalización',
    logo: '/logos/sunat.jpg',
    officialUrl: 'https://unete.sunat.gob.pe'
  },
  'SUPERINTENDENCIA NACIONAL DE ADUANAS Y DE ADMINISTRACION TRIBUTARIA - SUNAT': {
    shortName: 'SUNAT',
    category: 'Reguladores y Fiscalización',
    logo: '/logos/sunat.jpg',
    officialUrl: 'https://unete.sunat.gob.pe'
  },
  'MINISTERIO PUBLICO - FISCALÍA DE LA NACIÓN': {
    shortName: 'FISCALÍA',
    category: 'Poder Judicial y Fiscalía',
    logo: '/logos/ministerio-publico.jpg',
    officialUrl: 'https://portal.mpfn.gob.pe/convocatorias'
  },
  'MINISTERIO PUBLICO - FISCALIA DE LA NACIÓN': {
    shortName: 'FISCALÍA',
    category: 'Poder Judicial y Fiscalía',
    logo: '/logos/ministerio-publico.jpg',
    officialUrl: 'https://portal.mpfn.gob.pe/convocatorias'
  },
  'MINISTERIO PÚBLICO - FISCALÍA DE LA NACIÓN': {
    shortName: 'FISCALÍA',
    category: 'Poder Judicial y Fiscalía',
    logo: '/logos/ministerio-publico.jpg',
    officialUrl: 'https://portal.mpfn.gob.pe/convocatorias'
  },
  'PODER JUDICIAL': {
    shortName: 'PODER JUDICIAL',
    category: 'Poder Judicial y Fiscalía',
    logo: '/logos/poder-judicial.jpg',
    officialUrl: 'https://aplicativo.pj.gob.pe/psep/'
  },
  'ORGANISMO DE SUPERVISION DE LOS RECURSOS FORESTALES Y DE FAUNA SILVESTRE - OSINFOR': {
    shortName: 'OSINFOR',
    category: 'Reguladores y Fiscalización',
    logo: '/logos/orgs/th-imagen-ORGANISMO-SUPERVISOR-DE-INVERSION-DE-LOS-RECURSOS-FORESTALES-Y-DE-FAUNA-SILVESTRE.jpg',
    officialUrl: 'https://www.gob.pe/osinfor'
  },
  'MINISTERIO DE EDUCACION': {
    shortName: 'MINEDU',
    category: 'Ministerios',
    logo: '/logos/minedu.jpg',
    officialUrl: 'https://postulacioncas.minedu.gob.pe/PostulacionCas/'
  },
  'MINISTERIO DE EDUCACIÓN': {
    shortName: 'MINEDU',
    category: 'Ministerios',
    logo: '/logos/minedu.jpg',
    officialUrl: 'https://postulacioncas.minedu.gob.pe/PostulacionCas/'
  },
  'MINISTERIO DE SALUD': {
    shortName: 'MINSA',
    category: 'Ministerios',
    logo: '/logos/minsa.jpg',
    officialUrl: 'https://www.gob.pe/minsa'
  },
  'MINISTERIO DE ECONOMIA Y FINANZAS': {
    shortName: 'MEF',
    category: 'Ministerios',
    logo: '/logos/mef.jpg',
    officialUrl: 'https://www.gob.pe/mef'
  },
  'MINISTERIO DE TRABAJO Y PROMOCION DEL EMPLEO': {
    shortName: 'MTPE',
    category: 'Ministerios',
    logo: '/logos/mtpe.jpg',
    officialUrl: 'https://www.gob.pe/mtpe'
  },
  'MINISTERIO DE DESARROLLO E INCLUSION SOCIAL': {
    shortName: 'MIDIS',
    category: 'Ministerios',
    logo: '/logos/midis.jpg',
    officialUrl: 'https://www.gob.pe/midis'
  },
  'UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA': {
    shortName: 'UNAJMA',
    category: 'Universidades',
    logo: '/logos/orgs/th-imagen-UNIVERSIDAD-NACIONAL-JOSE-MARIA-ARGUEDAS.jpg',
    officialUrl: 'https://convocatoria.unajma.edu.pe'
  },
  'UNIVERSIDAD NACIONAL MAYOR DE SAN MARCOS': {
    shortName: 'UNMSM',
    category: 'Universidades',
    logo: '/logos/orgs/th-imagen-UNIVERSIDAD-NACIONAL-MAYOR-DE-SAN-MARCOS.jpg',
    officialUrl: 'https://unmsm.edu.pe'
  },
  'PROGRAMA NACIONAL CUNA MAS': {
    shortName: 'CUNA MÁS',
    category: 'Otros',
    logo: '/logos/cunamas.jpg',
    officialUrl: 'https://www.cunamas.gob.pe'
  },
  'SUPERINTENDENCIA NACIONAL DE LOS REGISTROS PUBLICOS': {
    shortName: 'SUNARP',
    category: 'Reguladores y Fiscalización',
    logo: '/logos/sunarp.jpg',
    officialUrl: 'https://www.sunarp.gob.pe'
  },
  'SUPERINTENDENCIA NACIONAL DE FISCALIZACION LABORAL': {
    shortName: 'SUNAFIL',
    category: 'Reguladores y Fiscalización',
    logo: '/logos/sunafil.jpg',
    officialUrl: 'https://www.gob.pe/sunafil'
  },
  'REGISTRO NACIONAL DE IDENTIFICACION Y ESTADO CIVIL': {
    shortName: 'RENIEC',
    category: 'Organismos Autónomos',
    logo: '/logos/reniec.jpg',
    officialUrl: 'https://www.reniec.gob.pe'
  },
  'INSTITUTO NACIONAL PENITENCIARIO': {
    shortName: 'INPE',
    category: 'Otros',
    logo: '/logos/orgs/th-imagen-INSTITUTO-NACIONAL-PENITENCIARIO.jpg',
    officialUrl: 'https://www.inpe.gob.pe'
  },
  'BANCO DE LA NACION': {
    shortName: 'BANCO DE LA NACIÓN',
    category: 'Empresas',
    logo: '/logos/banco-de-la-nacion.svg',
    officialUrl: 'https://www.bn.com.pe'
  },
  'BANCO CENTRAL DE RESERVA DEL PERU': {
    shortName: 'BCRP',
    category: 'Organismos Autónomos',
    logo: '/logos/bcrp.jpg',
    officialUrl: 'https://www.bcrp.gob.pe'
  },
  'ALICORP': {
    shortName: 'ALICORP',
    category: 'Empresas',
    logo: '/logos/alicorp.svg',
    officialUrl: 'https://oportunidadesalicorp.com/'
  },
  'BANCO INTERNACIONAL DEL PERÚ S.A.A. - INTERBANK': {
    shortName: 'INTERBANK',
    category: 'Empresas',
    logo: '/logos/interbank.svg',
    officialUrl: 'https://interbank.hiringroom.com/jobs'
  },
  'INTERBANK': {
    shortName: 'INTERBANK',
    category: 'Empresas',
    logo: '/logos/interbank.svg',
    officialUrl: 'https://interbank.hiringroom.com/jobs'
  },
  'BANCO DE CREDITO DEL PERU': {
    shortName: 'BCP',
    category: 'Empresas',
    officialUrl: 'https://jobs.bcp.com.pe/'
  },
  'SCOTIABANK': {
    shortName: 'SCOTIABANK',
    category: 'Empresas',
    officialUrl: 'https://scotiabank.evaluar.com/'
  }
};

function inferCategory(nameUpper: string): OrganizationCategory {
  if (nameUpper.includes('MINISTERIO DE') || nameUpper.includes('MINISTERIO DEL')) return 'Ministerios';
  if (nameUpper.includes('CORTE SUPERIOR') || nameUpper.includes('PODER JUDICIAL') || nameUpper.includes('FISCAL') || nameUpper.includes('JUZGADO') || nameUpper.includes('JUSTICIA')) return 'Poder Judicial y Fiscalía';
  if (nameUpper.includes('SALUD') || nameUpper.includes('HOSPITAL') || nameUpper.includes('ESSALUD') || nameUpper.includes('DIRESA') || nameUpper.includes('GERESA') || nameUpper.includes('SANIDAD') || nameUpper.includes('NEOPLASICAS')) return 'Salud y Seguridad Social';
  if (nameUpper.includes('SUPERINTENDENCIA') || nameUpper.includes('OSIN') || nameUpper.includes('INDECOPI') || nameUpper.includes('SUTRAN') || nameUpper.includes('OEFA') || nameUpper.includes('SUNAFIL') || nameUpper.includes('SUNARP') || nameUpper.includes('REGULADOR') || nameUpper.includes('SERFOR')) return 'Reguladores y Fiscalización';
  if (nameUpper.includes('ONPE') || nameUpper.includes('JNE') || nameUpper.includes('RENIEC') || nameUpper.includes('CONTRALOR') || nameUpper.includes('DEFENSOR') || nameUpper.includes('INEI') || nameUpper.includes('SBS') || nameUpper.includes('BCRP') || nameUpper.includes('JURADO NACIONAL') || nameUpper.includes('PROCESOS ELECTORALES')) return 'Organismos Autónomos';
  if (nameUpper.includes('GOBIERNO REGIONAL') || nameUpper.includes('GORE ')) return 'Gobiernos Regionales';
  if (nameUpper.includes('MUNICIPALIDAD') || nameUpper.includes('MUNICIPIO') || nameUpper.includes('ALCALD')) return 'Municipalidades';
  if (nameUpper.includes('UNIVERSIDAD') || nameUpper.includes('INSTITUTO DE EDUCACION') || nameUpper.includes('PEDAGOGIC')) return 'Universidades';
  if (nameUpper.includes('EMPRESA') || nameUpper.includes('ELECTRO') || nameUpper.includes('SEDAPAL') || nameUpper.includes('BANCO') || nameUpper.includes('PETRO') || nameUpper.includes('S.A.') || nameUpper.includes('S.A.A.')) return 'Empresas';
  return 'Otros';
}

function inferShortName(fullName: string): string {
  const upper = fullName.toUpperCase();
  // Siglas comunes directas
  if (upper.includes('INEI')) return 'INEI';
  if (upper.includes('ONPE')) return 'ONPE';
  if (upper.includes('JNE')) return 'JNE';
  if (upper.includes('SUNAT')) return 'SUNAT';
  if (upper.includes('ESSALUD')) return 'ESSALUD';
  if (upper.includes('MINEDU')) return 'MINEDU';
  if (upper.includes('MINSA')) return 'MINSA';
  if (upper.includes('MIDIS')) return 'MIDIS';
  if (upper.includes('MEF')) return 'MEF';
  if (upper.includes('MTPE')) return 'MTPE';
  if (upper.includes('OSINFOR')) return 'OSINFOR';
  if (upper.includes('OSINERGMIN')) return 'OSINERGMIN';
  if (upper.includes('OSIPTEL')) return 'OSIPTEL';
  if (upper.includes('OSITRAN')) return 'OSITRAN';
  if (upper.includes('SUNAFIL')) return 'SUNAFIL';
  if (upper.includes('SUNARP')) return 'SUNARP';
  if (upper.includes('RENIEC')) return 'RENIEC';
  if (upper.includes('UNAJMA')) return 'UNAJMA';
  if (upper.includes('UNMSM')) return 'UNMSM';
  if (upper.includes('INPE')) return 'INPE';
  if (upper.includes('SUTRAN')) return 'SUTRAN';
  if (upper.includes('INDECOPI')) return 'INDECOPI';
  if (upper.includes('CONTRALORÍA') || upper.includes('CONTRALORIA')) return 'CONTRALORÍA';
  if (upper.includes('DEFENSORÍA') || upper.includes('DEFENSORIA')) return 'DEFENSORÍA';
  if (upper.includes('PODER JUDICIAL')) return 'PODER JUDICIAL';
  if (upper.includes('FISCALÍA') || upper.includes('FISCALIA') || upper.includes('MINISTERIO PUBLICO')) return 'FISCALÍA';

  if (upper.startsWith('CORTE SUPERIOR DE JUSTICIA')) {
    return upper.replace('CORTE SUPERIOR DE JUSTICIA DE ', 'CSJ ').replace('CORTE SUPERIOR DE JUSTICIA DEL ', 'CSJ ');
  }
  if (upper.startsWith('MUNICIPALIDAD DISTRITAL DE ')) {
    return 'MUNI ' + fullName.slice('MUNICIPALIDAD DISTRITAL DE '.length);
  }
  if (upper.startsWith('MUNICIPALIDAD PROVINCIAL DE ')) {
    return 'MP ' + fullName.slice('MUNICIPALIDAD PROVINCIAL DE '.length);
  }
  if (upper.startsWith('GOBIERNO REGIONAL DE ')) {
    return 'GORE ' + fullName.slice('GOBIERNO REGIONAL DE '.length);
  }

  // Acrónimo corto si es largo
  if (fullName.length > 35) {
    const parts = fullName.split(' - ');
    if (parts.length > 1 && parts[parts.length - 1].length <= 20) {
      return parts[parts.length - 1].trim();
    }
    return fullName.slice(0, 32) + '...';
  }

  return fullName;
}

function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const CANONICAL_SHORT_SLUGS: Record<string, string> = {
  'SUPERINTENDENCIA NACIONAL DE ADUANAS Y DE ADMINISTRACIÓN TRIBUTARIA - SUNAT': 'sunat',
  'MINISTERIO DE EDUCACIÓN': 'minedu',
  'MINISTERIO PÚBLICO - FISCALÍA DE LA NACIÓN': 'fiscalia',
  'SEGURO SOCIAL DE SALUD - ESSALUD': 'essalud',
  'INSTITUTO NACIONAL DE ESTADÍSTICA E INFORMÁTICA - INEI': 'inei',
  'OFICINA NACIONAL DE PROCESOS ELECTORALES': 'onpe',
  'JURADO NACIONAL DE ELECCIONES - JNE': 'jne',
  'UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA': 'unajma',
  'PODER JUDICIAL': 'poder-judicial',
  'SUPERINTENDENCIA DE TRANSPORTE TERRESTRE DE PERSONAS, CARGA Y MERCANCÍAS - SUTRAN': 'sutran',
  'SUPERINTENDENCIA NACIONAL DE LOS REGISTROS PÚBLICOS - SUNARP': 'sunarp',
  'SUPERINTENDENCIA NACIONAL DE FISCALIZACIÓN LABORAL - SUNAFIL': 'sunafil',
  'INSTITUTO NACIONAL DE DEFENSA DE LA COMPETENCIA Y DE LA PROTECCIÓN DE LA PROPIEDAD INTELECTUAL - INDECOPI': 'indecopi',
  'ORGANISMO DE SUPERVISIÓN DE LOS RECURSOS FORESTALES Y DE FAUNA SILVESTRE - OSINFOR': 'osinfor',
  'REGISTRO NACIONAL DE IDENTIFICACIÓN Y ESTADO CIVIL - RENIEC': 'reniec',
  'MINISTERIO DE SALUD - MINSA': 'minsa',
  'PROGRAMA NACIONAL DE BECAS Y CRÉDITO EDUCATIVO - PRONABEC': 'pronabec',
  'SUPERINTENDENCIA NACIONAL DE MIGRACIONES': 'migraciones',
  'CONTRALORÍA GENERAL DE LA REPÚBLICA': 'contraloria',
  'SERVICIO NACIONAL DE SANIDAD AGRARIA - SENASA': 'senasa',
  'MINISTERIO DE DESARROLLO E INCLUSIÓN SOCIAL - MIDIS': 'midis',
  'MINISTERIO DE TRANSPORTES Y COMUNICACIONES - MTC': 'mtc',
  'MINISTERIO DE ECONOMÍA Y FINANZAS - MEF': 'mef',
  'SEGURO INTEGRAL DE SALUD - SIS': 'sis',
  'DEFENSORÍA DEL PUEBLO': 'defensoria-del-pueblo',
  'BANCO DE LA NACIÓN': 'banco-de-la-nacion',
};

export function resolveCanonicalOrganizationKey(rawEntityName: string): string {
  const rawName = (rawEntityName || 'Estado Peruano').trim();
  const upperName = rawName.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (upperName.includes('SUNAT')) return 'SUPERINTENDENCIA NACIONAL DE ADUANAS Y DE ADMINISTRACIÓN TRIBUTARIA - SUNAT';
  if (upperName.includes('MINEDU') || upperName === 'MINISTERIO DE EDUCACION') return 'MINISTERIO DE EDUCACIÓN';
  if (upperName.includes('FISCALIA') || upperName.includes('MINISTERIO PUBLICO')) return 'MINISTERIO PÚBLICO - FISCALÍA DE LA NACIÓN';
  if (upperName.includes('ESSALUD')) return 'SEGURO SOCIAL DE SALUD - ESSALUD';
  if (upperName.includes('INEI')) return 'INSTITUTO NACIONAL DE ESTADÍSTICA E INFORMÁTICA - INEI';
  if (upperName.includes('ONPE') || upperName.includes('OFICINA NACIONAL DE PROCESOS ELECTORALES')) return 'OFICINA NACIONAL DE PROCESOS ELECTORALES';
  if (upperName.includes('JURADO NACIONAL DE ELECCIONES') || /\bJNE\b/.test(upperName)) return 'JURADO NACIONAL DE ELECCIONES - JNE';
  if (upperName.includes('UNAJMA')) return 'UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS - UNAJMA';
  if (upperName === 'PODER JUDICIAL' || upperName.startsWith('PODER JUDICIAL') || upperName.includes('CORTE SUPERIOR DE JUSTICIA')) return 'PODER JUDICIAL';
  if (upperName.includes('SUTRAN')) return 'SUPERINTENDENCIA DE TRANSPORTE TERRESTRE DE PERSONAS, CARGA Y MERCANCÍAS - SUTRAN';
  if (upperName.includes('SUNARP')) return 'SUPERINTENDENCIA NACIONAL DE LOS REGISTROS PÚBLICOS - SUNARP';
  if (upperName.includes('SUNAFIL')) return 'SUPERINTENDENCIA NACIONAL DE FISCALIZACIÓN LABORAL - SUNAFIL';
  if (upperName.includes('INDECOPI')) return 'INSTITUTO NACIONAL DE DEFENSA DE LA COMPETENCIA Y DE LA PROTECCIÓN DE LA PROPIEDAD INTELECTUAL - INDECOPI';
  if (upperName.includes('OSINFOR')) return 'ORGANISMO DE SUPERVISIÓN DE LOS RECURSOS FORESTALES Y DE FAUNA SILVESTRE - OSINFOR';
  if (upperName.includes('RENIEC')) return 'REGISTRO NACIONAL DE IDENTIFICACIÓN Y ESTADO CIVIL - RENIEC';
  if (upperName === 'MINSA' || upperName.includes('MINISTERIO DE SALUD')) return 'MINISTERIO DE SALUD - MINSA';
  if (upperName.includes('PRONABEC')) return 'PROGRAMA NACIONAL DE BECAS Y CRÉDITO EDUCATIVO - PRONABEC';
  if (upperName.includes('MIGRACIONES')) return 'SUPERINTENDENCIA NACIONAL DE MIGRACIONES';
  if (upperName.includes('CONTRALORIA GENERAL')) return 'CONTRALORÍA GENERAL DE LA REPÚBLICA';
  if (upperName.includes('SENASA')) return 'SERVICIO NACIONAL DE SANIDAD AGRARIA - SENASA';
  if (upperName.includes('MIDIS') || upperName.includes('DESARROLLO E INCLUSION SOCIAL')) return 'MINISTERIO DE DESARROLLO E INCLUSIÓN SOCIAL - MIDIS';
  if (upperName === 'MTC' || upperName.includes('MINISTERIO DE TRANSPORTES')) return 'MINISTERIO DE TRANSPORTES Y COMUNICACIONES - MTC';
  if (upperName === 'MEF' || upperName.includes('MINISTERIO DE ECONOMIA Y FINANZAS')) return 'MINISTERIO DE ECONOMÍA Y FINANZAS - MEF';
  if (upperName.includes('SEGURO INTEGRAL DE SALUD') || /\bSIS\b/.test(upperName)) return 'SEGURO INTEGRAL DE SALUD - SIS';
  if (upperName.includes('DEFENSORIA DEL PUEBLO')) return 'DEFENSORÍA DEL PUEBLO';
  if (upperName.includes('BANCO DE LA NACION')) return 'BANCO DE LA NACIÓN';

  return rawName;
}

export function resolveOrganizationSlug(canonicalKey: string, shortName?: string): string {
  if (CANONICAL_SHORT_SLUGS[canonicalKey]) {
    return CANONICAL_SHORT_SLUGS[canonicalKey];
  }
  const base = makeSlug(canonicalKey);
  if (base.length <= 56) return base;
  return makeSlug(shortName || canonicalKey).slice(0, 56).replace(/-+$/, '');
}

/**
 * Slug único y consistente de una entidad a partir de su nombre crudo.
 * Debe usarse en TODOS los enlaces internos a /entidad/[slug] para evitar 404.
 */
export function resolveEntitySlug(rawEntityName: string): string {
  const rawName = (rawEntityName || 'Estado Peruano').trim();
  const canonicalKey = resolveCanonicalOrganizationKey(rawName);
  const meta = KNOWN_ORGANIZATIONS_METADATA[canonicalKey] || KNOWN_ORGANIZATIONS_METADATA[rawName];
  const shortName = meta?.shortName || inferShortName(canonicalKey);
  return resolveOrganizationSlug(canonicalKey, shortName);
}

let cachedOrganizations: OrganizationItem[] | null = null;
let lastCacheTimestamp = 0;

export async function getOrganizations(): Promise<OrganizationItem[]> {
  if (cachedOrganizations && Date.now() - lastCacheTimestamp < 1000 * 60 * 15) {
    return cachedOrganizations;
  }

  const jobs = await getJobPostings();
  const todayLima = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
  const activeJobs = jobs.filter(
    (j) => j.status === 'Vigente' && (!j.end_date || j.end_date >= todayLima)
  );

  const orgsMap = new Map<string, {
    name: string;
    shortName: string;
    slug: string;
    logo?: string;
    category: OrganizationCategory;
    officialUrl?: string;
    jobCount: number;
    vacanciesCount: number;
    regions: Set<string>;
    sectors: Set<string>;
    featured: boolean;
  }>();

  for (const job of activeJobs) {
    const rawName = (job.entity_name || 'Estado Peruano').trim();
    const canonicalKey = resolveCanonicalOrganizationKey(rawName);

    const meta = KNOWN_ORGANIZATIONS_METADATA[canonicalKey] || KNOWN_ORGANIZATIONS_METADATA[rawName];
    const shortName = meta?.shortName || inferShortName(canonicalKey);
    const category = meta?.category || inferCategory(canonicalKey.toUpperCase());
    const slug = resolveOrganizationSlug(canonicalKey, shortName);

    const existing = orgsMap.get(slug);

    if (!existing) {
      const logo = meta?.logo || job.entity_logo;

      orgsMap.set(slug, {
        name: canonicalKey,
        shortName,
        slug,
        logo,
        category,
        officialUrl: meta?.officialUrl || job.apply_url,
        jobCount: 1,
        vacanciesCount: job.vacancies_count || 1,
        regions: new Set(job.region ? [job.region] : []),
        sectors: new Set(job.sector_type ? [job.sector_type] : []),
        featured:
          !!job.featured ||
          Boolean(CANONICAL_SHORT_SLUGS[canonicalKey])
      });
    } else {
      existing.jobCount++;
      existing.vacanciesCount += (job.vacancies_count || 1);
      if (job.region) existing.regions.add(job.region);
      if (job.sector_type) existing.sectors.add(job.sector_type);
      if (!existing.logo && job.entity_logo) existing.logo = job.entity_logo;
      if (job.featured) existing.featured = true;
    }
  }

  const items: OrganizationItem[] = Array.from(orgsMap.values()).map(o => {
    return {
      id: `org-${o.slug}`,
      name: o.name,
      shortName: o.shortName,
      slug: o.slug,
      category: o.category,
      logo: o.logo,
      jobCount: o.jobCount,
      vacanciesCount: o.vacanciesCount,
      regions: Array.from(o.regions),
      sectors: Array.from(o.sectors),
      officialUrl: o.officialUrl,
      featured: o.featured
    };
  });

  // Ordenar: primero las destacadas con más convocatorias, luego por vacantes
  items.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (b.jobCount !== a.jobCount) return b.jobCount - a.jobCount;
    return b.vacanciesCount - a.vacanciesCount;
  });

  cachedOrganizations = items;
  lastCacheTimestamp = Date.now();
  return items;
}

export async function getOrganizationBySlug(slug: string): Promise<OrganizationItem | null> {
  const orgs = await getOrganizations();
  const normSlug = slug.toLowerCase().trim();
  const exact = orgs.find(o => o.slug === normSlug);
  if (exact) return exact;
  const partial = orgs.find(
    o => o.slug.includes(normSlug) || normSlug.includes(o.slug) || makeSlug(o.shortName) === normSlug
  );
  if (partial) return partial;

  // Respaldo: entidad con convocatorias históricas (vencidas) -> la página responde 200 (noindex) en lugar de 404
  const allJobs = await getJobPostings();
  const historic = allJobs.find((j) => j.entity_name && resolveEntitySlug(j.entity_name) === normSlug);
  if (historic) {
    const canonicalKey = resolveCanonicalOrganizationKey(historic.entity_name);
    const meta = KNOWN_ORGANIZATIONS_METADATA[canonicalKey] || KNOWN_ORGANIZATIONS_METADATA[historic.entity_name];
    return {
      id: `org-${normSlug}`,
      name: canonicalKey,
      shortName: meta?.shortName || inferShortName(canonicalKey),
      slug: normSlug,
      category: meta?.category || inferCategory(canonicalKey.toUpperCase()),
      logo: meta?.logo || historic.entity_logo,
      officialUrl: meta?.officialUrl || historic.apply_url,
      jobCount: 0,
      vacanciesCount: 0,
      regions: historic.region ? [historic.region] : [],
      sectors: historic.sector_type ? [historic.sector_type] : [],
      featured: false,
    };
  }

  // Respaldo para entidades emblemáticas del Estado (ej. ESSALUD, SUNAT, ONPE) si temporalmente tienen 0 plazas hoy
  for (const [canonicalKey, shortSlug] of Object.entries(CANONICAL_SHORT_SLUGS)) {
    if (shortSlug === normSlug) {
      const meta = KNOWN_ORGANIZATIONS_METADATA[canonicalKey];
      return {
        id: `org-${shortSlug}`,
        name: canonicalKey,
        shortName: meta?.shortName || shortSlug.toUpperCase().replace(/-/g, ' '),
        slug: shortSlug,
        category: meta?.category || inferCategory(canonicalKey.toUpperCase()),
        logo: meta?.logo,
        officialUrl: meta?.officialUrl,
        jobCount: 0,
        vacanciesCount: 0,
        regions: ['Nacional'],
        sectors: ['CAS 1057'],
        featured: true,
      };
    }
  }
  return null;
}

export async function getJobsByOrganizationSlug(slug: string): Promise<{
  organization: OrganizationItem | null;
  jobs: JobPosting[];
}> {
  const organization = await getOrganizationBySlug(slug);
  if (!organization) {
    return { organization: null, jobs: [] };
  }
  const allJobs = await getJobPostings();
  const todayLima = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
  const matched = allJobs.filter((job) => {
    if (job.status !== 'Vigente') return false;
    if (job.end_date && job.end_date < todayLima) return false;
    const canonicalKey = resolveCanonicalOrganizationKey(job.entity_name || '');
    const meta = KNOWN_ORGANIZATIONS_METADATA[canonicalKey] || KNOWN_ORGANIZATIONS_METADATA[job.entity_name || ''];
    const shortName = meta?.shortName || inferShortName(canonicalKey);
    const jobOrgSlug = resolveOrganizationSlug(canonicalKey, shortName);
    return jobOrgSlug === organization.slug;
  });

  matched.sort((a, b) => (a.end_date || '9999').localeCompare(b.end_date || '9999'));
  return { organization, jobs: matched };
}
