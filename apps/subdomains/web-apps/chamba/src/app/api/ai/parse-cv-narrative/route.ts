import { NextResponse } from 'next/server';
import type {
  AcademicDegree,
  CourseItem,
  CvData,
  CvTemplateId,
  EducationItem,
  ExperienceItem,
  LanguageItem,
} from '@/components/cv/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Simple in-memory IP rate limit (20 requests per hour per IP)
const RATE_LIMIT_MAP: Map<string, number[]> =
  (globalThis as unknown as { __CV_NARRATIVE_RL__?: Map<string, number[]> }).__CV_NARRATIVE_RL__ ||
  new Map();
(globalThis as unknown as { __CV_NARRATIVE_RL__?: Map<string, number[]> }).__CV_NARRATIVE_RL__ =
  RATE_LIMIT_MAP;

const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = (RATE_LIMIT_MAP.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    RATE_LIMIT_MAP.set(ip, prev);
    return false;
  }
  prev.push(now);
  RATE_LIMIT_MAP.set(ip, prev);
  if (RATE_LIMIT_MAP.size > 2000) {
    for (const [key, list] of RATE_LIMIT_MAP.entries()) {
      const alive = list.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (alive.length === 0) RATE_LIMIT_MAP.delete(key);
      else RATE_LIMIT_MAP.set(key, alive);
    }
  }
  return true;
}

const VALID_DEGREES: AcademicDegree[] = [
  'SECUNDARIA COMPLETA',
  'TÉCNICO EGRESADO',
  'TÉCNICO TITULADO',
  'EGRESADO UNIVERSITARIO',
  'BACHILLER',
  'TITULADO Y COLEGIADO',
  'MAESTRÍA',
  'DOCTORADO',
];

const VALID_LANG_LEVELS: LanguageItem['level'][] = [
  'Básico',
  'Intermedio',
  'Avanzado',
  'Nativo',
  'Bilingüe',
];

const PERU_CITIES = [
  'Lima', 'Callao', 'Arequipa', 'Cusco', 'Trujillo', 'La Libertad', 'Piura', 'Chiclayo',
  'Lambayeque', 'Huancayo', 'Junín', 'Puno', 'Juliaca', 'Tacna', 'Ica', 'Cajamarca',
  'Ayacucho', 'Huánuco', 'Iquitos', 'Loreto', 'Chimbote', 'Áncash', 'Huaraz', 'Tarapoto',
  'San Martín', 'Moyobamba', 'Pucallpa', 'Ucayali', 'Tumbes', 'Moquegua', 'Abancay',
  'Apurímac', 'Andahuaylas', 'Huancavelica', 'Pasco', 'Chachapoyas', 'Amazonas',
  'Puerto Maldonado', 'Madre de Dios',
];

const KNOWN_SKILLS: { label: string; patterns: RegExp[] }[] = [
  { label: 'SIAF-RP', patterns: [/\bsiaf\b/i] },
  { label: 'SIGA MEF', patterns: [/\bsiga\b/i] },
  { label: 'SEACE', patterns: [/\bseace\b/i] },
  { label: 'Contrataciones del Estado (OSCE)', patterns: [/\bosce\b|\boece\b|contrataciones del estado|ley\s*30225/i] },
  { label: 'Gestión Pública', patterns: [/gesti[oó]n p[uú]blica/i] },
  { label: 'Derecho Administrativo', patterns: [/derecho administrativo|ley\s*27444/i] },
  { label: 'Presupuesto Público', patterns: [/presupuesto p[uú]blico|presupuesto/i] },
  { label: 'Tesorería', patterns: [/tesorer[ií]a/i] },
  { label: 'Contabilidad Gubernamental', patterns: [/contabilidad gubernamental|estados financieros|tributaci[oó]n|sunat/i] },
  { label: 'Recursos Humanos / SERVIR', patterns: [/recursos humanos|\brr\.?hh\.?\b|\bservir\b|planillas/i] },
  { label: 'Logística y Abastecimiento', patterns: [/log[ií]stica|abastecimiento|almac[eé]n/i] },
  { label: 'Trámite Documentario', patterns: [/tr[aá]mite documentario|mesa de partes|archivo/i] },
  { label: 'Atención al Ciudadano', patterns: [/atenci[oó]n al ciudadano|atenci[oó]n al cliente|servicio al cliente/i] },
  { label: 'Excel Avanzado', patterns: [/excel avanzado|tablas din[aá]micas|macros/i] },
  { label: 'Microsoft Excel', patterns: [/\bexcel\b/i] },
  { label: 'Ofimática (Microsoft Office)', patterns: [/ofim[aá]tica|microsoft office|word y excel/i] },
  { label: 'Power BI', patterns: [/power\s*bi/i] },
  { label: 'SQL / Bases de Datos', patterns: [/\bsql\b|postgresql|mysql|sql server|oracle|base[s]? de datos/i] },
  { label: 'Python', patterns: [/\bpython\b/i] },
  { label: 'JavaScript / TypeScript', patterns: [/javascript|typescript/i] },
  { label: 'React / Next.js', patterns: [/\breact\b|next\.?js/i] },
  { label: 'Node.js', patterns: [/node\.?js/i] },
  { label: 'Java', patterns: [/\bjava\b(?!script)/i] },
  { label: 'PHP / Laravel', patterns: [/\bphp\b|laravel/i] },
  { label: 'Soporte Técnico TI', patterns: [/soporte t[eé]cnico|help\s*desk|mantenimiento de equipos/i] },
  { label: 'Redes y Telecomunicaciones', patterns: [/redes|telecomunicaciones|cisco|mikrotik|cableado/i] },
  { label: 'Ciberseguridad', patterns: [/ciberseguridad|seguridad inform[aá]tica|iso\s*27001/i] },
  { label: 'Cloud (AWS / Azure / GCP)', patterns: [/\baws\b|azure|google cloud|\bgcp\b|cloud/i] },
  { label: 'AutoCAD', patterns: [/autocad/i] },
  { label: 'Civil 3D / S10', patterns: [/civil\s*3d|\bs10\b|metrados|expediente t[eé]cnico/i] },
  { label: 'BIM / Revit', patterns: [/\bbim\b|revit/i] },
  { label: 'ArcGIS / QGIS', patterns: [/arcgis|qgis|sig\b/i] },
  { label: 'SAP', patterns: [/\bsap\b/i] },
  { label: 'Seguridad y Salud en el Trabajo (SST)', patterns: [/\bsst\b|ssoma|seguridad y salud|ley\s*29783/i] },
  { label: 'Marketing Digital', patterns: [/marketing digital|redes sociales|google ads|meta ads|seo\b/i] },
  { label: 'Diseño Gráfico', patterns: [/dise[nñ]o gr[aá]fico|photoshop|illustrator|figma|canva/i] },
  { label: 'Liderazgo y Trabajo en Equipo', patterns: [/liderazgo|trabajo en equipo|coordinaci[oó]n de equipos/i] },
  { label: 'Licencia de Conducir Profesional', patterns: [/licencia\s*(?:de conducir\s*)?a[-\s]?(?:i|ii|iii)[a-c]?/i] },
  { label: 'Primeros Auxilios / Salud', patterns: [/primeros auxilios|triaje|historias cl[ií]nicas|vacunaci[oó]n/i] },
];

const TITLE_STOPWORDS = new Set([
  'ingeniero', 'ingeniera', 'licenciado', 'licenciada', 'bachiller', 'titulado', 'titulada',
  'egresado', 'egresada', 'tecnico', 'técnico', 'tecnica', 'técnica', 'abogado', 'abogada',
  'contador', 'contadora', 'administrador', 'administradora', 'medico', 'médico', 'enfermero',
  'enfermera', 'psicologo', 'psicólogo', 'arquitecto', 'arquitecta', 'economista', 'docente',
  'profesor', 'profesora', 'conductor', 'chofer', 'asistente', 'analista', 'especialista',
  'coordinador', 'estudiante', 'practicante', 'profesional', 'de', 'del', 'la', 'el', 'en',
  'un', 'una', 'muy', 'peruano', 'peruana',
]);

function normalizeSpokenNarrative(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  // Normalizar correos dictados por voz: "juan perez arroba gmail punto com"
  text = text.replace(
    /([a-zA-Z0-9._-]+(?:\s+[a-zA-Z0-9._-]+)?)\s+arroba\s+([a-zA-Z0-9-]+)\s+punto\s+(com|pe|org|net|edu(?:\s+punto\s+pe)?|gob(?:\s+punto\s+pe)?)/gi,
    (_m, user: string, domain: string, tld: string) => {
      const cleanUser = user.replace(/\s+/g, '.').toLowerCase();
      const cleanTld = tld.replace(/\s+punto\s+/gi, '.').toLowerCase();
      return `${cleanUser}@${domain.toLowerCase()}.${cleanTld}`;
    }
  );
  return text;
}

function toTitleCase(input: string): string {
  const lowers = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'en', 'con', 'para', 'por', 'a', 'al']);
  return input
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      if (word.length <= 4 && word === word.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(word)) {
        return word; // keep acronyms like MINEDU, SUNAT, SIAF, OSCE
      }
      const lower = word.toLowerCase();
      if (idx > 0 && lowers.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function cleanSnippet(str: string): string {
  return str
    .replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferDegreeFromText(text: string): AcademicDegree {
  const norm = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\bdoctorad|\bphd\b/.test(norm)) return 'DOCTORADO';
  if (/maestr|magister|posgrado|postgrado|\bmba\b/.test(norm)) return 'MAESTRÍA';
  if (/titulad|colegiad|licenciad|abogad|ingenier|contador|medic|enfermer|arquitect|psicolog|economist|obstetr/.test(norm)) {
    return 'TITULADO Y COLEGIADO';
  }
  if (/bachiller/.test(norm)) return 'BACHILLER';
  if (/tecnic.*titulad|profesional tecnic/.test(norm)) return 'TÉCNICO TITULADO';
  if (/tecnic|instituto|senati|tecsup|cibertec|idat|certus/.test(norm)) return 'TÉCNICO EGRESADO';
  if (/egresad/.test(norm)) return 'EGRESADO UNIVERSITARIO';
  if (/secundaria/.test(norm)) return 'SECUNDARIA COMPLETA';
  return 'BACHILLER';
}

function sanitizeDegree(val?: string): AcademicDegree {
  if (!val) return 'BACHILLER';
  const upper = val.toUpperCase().trim();
  const exact = VALID_DEGREES.find((d) => d === upper);
  if (exact) return exact;
  return inferDegreeFromText(val);
}

function sanitizeLanguageLevel(val?: string): LanguageItem['level'] {
  if (!val) return 'Intermedio';
  const norm = val.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (norm.includes('biling')) return 'Bilingüe';
  if (norm.includes('nativ') || norm.includes('materno')) return 'Nativo';
  if (norm.includes('avanz') || norm.includes('c1') || norm.includes('c2') || norm.includes('fluido')) return 'Avanzado';
  if (norm.includes('basic') || norm.includes('a1') || norm.includes('a2') || norm.includes('elemental')) return 'Básico';
  return 'Intermedio';
}

function buildTemplateSummary(
  templateId: CvTemplateId,
  params: {
    degree: AcademicDegree;
    career: string;
    yearsExp: number;
    entities: string[];
    skills: string[];
    city: string;
  }
): string {
  const { degree, career, yearsExp, entities, skills, city } = params;
  const careerLabel = career || 'profesional multidisciplinario';
  const expPhrase =
    yearsExp > 0
      ? `con más de ${yearsExp} ${yearsExp === 1 ? 'año' : 'años'} de experiencia`
      : 'con sólida formación y vocación de servicio';
  const entityPhrase =
    entities.length > 0 ? ` en instituciones como ${entities.slice(0, 2).join(' y ')}` : '';
  const skillsPhrase =
    skills.length > 0 ? ` Dominio comprobado en ${skills.slice(0, 4).join(', ')}.` : '';

  if (templateId === 'servir-cas') {
    const degreeText =
      degree === 'TITULADO Y COLEGIADO'
        ? 'Profesional titulado'
        : degree === 'BACHILLER'
        ? 'Bachiller'
        : degree === 'MAESTRÍA'
        ? 'Profesional con estudios de Maestría'
        : degree === 'TÉCNICO TITULADO' || degree === 'TÉCNICO EGRESADO'
        ? 'Profesional técnico'
        : 'Profesional';
    return `${degreeText} en ${careerLabel}, ${expPhrase} acreditada${entityPhrase}.${skillsPhrase} Orientado al cumplimiento de objetivos institucionales, normativa administrativa vigente y servicio eficiente al ciudadano${city ? ` en ${city}` : ''}.`;
  }

  if (templateId === 'tech-creative') {
    return `Especialista en ${careerLabel} ${expPhrase} diseñando e implementando soluciones modernas${entityPhrase}.${skillsPhrase} Enfoque ágil, mejora continua y resolución práctica de problemas de alto impacto.`;
  }

  if (templateId === 'minimal-ats') {
    return `${careerLabel} ${expPhrase}${entityPhrase}. Especializado en ejecución ordenada de procesos, cumplimiento de indicadores y trabajo colaborativo.${skillsPhrase}`;
  }

  // modern-executive
  return `Profesional en ${careerLabel} ${expPhrase} liderando procesos clave y aportando resultados medibles${entityPhrase}.${skillsPhrase} Alta capacidad analítica, comunicación efectiva y orientación a resultados.`;
}

function parseNarrativeHeuristically(rawNarrative: string, templateId: CvTemplateId): CvData {
  const text = normalizeSpokenNarrative(rawNarrative);
  const norm = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // 1. Personal: Full Name
  let fullName = '';
  const explicitNameMatch = text.match(
    /(?:me llamo|mi nombre(?:\s+completo)?\s+es|nombres?\s*(?:y\s*apellidos)?\s*[:=-])\s*([A-ZÁÉÍÓÚÑa-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑa-záéíóúñ]+){1,4})/i
  );
  if (explicitNameMatch?.[1]) {
    const candidate = explicitNameMatch[1]
      .split(/\b(?:tengo|vivo|resido|soy|mi|de|con|celular|tel[eé]fono|correo|dni|ruc|nací)\b/i)[0]
      .trim();
    if (candidate.split(/\s+/).length >= 2) {
      fullName = candidate.toUpperCase();
    }
  }
  if (!fullName) {
    const soyMatch = text.match(
      /\bsoy\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/
    );
    if (soyMatch?.[1]) {
      const firstWord = soyMatch[1].split(/\s+/)[0].toLowerCase();
      if (!TITLE_STOPWORDS.has(firstWord)) {
        fullName = soyMatch[1].toUpperCase();
      }
    }
  }
  if (!fullName) {
    // Check first line if looks like a CV header name
    const firstLine = text.split('\n')[0]?.trim() || '';
    if (
      firstLine.length >= 6 &&
      firstLine.length <= 55 &&
      /^[A-ZÁÉÍÓÚÑa-záéíóúñ\s]+$/.test(firstLine) &&
      firstLine.split(/\s+/).length >= 2 &&
      firstLine.split(/\s+/).length <= 5 &&
      !TITLE_STOPWORDS.has(firstLine.split(/\s+/)[0].toLowerCase())
    ) {
      fullName = firstLine.toUpperCase();
    }
  }

  // Email
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0].toLowerCase() : '';

  // DNI (8 digits) & RUC (11 digits starting with 10 or 20)
  const rucMatch = text.match(/(?:ruc\s*(?:n[°ºo.]?\s*)?[:=-]?\s*)?(\b(?:10|20)\d{9}\b)/i);
  const ruc = rucMatch ? rucMatch[1] : '';

  const dniMatch =
    text.match(/(?:dni|d\.n\.i\.?|documento)\s*(?:n[°ºo.]?\s*)?[:=-]?\s*(\d{8})\b/i) ||
    text.match(/\b(\d{8})\b/);
  const dni = dniMatch && (!ruc || !ruc.includes(dniMatch[1])) ? dniMatch[1] : '';

  // Phone (Peruvian mobile 9XX XXX XXX)
  const phoneMatch =
    text.match(/(?:\+?51[\s-]?)?(9\d{2}[\s.-]?\d{3}[\s.-]?\d{3})\b/) ||
    text.match(/(?:celular|tel[eé]fono|whatsapp|m[oó]vil)\s*[:=-]?\s*(\+?[\d\s-]{9,15})/i);
  let phone = '';
  if (phoneMatch?.[1]) {
    const digits = phoneMatch[1].replace(/\D/g, '');
    const core = digits.length === 11 && digits.startsWith('51') ? digits.slice(2) : digits;
    if (core.length === 9 && core.startsWith('9')) {
      phone = `+51 ${core.slice(0, 3)} ${core.slice(3, 6)} ${core.slice(6)}`;
    } else if (core.length >= 7) {
      phone = phoneMatch[1].trim();
    }
  }

  // City / Region
  let city = '';
  for (const c of PERU_CITIES) {
    const cNorm = c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (new RegExp(`\\b${cNorm}\\b`, 'i').test(norm)) {
      city = `${c}, Perú`;
      break;
    }
  }
  if (!city) {
    const cityMatch = text.match(/(?:vivo en|resido en|radico en|ciudad(?:\s+de)?|ubicaci[oó]n)\s*[:=-]?\s*([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,30})/i);
    if (cityMatch?.[1]) {
      city = `${toTitleCase(cleanSnippet(cityMatch[1].split(/[.,;\n]/)[0]))}, Perú`;
    }
  }

  // Address
  let address = '';
  const addrMatch = text.match(/(?:direcci[oó]n|domicilio)\s*[:=-]?\s*([^.\n]{6,70})/i);
  if (addrMatch?.[1]) {
    address = cleanSnippet(addrMatch[1]);
  }

  // Colegiatura
  let colegiatoria = '';
  const colMatch = text.match(
    /\b(CIP|CAL|CPC|CMP|CEP|CAP|CBP|CQFP|CPSP|COP|COFOPRI|colegiatura)\s*(?:N[°ºo.]?|#|:)?\s*(\d{3,7})\b/i
  );
  if (colMatch) {
    colegiatoria = `${colMatch[1].toUpperCase()} N° ${colMatch[2]} (Habilitado)`;
  } else if (/colegiad[oa]\s+y\s+habilitad[oa]|colegiatura\s+vigente/i.test(text)) {
    colegiatoria = 'Colegiado y Habilitado';
  }

  // LinkedIn & Website
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const linkedin = linkedinMatch ? linkedinMatch[0].replace(/^https?:\/\//i, '') : '';
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const website = githubMatch ? githubMatch[0].replace(/^https?:\/\//i, '') : '';

  // 2. Education Extraction
  const detectedDegree = inferDegreeFromText(text);
  let detectedCareer = '';
  const careerPatterns = [
    /(?:ingenier[oa]|ingenier[ií]a)\s+(?:de|en)\s+([a-záéíóúñA-ZÁÉÍÓÚÑ\s]{3,45}?)(?=\s+(?:en\s+la|de\s+la|por\s+la|con|titulad|bachiller|egresad|colegiad|y\s+tengo)|[.,;\n]|$)/i,
    /(?:bachiller|titulad[oa]|egresad[oa]|licenciad[oa]|t[eé]cnic[oa]|maestr[ií]a|doctorado)\s+(?:en|de)\s+([a-záéíóúñA-ZÁÉÍÓÚÑ\s]{3,45}?)(?=\s+(?:en\s+la|de\s+la|por\s+la|con|titulad|colegiad|y\s+tengo)|[.,;\n]|$)/i,
    /(?:carrera\s+(?:de|en)|estudi[eé])\s+([a-záéíóúñA-ZÁÉÍÓÚÑ\s]{3,45}?)(?=\s+(?:en\s+la|de\s+la|en\s+el|con)|[.,;\n]|$)/i,
    /\b(abogad[oa]|contador[a]?|m[eé]dic[oa]\s+cirujano|enfermer[ií]a|obstetricia|psicolog[ií]a|arquitectura|administraci[oó]n(?:\s+de\s+empresas)?|contabilidad|econom[ií]a|derecho|educaci[oó]n(?:\s+(?:inicial|primaria|secundaria))?|trabajo\s+social|comunicaci[oó]n\s+social|nutrici[oó]n|biolog[ií]a|conductor\s+profesional)\b/i,
  ];

  for (const pat of careerPatterns) {
    const m = text.match(pat);
    if (m) {
      const rawCareer = cleanSnippet(m[1] || m[0]);
      if (rawCareer.length >= 3) {
        if (/ingenier[oa]|ingenier[ií]a/i.test(m[0]) && !/^ingenier/i.test(rawCareer)) {
          detectedCareer = toTitleCase(`Ingeniería ${m[0].toLowerCase().includes(' en ') ? 'en' : 'de'} ${rawCareer}`);
        } else {
          detectedCareer = toTitleCase(rawCareer);
        }
        break;
      }
    }
  }

  let institution = '';
  const instMatch =
    text.match(
      /((?:Universidad|Instituto(?:\s+Superior(?:\s+Tecnol[oó]gico)?)?|Escuela\s+Superior)\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,55}?)(?=\s+(?:en\s+\d{4}|con|donde|trabaj|labor|tengo|actualmente|del\s+\d{4})|[.,;\n]|$)/i
    ) ||
    text.match(
      /\b(UNMSM|UNI|UNSA|UNSAAC|UNAJMA|UNT|UNP|UNCP|UNA\s+Puno|UNFV|UNAC|UNALM|UNPRG|UNHEVAL|UNSCH|UNSAAC|PUCP|UPC|UTP|UCV|USMP|ULIMA|UPN|UPCH|ESAN|SENATI|TECSUP|CIBERTEC|IDAT|CERTUS|ISIL)\b/
    );
  if (instMatch?.[1]) {
    institution = cleanSnippet(instMatch[1]);
  }

  const gradYearMatch = text.match(/(?:egres[eé]|titul[eé]|gradu[eé]|promoci[oó]n|año)\s*(?:en|el|de)?\s*(20[0-2]\d|199\d)/i);
  const education: EducationItem[] = [];
  if (detectedCareer || institution) {
    education.push({
      id: `edu-${Date.now()}-1`,
      degree: detectedDegree,
      carrera: detectedCareer || 'Formación Profesional',
      institution: institution || 'Institución Educativa Superior (Por completar)',
      year: gradYearMatch?.[1] || '',
      status: detectedDegree === 'TITULADO Y COLEGIADO' ? 'Titulado' : 'Concluido',
    });
  }

  // 3. Experience Extraction
  const experiences: ExperienceItem[] = [];
  const sentences = text
    .split(/(?<=[.!?\n])\s+|\s*;\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  let totalDetectedYears = 0;

  for (const sentence of sentences) {
    const isExpSentence =
      /(?:trabaj[eé]|labor[eé]|me desempe[nñ][eé]|fui\s+(?:analista|especialista|asistente|coordinador|jefe|t[eé]cnico|auxiliar|practicante|supervisor|gestor|docente|conductor|abogado|contador|enfermer|m[eé]dic|desarrollador|programador)|actualmente trabajo|experiencia\s+(?:en|como)|estuve\s+\d)/i.test(
        sentence
      );
    if (!isExpSentence) continue;

    // Entity
    let entity = '';
    const entMatch = sentence.match(
      /(?:en\s+(?:el|la|los|las)?\s*)((?:Ministerio\s+de\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,35}|Municipalidad\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,35}|Gobierno\s+Regional\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{2,30}|Hospital\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,30}|Red\s+de\s+Salud\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,30}|Corte\s+Superior\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,30}|Poder\s+Judicial|MINEDU|MINSA|SUNAT|ESSALUD|EsSalud|RENIEC|ONPE|INEI|SUNARP|SUNAFIL|INDECOPI|PRONABEC|MIDIS|MEF|MTC|SENASA|SUTRAN|OSCE|OECE|Fiscal[ií]a|Contralor[ií]a|BCP|Interbank|BBVA|Scotiabank|Banco\s+de\s+la\s+Naci[oó]n|SEDAPAL|Petroper[uú]|empresa\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{2,28})|[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑa-záéíóúñ0-9&.\s]{2,35}?)(?=\s+(?:como|donde|viendo|realizando|encargad|durante|por\s+\d|desde|del\s+\d|haciendo)|[.,;]|$)/i
    );
    if (entMatch?.[1]) {
      const candidate = cleanSnippet(entMatch[1]);
      if (candidate.length >= 2 && !/^\d+\s*a[nñ]os?/i.test(candidate) && !/^el\s+sector/i.test(candidate)) {
        entity = candidate;
      }
    }

    // Role
    let role = '';
    const roleMatch = sentence.match(
      /(?:como|cargo\s+de|puesto\s+de|fui|desempe[nñ][eé]\s+como)\s+([a-záéíóúñA-ZÁÉÍÓÚÑ\s/]{3,48}?)(?=\s+(?:en\s+|viendo|realizando|encargad|donde|durante|por\s+\d|desde|del\s+\d|haciendo|con\s+funciones)|[.,;]|$)/i
    );
    if (roleMatch?.[1]) {
      role = toTitleCase(cleanSnippet(roleMatch[1]));
    }

    // Period & years
    let period = '';
    let months = 12;
    const rangeMatch = sentence.match(/(20[0-2]\d)\s*(?:-|al|a|hasta)\s*(20[0-2]\d|actualidad|hoy|presente)/i);
    const durYearsMatch = sentence.match(/(\d{1,2})\s*a[nñ]os?(?:\s+y\s+(\d{1,2})\s*meses?)?/i);
    const durMonthsMatch = sentence.match(/(\d{1,2})\s*meses?/i);

    if (rangeMatch) {
      const startY = parseInt(rangeMatch[1], 10);
      const isCurrent = /actualidad|hoy|presente/i.test(rangeMatch[2]);
      const endY = isCurrent ? new Date().getFullYear() : parseInt(rangeMatch[2], 10);
      const diffY = Math.max(1, endY - startY);
      months = diffY * 12;
      totalDetectedYears += diffY;
      period = `${rangeMatch[1]} - ${isCurrent ? 'Actualidad' : rangeMatch[2]}`;
    } else if (durYearsMatch) {
      const yrs = parseInt(durYearsMatch[1], 10);
      const extraM = durYearsMatch[2] ? parseInt(durYearsMatch[2], 10) : 0;
      months = yrs * 12 + extraM;
      totalDetectedYears += yrs;
      period = `${yrs} ${yrs === 1 ? 'año' : 'años'}${extraM ? ` y ${extraM} meses` : ''}`;
    } else if (durMonthsMatch) {
      months = parseInt(durMonthsMatch[1], 10);
      period = `${months} meses`;
    } else if (/actualmente/i.test(sentence)) {
      period = 'Actualidad';
    }

    // Functions
    const functions: string[] = [];
    const fnMatch = sentence.match(
      /(?:viendo|realizando|encargad[oa]\s+de|funciones(?:\s+de)?|responsable\s+de|haciendo|apoyando\s+en|gestionando)\s+([^.;\n]{6,180})/i
    );
    if (fnMatch?.[1]) {
      const parts = fnMatch[1]
        .split(/,\s*|\s+y\s+(?=[a-záéíóúñ]{4,})/)
        .map((p) => cleanSnippet(p))
        .filter((p) => p.length >= 5);
      for (const p of parts.slice(0, 4)) {
        const cap = p.charAt(0).toUpperCase() + p.slice(1);
        functions.push(cap.endsWith('.') ? cap : `${cap}.`);
      }
    }

    if (entity || role) {
      experiences.push({
        id: `exp-${Date.now()}-${experiences.length + 1}`,
        entity: entity || 'Entidad / Empresa (Por completar)',
        role: role || (detectedCareer ? `Especialista en ${detectedCareer}` : 'Profesional / Analista'),
        period: period || 'Periodo por precisar',
        months,
        type: experiences.length < 2 ? 'Específica' : 'General',
        functions:
          functions.length > 0
            ? functions
            : [
                templateId === 'servir-cas'
                  ? 'Ejecución de actividades técnicas y administrativas vinculadas al área asignada.'
                  : 'Gestión de procesos clave, seguimiento de indicadores y atención de requerimientos.',
              ],
      });
    }
  }

  // Fallback years count from general statement like "tengo 4 años de experiencia"
  if (totalDetectedYears === 0) {
    const genYears = norm.match(/(\d{1,2})\s*anos?\s*(?:de\s*)?experiencia/);
    if (genYears?.[1]) {
      totalDetectedYears = Math.min(35, parseInt(genYears[1], 10));
    }
  }

  // 4. Courses / Diplomados Extraction
  const courses: CourseItem[] = [];
  const courseRegex =
    /(?:diplomado|curso|especializaci[oó]n|taller|certificaci[oó]n|programa\s+de\s+especializaci[oó]n)\s+(?:en|de)\s+([^.,;\n]{4,75})/gi;
  let cMatch: RegExpExecArray | null;
  while ((cMatch = courseRegex.exec(text)) !== null && courses.length < 6) {
    const rawPhrase = cleanSnippet(cMatch[0]);
    const hoursMatch = rawPhrase.match(/(\d{2,4})\s*(?:horas?|hrs?\.?)/i);
    const yearMatch = rawPhrase.match(/\b(20[1-2]\d)\b/);
    const cleanTitle = cleanSnippet(
      rawPhrase
        .replace(/(?:de\s+)?\d{2,4}\s*(?:horas?|hrs?\.?)(?:\s+lectivas)?/i, '')
        .replace(/(?:en\s+el\s+a[nñ]o\s+)?\b20[1-2]\d\b/i, '')
    );

    if (cleanTitle.length >= 6) {
      courses.push({
        id: `course-${Date.now()}-${courses.length + 1}`,
        title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
        inst: /\bosce\b|\boece\b/i.test(rawPhrase)
          ? 'OSCE / Escuela de Gestión Pública'
          : /\bservir\b|\benap\b/i.test(rawPhrase)
          ? 'ENAP - SERVIR'
          : 'Institución Certificadora',
        hours: hoursMatch ? `${hoursMatch[1]} horas lectivas` : '90 horas lectivas',
        year: yearMatch ? yearMatch[1] : String(new Date().getFullYear()),
      });
    }
  }

  // 5. Skills Extraction (deduplicando subcadenas redundantes ej. SIAF vs SIAF-RP o Excel vs Excel Avanzado)
  const rawSkillsList: string[] = [];
  for (const sk of KNOWN_SKILLS) {
    if (sk.patterns.some((p) => p.test(text))) {
      rawSkillsList.push(sk.label);
    }
  }
  const explicitSkillsMatch = text.match(/(?:manejo(?:\s+de)?|conocimientos?\s+(?:en|de)|habilidades?\s*[:=-])\s*([^.\n]{4,120})/i);
  if (explicitSkillsMatch?.[1]) {
    const extras = explicitSkillsMatch[1]
      .split(/,\s*|\s+y\s+/)
      .map((s) => cleanSnippet(s))
      .filter((s) => s.length >= 2 && s.length <= 32 && !/ingl[eé]s|quechua|portugu[eé]s|franc[eé]s/i.test(s));
    for (const ex of extras.slice(0, 6)) {
      rawSkillsList.push(toTitleCase(ex));
    }
  }
  const normSkill = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const skills: string[] = [];
  for (const candidate of rawSkillsList) {
    const nc = normSkill(candidate);
    if (!nc) continue;
    // Si ya tenemos "Excel Avanzado", omitir "Microsoft Excel" genérico
    if (nc === 'microsoft excel' && skills.some((s) => normSkill(s).includes('excel avanzado'))) continue;
    const isDuplicate = skills.some((existing) => {
      const ne = normSkill(existing);
      return ne === nc || (nc.length <= 12 && ne.includes(nc)) || (ne.length <= 12 && nc.includes(ne));
    });
    if (!isDuplicate) skills.push(candidate);
    if (skills.length >= 12) break;
  }

  // 6. Languages Extraction
  const languages: LanguageItem[] = [];
  const langDefs = [
    { name: 'Español', regex: /\bespa[nñ]ol\b/i },
    { name: 'Inglés', regex: /\bingl[eé]s\b/i },
    { name: 'Quechua', regex: /\bquechua\b/i },
    { name: 'Portugués', regex: /\bportugu[eé]s\b/i },
    { name: 'Francés', regex: /\bfranc[eé]s\b/i },
    { name: 'Aymara', regex: /\baymara\b/i },
    { name: 'Italiano', regex: /\bitaliano\b/i },
  ];
  for (const def of langDefs) {
    const idx = text.search(def.regex);
    if (idx !== -1) {
      const windowStr = text.slice(Math.max(0, idx - 15), Math.min(text.length, idx + 40));
      const level = def.name === 'Español' ? 'Nativo' : sanitizeLanguageLevel(windowStr);
      languages.push({
        id: `lang-${Date.now()}-${languages.length + 1}`,
        name: def.name,
        level,
      });
    }
  }
  if (!languages.some((l) => l.name === 'Español')) {
    languages.unshift({ id: `lang-${Date.now()}-es`, name: 'Español', level: 'Nativo' });
  }

  // 7. Headline & Template-tailored Profile Summary
  const headlineParts = [
    detectedCareer || (experiences[0]?.role ?? ''),
    skills[0] ? `Especialista en ${skills[0]}` : '',
  ].filter(Boolean);
  const headline = headlineParts.join(' | ');

  const profileSummary = buildTemplateSummary(templateId, {
    degree: detectedDegree,
    career: detectedCareer,
    yearsExp: totalDetectedYears,
    entities: experiences.map((e) => e.entity).filter((e) => !e.includes('Por completar')),
    skills,
    city: city.replace(/,\s*Perú$/i, ''),
  });

  return {
    personal: {
      fullName,
      headline,
      dni,
      ruc,
      phone,
      email,
      address,
      city,
      colegiatoria,
      linkedin,
      website,
      photoUrl: '',
    },
    profileSummary,
    education,
    courses,
    experiences,
    skills,
    languages,
    swornStatementAccepted: true,
  };
}

function sanitizeAiCvData(raw: Record<string, unknown>, fallback: CvData): CvData {
  const p = (raw.personal && typeof raw.personal === 'object'
    ? (raw.personal as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const str = (v: unknown, fb = ''): string =>
    typeof v === 'string' && v.trim() ? v.trim() : fb;

  const rawEdu = Array.isArray(raw.education) ? raw.education : [];
  const education: EducationItem[] = rawEdu
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 6)
    .map((item, idx) => ({
      id: `edu-ai-${Date.now()}-${idx + 1}`,
      degree: sanitizeDegree(typeof item.degree === 'string' ? item.degree : undefined),
      carrera: str(item.carrera),
      institution: str(item.institution),
      year: str(item.year),
      status: str(item.status, 'Concluido'),
    }))
    .filter((e) => e.carrera || e.institution);

  const rawExp = Array.isArray(raw.experiences) ? raw.experiences : [];
  const experiences: ExperienceItem[] = rawExp
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 10)
    .map((item, idx) => ({
      id: `exp-ai-${Date.now()}-${idx + 1}`,
      entity: str(item.entity),
      role: str(item.role),
      period: str(item.period),
      months: typeof item.months === 'number' && Number.isFinite(item.months) ? item.months : undefined,
      type: (item.type === 'General' ? 'General' : 'Específica') as ExperienceItem['type'],
      functions: Array.isArray(item.functions)
        ? item.functions
            .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
            .map((f) => f.trim())
            .slice(0, 6)
        : [],
    }))
    .filter((e) => e.entity || e.role);

  const rawCourses = Array.isArray(raw.courses) ? raw.courses : [];
  const courses: CourseItem[] = rawCourses
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 10)
    .map((item, idx) => ({
      id: `course-ai-${Date.now()}-${idx + 1}`,
      title: str(item.title),
      inst: str(item.inst),
      hours: str(item.hours, '90 horas lectivas'),
      year: str(item.year),
    }))
    .filter((c) => c.title);

  const rawSkills = Array.isArray(raw.skills)
    ? raw.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim())
    : [];

  const rawLangs = Array.isArray(raw.languages) ? raw.languages : [];
  const languages: LanguageItem[] = rawLangs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 6)
    .map((item, idx) => ({
      id: `lang-ai-${Date.now()}-${idx + 1}`,
      name: str(item.name),
      level: sanitizeLanguageLevel(typeof item.level === 'string' ? item.level : undefined),
    }))
    .filter((l) => l.name);

  return {
    personal: {
      fullName: str(p.fullName, fallback.personal.fullName).toUpperCase(),
      headline: str(p.headline, fallback.personal.headline),
      dni: str(p.dni, fallback.personal.dni),
      ruc: str(p.ruc, fallback.personal.ruc),
      phone: str(p.phone, fallback.personal.phone),
      email: str(p.email, fallback.personal.email),
      address: str(p.address, fallback.personal.address),
      city: str(p.city, fallback.personal.city),
      colegiatoria: str(p.colegiatoria, fallback.personal.colegiatoria),
      linkedin: str(p.linkedin, fallback.personal.linkedin),
      website: str(p.website, fallback.personal.website),
      photoUrl: '',
    },
    profileSummary: str(raw.profileSummary, fallback.profileSummary),
    education: education.length > 0 ? education : fallback.education,
    courses: courses.length > 0 ? courses : fallback.courses,
    experiences: experiences.length > 0 ? experiences : fallback.experiences,
    skills: rawSkills.length > 0 ? Array.from(new Set(rawSkills)).slice(0, 12) : fallback.skills,
    languages: languages.length > 0 ? languages : fallback.languages,
    swornStatementAccepted: true,
  };
}

async function tryGeminiParse(
  narrative: string,
  templateId: CvTemplateId,
  fallback: CvData
): Promise<CvData | null> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) return null;

  const templateGuidance: Record<CvTemplateId, string> = {
    'servir-cas':
      'Plantilla OFICIAL SERVIR / CAS (Estado peruano): redacta con estilo formal administrativo peruano, clasifica cada experiencia en "Específica" o "General", usa verbos formales en funciones y redacta un perfil orientado a gestión pública y cumplimiento normativo.',
    'modern-executive':
      'Plantilla MODERNO EJECUTIVO (2 columnas): redacta un titular y perfil ejecutivo sólido enfocado en liderazgo, impacto y logros medibles.',
    'minimal-ats':
      'Plantilla HARVARD ATS: usa verbos de acción concisos, palabras clave exactas para filtros ATS y viñetas directas orientadas a resultados.',
    'tech-creative':
      'Plantilla TECH & CONTEMPORÁNEO: resalta el stack tecnológico, herramientas, metodologías y un titular digital moderno.',
  };

  const prompt = `Eres un redactor experto en currículums y convocatorias laborales del Perú.
Convierte el siguiente texto libre o dictado por voz de un postulante en un objeto JSON estructurado para llenar su CV.

REGLAS ESTRICTAS:
1. ${templateGuidance[templateId]}
2. NUNCA inventes datos sensibles que el usuario no mencionó (si no dijo DNI, RUC, teléfono, correo, dirección, colegiatura o LinkedIn, déjalos como string vacío "").
3. Mejora la redacción profesional del "profileSummary", "headline" y las viñetas "functions" sin inventar empleos ni títulos falsos.
4. En "degree" usa solo uno de: ${VALID_DEGREES.join(', ')}.
5. En "languages[].level" usa solo uno de: ${VALID_LANG_LEVELS.join(', ')}.
6. En "experiences[].type" usa solo "Específica" o "General".
7. Devuelve EXCLUSIVAMENTE JSON válido con esta forma exacta:
{
  "personal": { "fullName": "", "headline": "", "dni": "", "ruc": "", "phone": "", "email": "", "address": "", "city": "", "colegiatoria": "", "linkedin": "", "website": "" },
  "profileSummary": "",
  "education": [{ "degree": "", "carrera": "", "institution": "", "year": "", "status": "" }],
  "courses": [{ "title": "", "inst": "", "hours": "", "year": "" }],
  "experiences": [{ "entity": "", "role": "", "period": "", "months": 12, "type": "Específica", "functions": [""] }],
  "skills": [""],
  "languages": [{ "name": "", "level": "Intermedio" }]
}

TEXTO DEL POSTULANTE:
"""
${narrative.slice(0, 12000)}
"""`;

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(14000),
        }
      );

      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      return sanitizeAiCvData(parsed, fallback);
    } catch (err) {
      console.warn(`[parse-cv-narrative] Gemini (${model}) fallback:`, err);
    }
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Has realizado varias generaciones seguidas. Espera unos minutos antes de volver a intentarlo.',
        },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      narrative?: string;
      templateId?: CvTemplateId;
    };

    const narrative = typeof body.narrative === 'string' ? body.narrative.trim() : '';
    const templateId: CvTemplateId =
      body.templateId &&
      ['servir-cas', 'modern-executive', 'minimal-ats', 'tech-creative'].includes(body.templateId)
        ? body.templateId
        : 'servir-cas';

    if (narrative.length < 20) {
      return NextResponse.json(
        {
          success: false,
          error: 'Dicta o escribe un poco más de detalle (al menos tu nombre o carrera y experiencia).',
        },
        { status: 400 }
      );
    }

    const cappedNarrative = narrative.slice(0, 15000);
    const localParsed = parseNarrativeHeuristically(cappedNarrative, templateId);
    const aiParsed = await tryGeminiParse(cappedNarrative, templateId, localParsed);

    const finalData = aiParsed || localParsed;
    const engine = aiParsed ? 'gemini' : 'smart-local';

    return NextResponse.json({
      success: true,
      engine,
      cvData: finalData,
      summary: {
        hasName: Boolean(finalData.personal.fullName),
        hasContact: Boolean(finalData.personal.phone || finalData.personal.email),
        educationCount: finalData.education.length,
        experienceCount: finalData.experiences.length,
        courseCount: finalData.courses.length,
        skillsCount: finalData.skills.length,
        languagesCount: finalData.languages.length,
      },
    });
  } catch (err: unknown) {
    console.error('Error in /api/ai/parse-cv-narrative:', err);
    return NextResponse.json(
      {
        success: false,
        error: 'No se pudo procesar tu dictado en este momento. Intenta de nuevo.',
      },
      { status: 500 }
    );
  }
}
