'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  UserCheck,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Building2,
  RotateCcw,
  ArrowRight,
  Shuffle,
  Sparkles,
  Lightbulb,
} from 'lucide-react';

interface QuestionTemplate {
  id: string;
  entity: string;
  role: string;
  difficulty: 'Estándar' | 'Avanzada';
  question: string;
  evaluationCriteria: string[];
  idealLegalPoints: string[];
  matchKeywords: string[];
  sampleModelAnswer: string;
}

interface EntityMeta {
  id: string;
  label: string;
  role: string;
}

const ENTITIES: EntityMeta[] = [
  { id: 'SUNAT', label: 'SUNAT', role: 'TI, Tributación & Aduanas' },
  { id: 'MINEDU', label: 'MINEDU / UGEL', role: 'Gestión Pública & Educación' },
  { id: 'Poder Judicial', label: 'Poder Judicial', role: 'Derecho & Asesoría Legal' },
  { id: 'EsSalud', label: 'EsSalud / MINSA', role: 'Salud & Gestión Asistencial' },
  { id: 'Contraloría / MEF', label: 'Contraloría / MEF', role: 'Control, SIAF & Contrataciones' },
  { id: 'Municipalidades', label: 'GORE / Munis', role: 'Gestión Local & Invierte.pe' },
  { id: 'Ministerio Público', label: 'Min. Público', role: 'Fiscalía & Gestión Documental' },
  { id: 'SERVIR', label: 'SERVIR (General)', role: 'Ética, STAR & Transversal CAS' },
];

const QUESTION_BANK: QuestionTemplate[] = [
  // ==================== SUNAT ====================
  {
    id: 'sunat-1',
    entity: 'SUNAT',
    role: 'Sistemas & Tecnología de la Información',
    difficulty: 'Avanzada',
    question: 'Si se detecta una vulnerabilidad o caída del servicio en el portal de comprobantes electrónicos en pleno cierre mensual de contribuyentes, ¿cuál es el protocolo inmediato de contingencia e interoperabilidad que aplicaría siguiendo los lineamientos de la Secretaría de Gobierno y Transformación Digital (PCM)?',
    evaluationCriteria: ['Priorización del servicio al contribuyente', 'Gestión de incidentes cibernéticos (ISO 27001)', 'Comunicación oportuna y trazabilidad'],
    idealLegalPoints: ['Decreto Legislativo N° 1412 (Ley de Gobierno Digital)', 'Marco Nacional de Seguridad Digital (PCM)'],
    matchKeywords: ['contingencia', 'incidente', 'iso', '1412', 'disponibilidad', 'respaldo', 'contribuyente', 'comunicado', 'seguridad', 'pcm'],
    sampleModelAnswer: 'En primer lugar, activaría de inmediato el protocolo de respuesta ante incidentes conforme al D.L. N° 1412 (Ley de Gobierno Digital) y la ISO 27001. Habilitaría la infraestructura de alta disponibilidad y respaldo para restablecer la emisión de comprobantes electrónicos, notificando en paralelo a la Jefatura de TI y emitiendo un comunicado oficial para tranquilidad y trazabilidad del contribuyente.',
  },
  {
    id: 'sunat-2',
    entity: 'SUNAT',
    role: 'Orientación y Fiscalización Tributaria',
    difficulty: 'Estándar',
    question: 'Un microempresario llega molesto a ventanilla porque le notificaron una multa por declaración extemporánea que asegura desconocer. ¿Cómo maneja la atención asegurando el debido procedimiento y el régimen de gradualidad?',
    evaluationCriteria: ['Empatía y control emocional ante usuario molesto', 'Verificación en Buzón Electrónico SOL', 'Orientación sobre Régimen de Gradualidad'],
    idealLegalPoints: ['TUO del Código Tributario (D.S. N° 133-2013-EF)', 'Resolución de Superintendencia sobre Régimen de Gradualidad'],
    matchKeywords: ['gradualidad', 'buzon', 'sol', 'notificacion', 'codigo tributario', 'empatia', 'subsanacion', 'multa', 'contribuyente'],
    sampleModelAnswer: 'Mantendría una actitud serena y empática, verificando primero en el sistema el acuse de notificación en su Buzón Electrónico SOL conforme al Código Tributario. Luego le explicaría con lenguaje sencillo las rebajas vigentes del Régimen de Gradualidad (hasta 90% o 95% si subsana voluntariamente o dentro del plazo), acompañándolo paso a paso para regularizar su declaración sin generar mayor perjuicio.',
  },
  {
    id: 'sunat-3',
    entity: 'SUNAT',
    role: 'Aduanas y Comercio Exterior',
    difficulty: 'Avanzada',
    question: 'Durante el aforo físico de una mercancía declarada en canal rojo, detecta discrepancias en el valor FOB y posible subvaluación. ¿Qué acciones toma conforme a la Ley General de Aduanas?',
    evaluationCriteria: ['Registro documentado de la duda razonable', 'Imparcialidad y cadena de evidencia', 'Cumplimiento de plazos de despacho'],
    idealLegalPoints: ['Decreto Legislativo N° 1053 (Ley General de Aduanas)', 'Acuerdo de Valoración de la OMC'],
    matchKeywords: ['duda razonable', 'aforo', '1053', 'valoracion', 'omc', 'notificacion', 'acta', 'subvaluacion', 'importador'],
    sampleModelAnswer: 'Levantaría el acta de reconocimiento físico detallando objetivamente las características halladas y notificaría la Duda Razonable al importador conforme al D.L. N° 1053 (Ley General de Aduanas) y el Acuerdo de Valoración de la OMC. Otorgaría el plazo legal para presentar sustentos comerciales o constituir garantía, asegurando trazabilidad y cero arbitrariedad.',
  },
  {
    id: 'sunat-4',
    entity: 'SUNAT',
    role: 'Analítica de Datos y Recaudación',
    difficulty: 'Estándar',
    question: '¿Cómo diseñaría un tablero de alertas tempranas para detectar inconsistencias entre comprobantes electrónicos emitidos y declaraciones mensuales de IGV sin vulnerar la reserva tributaria?',
    evaluationCriteria: ['Protección estricta de la reserva tributaria', 'Cruces automatizados con indicadores de riesgo', 'Calidad y trazabilidad de datos'],
    idealLegalPoints: ['Artículo 85 del Código Tributario (Reserva Tributaria)', 'Ley N° 29733 (Protección de Datos Personales)'],
    matchKeywords: ['reserva tributaria', '85', '29733', 'igv', 'cruce', 'riesgo', 'datos', 'acceso', 'auditoria', 'inconsistencia'],
    sampleModelAnswer: 'Aplicaría controles de acceso por roles y anonimización estricta respetando el Art. 85 del Código Tributario sobre Reserva Tributaria y la Ley N° 29733. El tablero cruzaría montos facturados en SEE contra PDT 621 para generar alertas porcentuales priorizadas por brecha fiscal, registrando logs de auditoría en cada consulta.',
  },

  // ==================== MINEDU / UGEL ====================
  {
    id: 'minedu-1',
    entity: 'MINEDU',
    role: 'Administración & Gestión Pública',
    difficulty: 'Avanzada',
    question: '¿De qué manera garantizaría que la asignación presupuestaria para el mantenimiento de locales escolares cumpla con los principios de eficiencia y transparencia exigidos por el Sistema Nacional de Presupuesto Público?',
    evaluationCriteria: ['Cumplimiento de metas físicas y financieras', 'Mecanismos de control interno y rendición de cuentas', 'Uso del aplicativo Mi Mantenimiento'],
    idealLegalPoints: ['Decreto Legislativo N° 1440 (Sistema Nacional de Presupuesto)', 'Directivas de PRONIED / MINEDU'],
    matchKeywords: ['1440', 'presupuesto', 'pronied', 'mantenimiento', 'rendicion', 'metas', 'transparencia', 'comite', 'control'],
    sampleModelAnswer: 'Aplicaría rigurosamente el Decreto Legislativo N° 1440 (Sistema Nacional de Presupuesto Público) y las normas técnicas de PRONIED. Establecería cronogramas de verificación de metas físicas y financieras mediante el aplicativo "Mi Mantenimiento", asegurando rendición de cuentas pública con participación del Comité de Mantenimiento y la comunidad educativa.',
  },
  {
    id: 'minedu-2',
    entity: 'MINEDU',
    role: 'Gestión Pedagógica / Especialista UGEL',
    difficulty: 'Estándar',
    question: 'Al monitorear una institución educativa rural, identifica retraso significativo en comprensión lectora y baja asistencia docente. ¿Qué plan de intervención aplicaría respetando la normativa vigente?',
    evaluationCriteria: ['Diagnóstico basado en evidencias (ECE / kits de evaluación)', 'Acompañamiento pedagógico y diálogo con el director', 'Control administrativo objetivo de asistencia'],
    idealLegalPoints: ['Ley N° 29944 (Ley de Reforma Magisterial)', 'Currículo Nacional de Educación Básica (CNEB)'],
    matchKeywords: ['29944', 'reforma magisterial', 'acompanamiento', 'diagnostico', 'director', 'asistencia', 'plan', 'cneb', 'aprendizaje'],
    sampleModelAnswer: 'Separaría el frente pedagógico del administrativo: primero levantaría un diagnóstico con el director usando los kits de evaluación diagnóstica y el CNEB para implementar jornadas de reforzamiento y acompañamiento docente. En paralelo, verificaría los partes de asistencia conforme a la Ley N° 29944 de Reforma Magisterial para reportar inasistencias injustificadas garantizando la continuidad del servicio educativo.',
  },
  {
    id: 'minedu-3',
    entity: 'MINEDU',
    role: 'Convivencia Escolar / Psicología',
    difficulty: 'Estándar',
    question: 'Una madre de familia reporta un presunto caso de violencia escolar (bullying) contra su hijo y exige expulsar de inmediato al otro estudiante. ¿Cuál es el protocolo oficial que debe seguir?',
    evaluationCriteria: ['Registro inmediato en el portal SíseVe', 'Protección integral del menor sin vulnerar derechos', 'Derivación y seguimiento interinstitucional'],
    idealLegalPoints: ['D.S. N° 004-2018-MINEDU (Lineamientos para la Gestión de la Convivencia Escolar)', 'Ley N° 29719 (Ley Antibullying)'],
    matchKeywords: ['siseve', '004-2018', '29719', 'protocolo', 'proteccion', 'acta', 'derivacion', 'convivencia', 'tutoria', 'familia'],
    sampleModelAnswer: 'Activaría de inmediato el protocolo del D.S. N° 004-2018-MINEDU: primero escucharía con contención a la madre, registraría el caso en el portal SíseVe dentro de las 24 horas y levantaría el acta correspondiente. Explicaría que no procede una expulsión arbitraria, pero sí medidas inmediatas de protección al estudiante afectado, trabajo con ambas familias y derivación a DEMUNA o centro de salud si corresponde.',
  },
  {
    id: 'minedu-4',
    entity: 'MINEDU',
    role: 'Logística y Abastecimiento UGEL',
    difficulty: 'Avanzada',
    question: 'Faltan 15 días para el Buen Inicio del Año Escolar y el proveedor de material educativo anuncia un retraso injustificado en la entrega. ¿Qué medidas contractuales adopta?',
    evaluationCriteria: ['Aplicación de penalidades por mora', 'Requerimiento notarial previo a resolución', 'Plan alterno para no afectar a los escolares'],
    idealLegalPoints: ['Ley N° 30225 (Ley de Contrataciones del Estado y su Reglamento)', 'Directivas de distribución de materiales MINEDU'],
    matchKeywords: ['30225', 'penalidad', 'mora', 'carta notarial', 'resolucion', 'contrato', 'plazo', 'entrega', 'abastecimiento'],
    sampleModelAnswer: 'Revisaría de inmediato los términos de referencia y el contrato bajo la Ley N° 30225, notificando formalmente el apercibimiento de penalidad diaria por mora y otorgando el plazo perentorio de cumplimiento mediante carta notarial si el atraso compromete la finalidad pública. Paralelamente, coordinaría con el área usuaria una redistribución de stock de contingencia para garantizar que los estudiantes inicien clases con materiales.',
  },

  // ==================== PODER JUDICIAL ====================
  {
    id: 'pj-1',
    entity: 'Poder Judicial',
    role: 'Derecho & Asesoría Legal',
    difficulty: 'Avanzada',
    question: 'En un procedimiento administrativo sancionador, si el administrado alega la caducidad del procedimiento por transcurso del plazo de 9 meses, ¿cuál es la fundamentación jurídica adecuada que usted sustentaría ante el comité?',
    evaluationCriteria: ['Manejo impecable del TUO de la Ley N° 27444', 'Cómputo de plazos y suspensión de caducidad', 'Derecho al debido procedimiento'],
    idealLegalPoints: ['Art. 259 del TUO de la Ley N° 27444 (LPAG)', 'Jurisprudencia del Tribunal del Servicio Civil (SERVIR)'],
    matchKeywords: ['259', '27444', 'caducidad', 'plazo', 'suspension', 'debido procedimiento', 'oficio', 'resolucion', 'servir'],
    sampleModelAnswer: 'Sustentaría la resolución evaluando taxativamente el Art. 259 del TUO de la Ley N° 27444 (LPAG). Verificaría si existió ampliación motivada de hasta 3 meses o causal de suspensión imputable al administrado. De no haberla, corresponde declarar de oficio o a pedido de parte la caducidad, resguardando el debido procedimiento y sin perjuicio de evaluar el inicio de un nuevo procedimiento si la infracción no prescribió.',
  },
  {
    id: 'pj-2',
    entity: 'Poder Judicial',
    role: 'Asistente Jurisdiccional / Especialista Legal',
    difficulty: 'Estándar',
    question: 'Al asumir un juzgado con alta carga procesal (más de 400 escritos pendientes de proveer en el SIJ), ¿cómo prioriza el despacho sin descuidar los plazos perentorios?',
    evaluationCriteria: ['Clasificación por urgencia procesal (medidas cautelares, reos en cárcel, alimentos)', 'Uso ordenado del SIJ y EJE', 'Coordinación transparente con el Magistrado'],
    idealLegalPoints: ['TUO de la Ley Orgánica del Poder Judicial', 'Directivas del Expediente Judicial Electrónico (EJE) y SIJ'],
    matchKeywords: ['sij', 'eje', 'carga', 'prioridad', 'cautelar', 'alimentos', 'plazos', 'juez', 'magistrado', 'cronograma'],
    sampleModelAnswer: 'Haría primero un inventario en el SIJ clasificando los escritos por urgencia legal: casos con reos en cárcel, medidas cautelares, violencia familiar, alimentos y vencimientos perentorios. Propondría al Magistrado metas diarias de descarga y plantillas estandarizadas en el EJE para reducir el atraso sistemáticamente, dejando constancia trazable de cada avance.',
  },
  {
    id: 'pj-3',
    entity: 'Poder Judicial',
    role: 'Ética y Atención al Justiciable',
    difficulty: 'Estándar',
    question: 'Un abogado litigante conocido suyo le escribe por WhatsApp personal preguntando en qué sentido saldrá una sentencia que aún está en reserva. ¿Cuál debe ser su respuesta y acción inmediata?',
    evaluationCriteria: ['Rechazo tajante a la filtración de información reservada', 'Registro e informe al superior jerárquico si persiste', 'Imparcialidad e independencia judicial'],
    idealLegalPoints: ['Ley N° 27815 (Código de Ética de la Función Pública)', 'Reglamento del Régimen Disciplinario de Auxiliares Jurisdiccionales'],
    matchKeywords: ['etica', '27815', 'reserva', 'imparcialidad', 'rechazo', 'canal oficial', 'sij', 'juez', 'confidencialidad'],
    sampleModelAnswer: 'Rechazaría de plano brindar cualquier información por canales informales, recordándole que toda consulta procesal debe realizarse únicamente por los canales oficiales (CEJ / Mesa de Partes Electrónica) conforme al Código de Ética (Ley N° 27815) y el deber de reserva. Además, pondría en conocimiento del Magistrado cualquier insistencia para proteger la transparencia e imparcialidad del juzgado.',
  },
  {
    id: 'pj-4',
    entity: 'Poder Judicial',
    role: 'Notificaciones y Trámite Documentario',
    difficulty: 'Estándar',
    question: '¿Qué consecuencias procesales genera una notificación mal diligenciada en el domicilio procesal y cómo asegura cero nulidades en su gestión?',
    evaluationCriteria: ['Prevención de nulidades por vulneración del derecho de defensa', 'Verificación de casilla electrónica SINOE', 'Control de cédulas y cargos de recepción'],
    idealLegalPoints: ['Artículos 155 y 171 del Código Procesal Civil', 'Directivas del Sistema de Notificaciones Electrónicas (SINOE)'],
    matchKeywords: ['sinoe', 'nulidad', 'defensa', 'casilla', 'domicilio', 'cargo', 'cedula', 'notificacion', 'procesal'],
    sampleModelAnswer: 'Una notificación defectuosa vulnera el derecho de defensa y genera nulidades que retrotraen el proceso (Art. 171 del CPC). Para evitarlo, verificaría siempre la vigencia de la casilla electrónica SINOE, cotejaría los anexos completos antes del envío y realizaría una doble validación del cargo de entrega dentro del plazo legal.',
  },

  // ==================== ESSALUD / MINSA ====================
  {
    id: 'salud-1',
    entity: 'EsSalud',
    role: 'Salud & Gestión Asistencial',
    difficulty: 'Avanzada',
    question: 'Frente al desabastecimiento temporal de un medicamento esencial en la farmacia del hospital por demora del proveedor del Estado, ¿qué acciones administrativas inmediatas adoptaría usted para garantizar la atención ininterrumpida del asegurado?',
    evaluationCriteria: ['Enfoque de gestión centrado en el paciente', 'Aplicación de compra por desabastecimiento inminente', 'Coordinación interinstitucional (CEABE / CENARES)'],
    idealLegalPoints: ['Art. 27 de la Ley N° 30225 (Ley de Contrataciones del Estado)', 'Reglamento de Organización y Funciones de EsSalud'],
    matchKeywords: ['desabastecimiento', '30225', 'ceabe', 'cenares', 'redistribucion', 'paciente', 'asegurado', 'contratacion directa', 'farmacia'],
    sampleModelAnswer: 'Privilegiando el derecho a la salud del asegurado, coordinaría de inmediato una redistribución de emergencia con la red asistencial más cercana y CEABE/CENARES para abastecer la farmacia en 24 horas. En paralelo, sustentaría técnicamente la causal de contratación directa por desabastecimiento inminente conforme al Art. 27 de la Ley N° 30225 y aplicaría las penalidades al proveedor incumplido.',
  },
  {
    id: 'salud-2',
    entity: 'EsSalud',
    role: 'Enfermería / Atención Clínica',
    difficulty: 'Estándar',
    question: 'En turno de emergencia con sobredemanda de pacientes, dos familiares exigen atención inmediata por prioridad personal. ¿Cómo aplica el triaje y la comunicación asertiva?',
    evaluationCriteria: ['Aplicación estricta de prioridades de Triaje (I a IV)', 'Trato humanizado y respeto a derechos del paciente', 'Comunicación clara sin confrontación'],
    idealLegalPoints: ['Norma Técnica de Salud de los Servicios de Emergencia (MINSA)', 'Ley N° 29414 (Ley de Derechos de las Personas Usuarias de Salud)'],
    matchKeywords: ['triaje', 'prioridad', '29414', 'emergencia', 'signos vitales', 'humanizado', 'empatia', 'riesgo', 'paciente'],
    sampleModelAnswer: 'Explicaría con serenidad y respeto que el orden de atención no es por llegada ni influencia, sino por gravedad clínica según la Norma Técnica de Triaje y la Ley N° 29414. Evaluaría signos vitales de ambos pacientes para asignar su prioridad objetiva (I a IV), informando tiempos estimados y garantizando seguridad clínica y trato humanizado.',
  },
  {
    id: 'salud-3',
    entity: 'EsSalud',
    role: 'Calidad y Gestión Hospitalaria',
    difficulty: 'Avanzada',
    question: 'Se registra un reclamo formal ante SUSALUD por presunta demora en referencia de un paciente oncológico. ¿Qué pasos sigue para atender el caso y corregir el cuello de botella?',
    evaluationCriteria: ['Gestión inmediata de la referencia y cita clínica', 'Respuesta documentada en el Libro de Reclamaciones en Salud', 'Plan de mejora de tiempos en el sistema REFCON'],
    idealLegalPoints: ['D.S. N° 002-2019-SA (Reglamento para la Gestión de Reclamos ante IPRESS/UGIPRESS)', 'Norma Técnica del Sistema de Referencia y Contrarreferencia'],
    matchKeywords: ['susalud', 'refcon', 'referencia', 'reclamo', '002-2019', 'plazo', 'oncologico', 'trazabilidad', 'mejora'],
    sampleModelAnswer: 'Primero gestionaría de manera urgente la referencia efectiva en el sistema REFCON para resolver la atención del paciente oncológico. Luego daría respuesta formal y sustentada dentro del plazo legal del D.S. N° 002-2019-SA ante SUSALUD, auditando la causa raíz de la demora para implementar alertas automáticas en casos prioritarios.',
  },
  {
    id: 'salud-4',
    entity: 'EsSalud',
    role: 'Salud Pública y Bioseguridad',
    difficulty: 'Estándar',
    question: '¿Cómo supervisaría el cumplimiento de bioseguridad y gestión de residuos sólidos biocontaminados en un establecimiento de salud de primer nivel?',
    evaluationCriteria: ['Segregación por colores (rojo, amarillo, negro)', 'Capacitación continua y uso de EPP', 'Verificación de manifiestos de EO-RS'],
    idealLegalPoints: ['NTS N° 144-MINSA/2018/DIGESA (Gestión Integral de Residuos Sólidos en EESS)', 'Ley N° 29783 (Seguridad y Salud en el Trabajo)'],
    matchKeywords: ['144', 'digesa', 'bioseguridad', 'residuos', 'rojo', 'epp', '29783', 'segregacion', 'capacitacion'],
    sampleModelAnswer: 'Aplicaría listas de chequeo periódicas basadas en la NTS N° 144-MINSA/DIGESA verificando la segregación en bolsas rojas, amarillas y negras, el almacenamiento temporal seguro y los manifiestos de disposición final. Además, reforzaría el uso de EPP y capacitación al personal conforme a la Ley N° 29783 de Seguridad y Salud en el Trabajo.',
  },

  // ==================== CONTRALORÍA / MEF ====================
  {
    id: 'cgr-1',
    entity: 'Contraloría / MEF',
    role: 'Control Gubernamental / OCI',
    difficulty: 'Avanzada',
    question: 'En un servicio de control concurrente a una obra pública, usted detecta que el expediente técnico tiene deficiencias graves que generarían un adicional millonario. ¿Cómo procede técnicamente?',
    evaluationCriteria: ['Emisión oportuna de Informe de Hito de Control', 'Comunicación de situaciones adversas al Titular de la Entidad', 'Seguimiento del plan de acción correctivo'],
    idealLegalPoints: ['Ley N° 27785 (Ley Orgánica del Sistema Nacional de Control)', 'Directiva del Servicio de Control Concurrente (Contraloría)'],
    matchKeywords: ['control concurrente', 'hito', 'situacion adversa', '27785', 'titular', 'plan de accion', 'evidencia', 'expediente'],
    sampleModelAnswer: 'Documentaría la evidencia técnica y financiera del defecto para emitir oportunamente el Informe de Hito de Control conforme a la Ley N° 27785 y la Directiva de Control Concurrente. Comunicaría formalmente la situación adversa al Titular de la Entidad para que adopte acciones preventivas y correctivas en el plazo reglamentario, evitando perjuicio económico al Estado.',
  },
  {
    id: 'cgr-2',
    entity: 'Contraloría / MEF',
    role: 'Contabilidad, Tesorería y SIAF',
    difficulty: 'Estándar',
    question: 'Un área usuaria solicita girar el pago de un servicio que cuenta con orden de servicio, pero carece de la conformidad firmada por el responsable técnico. ¿Cuál es su decisión?',
    evaluationCriteria: ['Cumplimiento estricto de las fases del gasto (Compromiso, Devengado, Girado)', 'Exigencia obligatoria de conformidad antes del devengado', 'Prevención de responsabilidad administrativa'],
    idealLegalPoints: ['Decreto Legislativo N° 1441 (Sistema Nacional de Tesorería)', 'Directiva de Ejecución Presupuestaria (MEF)'],
    matchKeywords: ['devengado', 'conformidad', '1441', 'tesoreria', 'siaf', 'girado', 'compromiso', 'responsabilidad', 'observacion'],
    sampleModelAnswer: 'No autorizaría el devengado ni el giro en el SIAF, ya que conforme al D.L. N° 1441 (Sistema Nacional de Tesorería) el devengado requiere obligatoriamente la verificación de la prestación efectiva mediante la conformidad suscrita por el área usuaria. Devolvería el expediente observado formalmente para subsanar la conformidad antes de procesar el pago.',
  },
  {
    id: 'cgr-3',
    entity: 'Contraloría / MEF',
    role: 'Contrataciones del Estado (SEACE)',
    difficulty: 'Avanzada',
    question: 'Durante un procedimiento de selección, se detecta que el área usuaria ha fraccionado compras idénticas menores a 8 UIT al mismo proveedor para evitar un concurso público. ¿Cómo actúa?',
    evaluationCriteria: ['Identificación de prohibición expresa de fraccionamiento', 'Informe técnico inmediato a Logística y OEC', 'Consolidación en el Plan Anual de Contrataciones (PAC)'],
    idealLegalPoints: ['Artículo 20 de la Ley N° 30225 (Prohibición de Fraccionamiento)', 'Directivas OSCE / OECE y PAC'],
    matchKeywords: ['fraccionamiento', '8 uit', '30225', 'pac', 'consolidar', 'osce', 'oece', 'oec', 'informe', 'licitacion'],
    sampleModelAnswer: 'Detendría la tramitación de las órdenes fraccionadas e informaría de inmediato a la Oficina de Logística y al Titular, invocando la prohibición de fraccionamiento del Art. 20 de la Ley N° 30225. Recomendaría consolidar el requerimiento anual en el PAC para convocar el procedimiento de selección competitivo correspondiente y deslindar responsabilidades.',
  },
  {
    id: 'cgr-4',
    entity: 'Contraloría / MEF',
    role: 'Integridad Pública',
    difficulty: 'Estándar',
    question: '¿Cómo garantizaría la confidencialidad y protección de un servidor público que presenta una denuncia de presunto acto de corrupción en su unidad?',
    evaluationCriteria: ['Uso de la Plataforma Digital Única de Denuncias del Ciudadano', 'Reserva de identidad con código cifrado', 'Medidas de protección laboral frente a represalias'],
    idealLegalPoints: ['Decreto Legislativo N° 1327 (Medidas de Protección al Denunciante)', 'Directivas de la Secretaría de Integridad Pública (PCM)'],
    matchKeywords: ['1327', 'denunciante', 'reserva', 'identidad', 'integridad', 'represalia', 'confidencialidad', 'pcm', 'proteccion'],
    sampleModelAnswer: 'Canalizaría la denuncia bajo el D.L. N° 1327 asignando un código cifrado que resguarde estrictamente la identidad del denunciante. Coordinaría con la Oficina de Integridad Institucional el otorgamiento de medidas de protección laboral frente a posibles represalias y remitiría los actuados a la Secretaría Técnica del PAD o al OCI con cadena de custodia.',
  },

  // ==================== MUNICIPALIDADES / GORE ====================
  {
    id: 'muni-1',
    entity: 'Municipalidades',
    role: 'Inversión Pública & Invierte.pe',
    difficulty: 'Avanzada',
    question: 'Un alcalde le pide iniciar de inmediato una obra de pistas que aún no cuenta con declaratoria de viabilidad en el Banco de Inversiones. ¿Cómo responde técnica y legalmente?',
    evaluationCriteria: ['Respeto irrestricto al ciclo de inversión (Invierte.pe)', 'Explicación de riesgos de nulidad y responsabilidad penal/administrativa', 'Propuesta de ruta acelerada dentro de la ley'],
    idealLegalPoints: ['Decreto Legislativo N° 1252 (Sistema Nacional Invierte.pe)', 'Directiva General del Sistema Nacional de Programación Multianual'],
    matchKeywords: ['invierte', '1252', 'viabilidad', 'banco de inversiones', 'expediente', 'pmi', 'responsabilidad', 'ciclo', 'uf'],
    sampleModelAnswer: 'Explicaría con respeto y firmeza técnica que ejecutar sin viabilidad vulnera el D.L. N° 1252 (Invierte.pe) y acarrea responsabilidad administrativa y funcional. En lugar de frenar sin salida, propondría acelerar la formulación y evaluación en la Unidad Formuladora (UF) o verificar si aplica una IOARR para cumplir el ciclo legal en el menor tiempo posible.',
  },
  {
    id: 'muni-2',
    entity: 'Municipalidades',
    role: 'Licencias y Atención Ciudadana',
    difficulty: 'Estándar',
    question: 'Un comerciante solicita licencia de funcionamiento para un local de riesgo bajo, pero un funcionario sugiere pedirle requisitos adicionales no contemplados en el TUPA. ¿Cuál es su postura?',
    evaluationCriteria: ['Aplicación estricta del TUPA y principio de legalidad', 'Prevención de barreras burocráticas ilegales ante INDECOPI', 'Aprobación automática y fiscalización posterior'],
    idealLegalPoints: ['TUO de la Ley N° 28976 (Ley Marco de Licencia de Funcionamiento)', 'TUO de la Ley N° 27444 (Simplificación Administrativa)'],
    matchKeywords: ['tupa', '28976', 'barrera burocratica', 'indecopi', 'legalidad', 'fiscalizacion posterior', 'riesgo bajo', '27444'],
    sampleModelAnswer: 'Rechazaría exigir requisitos fuera del TUPA, ya que constituiría una barrera burocrática ilegal sancionable por INDECOPI y vulnera la Ley N° 28976 y la Ley N° 27444. Para locales de riesgo bajo corresponde emitir la licencia en el plazo legal de 2 días hábiles bajo evaluación previa simplificada y realizar la inspección ITSE posterior.',
  },
  {
    id: 'muni-3',
    entity: 'Municipalidades',
    role: 'Gestión Documental y Mesa de Partes',
    difficulty: 'Estándar',
    question: 'Al cierre de la jornada, un ciudadano presenta un recurso administrativo con un anexo faltante. ¿Debe rechazar el documento en mesa de partes o recibirlo?',
    evaluationCriteria: ['Prohibición de rechazo liminar en mesa de partes', 'Anotación de observaciones en el cargo', 'Otorgamiento de plazo de 2 días hábiles para subsanar'],
    idealLegalPoints: ['Artículo 136 del TUO de la Ley N° 27444 (Observaciones a documentación presentada)'],
    matchKeywords: ['136', '27444', 'recibir', 'subsanar', 'dos dias', '2 dias', 'observacion', 'cargo', 'mesa de partes'],
    sampleModelAnswer: 'Debo recibir obligatoriamente el documento, ya que el Art. 136 del TUO de la Ley N° 27444 prohíbe a las unidades de recepción rechazar escritos. Dejaría constancia en el cargo de la observación del anexo faltante y otorgaría el plazo legal de 2 días hábiles para que el administrado subsane sin perder su fecha de presentación.',
  },
  {
    id: 'muni-4',
    entity: 'Municipalidades',
    role: 'Planeamiento y Presupuesto GORE',
    difficulty: 'Avanzada',
    question: '¿Cómo alinea el Plan Operativo Institucional (POI) de una gerencia regional con el Presupuesto Institucional de Apertura (PIA) para evitar baja ejecución presupuestal al cierre del año?',
    evaluationCriteria: ['Articulación POI-PIA desde el primer trimestre', 'Seguimiento mensual de metas físicas y financieras', 'Alertas tempranas de reprogramación'],
    idealLegalPoints: ['Guía para el Planeamiento Institucional (CEPLAN)', 'Decreto Legislativo N° 1440'],
    matchKeywords: ['poi', 'pia', 'ceplan', '1440', 'ejecucion', 'seguimiento', 'metas', 'cuadro de necesidades', 'programacion'],
    sampleModelAnswer: 'Aseguraría que cada actividad operativa del POI esté vinculada al Cuadro Multianual de Necesidades y al PIA según las guías de CEPLAN y el D.L. N° 1440. Implementaría tableros de seguimiento mensual de ejecución física y financiera para detectar cuellos de botella en logística desde el primer trimestre y reprogramar oportunamente.',
  },

  // ==================== MINISTERIO PÚBLICO ====================
  {
    id: 'mp-1',
    entity: 'Ministerio Público',
    role: 'Asistente en Función Fiscal',
    difficulty: 'Avanzada',
    question: 'Al recibir un elemento material probatorio remitido por la comisaría, advierte que el rótulo de la cadena de custodia tiene una enmendadura sin firma. ¿Qué acción inmediata corresponde?',
    evaluationCriteria: ['Preservación de la integridad de la prueba', 'Registro de incidencia en acta y comunicación inmediata al Fiscal', 'Cero manipulación indebida del indicio'],
    idealLegalPoints: ['Reglamento de la Cadena de Custodia del Ministerio Público', 'Código Procesal Penal (D.L. N° 957)'],
    matchKeywords: ['cadena de custodia', 'acta', 'fiscal', '957', 'enmendadura', 'prueba', 'observacion', 'integridad', 'almacen'],
    sampleModelAnswer: 'No alteraría ni corregiría el rótulo por mi cuenta. Dejaría constancia detallada de la observación en el formato de recepción y en un acta inmediata, comunicando de forma urgente al Fiscal a cargo conforme al Reglamento de Cadena de Custodia y el Código Procesal Penal (D.L. N° 957) para salvaguardar la trazabilidad y validez probatoria.',
  },
  {
    id: 'mp-2',
    entity: 'Ministerio Público',
    role: 'Atención a Víctimas y Violencia Familiar',
    difficulty: 'Estándar',
    question: 'Una víctima de violencia familiar llega en crisis emocional al despacho fiscal sin DNI físico y teme represalias. ¿Cómo aplica el principio de no revictimización?',
    evaluationCriteria: ['Atención prioritaria sin exigir barreras formales como DNI físico', 'Activación de UDAVIT y medidas de protección', 'Trato empático y privacidad'],
    idealLegalPoints: ['Ley N° 30364 (Ley para prevenir, sancionar y erradicar la violencia)', 'Protocolo de Atención de UDAVIT'],
    matchKeywords: ['30364', 'revictimizacion', 'udavit', 'proteccion', 'empatia', 'dni', 'reniec', 'prioridad', 'privacidad'],
    sampleModelAnswer: 'Brindaría acogida inmediata en un ambiente privado evitando cuestionamientos que generen revictimización, conforme a la Ley N° 30364. La falta de DNI físico jamás impide recibir la denuncia (se valida en línea vía RENIEC); coordinaría de inmediato con el Fiscal de turno para solicitar medidas de protección urgentes y derivación a UDAVIT.',
  },
  {
    id: 'mp-3',
    entity: 'Ministerio Público',
    role: 'Asistente Administrativo / Carpeta Fiscal',
    difficulty: 'Estándar',
    question: 'Un periodista solicita copia fotostática de una carpeta fiscal que se encuentra en investigación preliminar reservada. ¿Cómo responde conforme a ley?',
    evaluationCriteria: ['Respeto estricto a la reserva de la investigación', 'Acceso únicamente a sujetos procesales acreditados', 'Orientación cortés hacia la Oficina de Imagen'],
    idealLegalPoints: ['Artículo 324 del Código Procesal Penal (Reserva y secreto de la investigación)', 'TUO de la Ley N° 27806 (Excepciones de Acceso a la Información)'],
    matchKeywords: ['324', 'reserva', 'sujetos procesales', 'carpeta fiscal', 'confidencialidad', '27806', 'excepcion', 'imagen'],
    sampleModelAnswer: 'Denegaría cortésmente la entrega invocando el Art. 324 del Código Procesal Penal, que establece que la investigación tiene carácter reservado y solo pueden conocer su contenido los sujetos procesales acreditados. Lo derivaría a la Oficina de Imagen Institucional para cualquier declaración oficial permitida, resguardando el éxito de la investigación.',
  },
  {
    id: 'mp-4',
    entity: 'Ministerio Público',
    role: 'Sistemas y Soporte SGF',
    difficulty: 'Estándar',
    question: 'El Sistema de Gestión Fiscal (SGF) presenta lentitud crítica antes del vencimiento de un requerimiento de prisión preventiva. ¿Cuál es su plan de soporte inmediato?',
    evaluationCriteria: ['Priorización de contingencia por plazo constitucional', 'Diagnóstico rápido de red/base local y escalamiento N2', 'Resguardo documental para presentación oportuna'],
    idealLegalPoints: ['Directivas de Continuidad Operativa TI del Ministerio Público', 'Plazos constitucionales de detención (48 horas)'],
    matchKeywords: ['sgf', 'contingencia', 'plazo', 'prioridad', 'escalamiento', 'respaldo', 'continuidad', 'red', 'prision preventiva'],
    sampleModelAnswer: 'Clasificaría el ticket como incidencia crítica P1 por existir un plazo constitucional improrrogable. Verificaria conectividad local, sesión y servicios del SGF, habilitando un equipo alterno o contingencia documental mientras escalo inmediatamente a Soporte Nivel 2 para asegurar que el Fiscal presente el requerimiento a tiempo sin pérdida de información.',
  },

  // ==================== SERVIR (TRANSVERSAL CAS) ====================
  {
    id: 'servir-1',
    entity: 'SERVIR',
    role: 'Ética Pública e Integridad',
    difficulty: 'Estándar',
    question: 'Si su jefe inmediato le ordena verbalmente priorizar el trámite de un familiar suyo saltándose la cola de expedientes de otros ciudadanos, ¿cómo actuaría?',
    evaluationCriteria: ['Aplicación de los principios de neutralidad, probidad e igualdad', 'Rechazo respetuoso pero firme de órdenes manifiestamente ilegales', 'Resguardo documental del orden cronológico'],
    idealLegalPoints: ['Ley N° 27815 (Código de Ética de la Función Pública)', 'Art. 6 y 8 (Prohibición de obtener ventajas indebidas)'],
    matchKeywords: ['27815', 'etica', 'neutralidad', 'probidad', 'igualdad', 'orden', 'cronologico', 'rechazo', 'legalidad'],
    sampleModelAnswer: 'Con respeto pero total firmeza, le explicaría que conforme a la Ley N° 27815 (Código de Ética de la Función Pública) debo actuar bajo los principios de neutralidad, probidad e igualdad de trato, por lo que no puedo alterar el orden cronológico de atención. Mantendría el trámite regular y, de persistir una presión indebida, dejaría constancia formal ante la Oficina de Integridad o Recursos Humanos.',
  },
  {
    id: 'servir-2',
    entity: 'SERVIR',
    role: 'Competencias Conductuales (Método STAR)',
    difficulty: 'Estándar',
    question: 'Cuéntenos una situación laboral concreta en la que tuvo que cumplir una meta exigente con plazo muy corto y recursos limitados. ¿Qué hizo exactamente y cuál fue el resultado?',
    evaluationCriteria: ['Estructura clara STAR (Situación, Tarea, Acción, Resultado)', 'Rol protagónico y acciones medibles', 'Aprendizaje y orientación a resultados'],
    idealLegalPoints: ['Enfoque de Gestión por Resultados (Política Nacional de Modernización)'],
    matchKeywords: ['situacion', 'objetivo', 'plan', 'priorice', 'coordine', 'resultado', 'plazo', 'porcentaje', 'equipo', 'meta'],
    sampleModelAnswer: 'En mi experiencia anterior (Situación), debíamos cerrar la consolidación de más de 300 expedientes antes de fin de mes con un equipo reducido (Tarea). Organicé una matriz de prioridades por vencimiento, estandaricé plantillas de revisión y coordiné cortes diarios de 15 minutos con el equipo (Acción). Como resultado, entregamos el 100% dos días antes del cierre con cero observaciones de auditoría (Resultado).',
  },
  {
    id: 'servir-3',
    entity: 'SERVIR',
    role: 'Resolución de Conflictos',
    difficulty: 'Estándar',
    question: 'En su oficina existe un conflicto recurrente entre dos áreas que retrasa la entrega de informes mensuales y afecta las metas institucionales. ¿Qué acciones propondría usted al asumir el puesto?',
    evaluationCriteria: ['Escucha activa sin tomar partido', 'Mapeo del proceso e identificación de cuellos de botella', 'Acuerdos de nivel de servicio internos y seguimiento'],
    idealLegalPoints: ['Política Nacional de Modernización de la Gestión Pública al 2030'],
    matchKeywords: ['dialogo', 'proceso', 'flujo', 'acuerdo', 'comunicacion', 'responsable', 'cronograma', 'equipo', 'meta'],
    sampleModelAnswer: 'Convocaría una breve reunión de trabajo orientada a procesos, no a culpables, escuchando los obstáculos de ambas áreas. Mapearía juntos el flujo del informe para definir responsables claros, formatos únicos y fechas de corte intermedias, haciendo seguimiento colaborativo para restaurar el clima laboral y cumplir las metas institucionales.',
  },
  {
    id: 'servir-4',
    entity: 'SERVIR',
    role: 'Motivación y Vocación de Servicio',
    difficulty: 'Estándar',
    question: '¿Por qué desea trabajar en esta entidad del Estado y qué valor diferencial concreto aportaría en los primeros 90 días si resulta ganador de la plaza CAS?',
    evaluationCriteria: ['Conocimiento de la misión institucional y servicio ciudadano', 'Plan realista de primeros 30-60-90 días', 'Alineamiento de experiencia previa con el TDR del puesto'],
    idealLegalPoints: ['Principio de Servicio al Ciudadano (Ley Marco de Modernización del Estado)'],
    matchKeywords: ['mision', 'ciudadano', 'experiencia', 'diagnostico', 'mejora', 'aportar', 'tdr', 'proceso', 'resultados'],
    sampleModelAnswer: 'Me motiva contribuir directamente al servicio público desde una institución clave para el ciudadano. En mis primeros 30 días realizaría un diagnóstico rápido de expedientes y procesos del área; a los 60 días implementaría herramientas de orden y seguimiento para reducir tiempos de respuesta; y a los 90 días presentaría indicadores medibles de cumplimiento alineados a las funciones del TDR.',
  },
  {
    id: 'servir-5',
    entity: 'SERVIR',
    role: 'Atención al Ciudadano',
    difficulty: 'Estándar',
    question: 'Un adulto mayor con dificultades para usar trámites digitales acude presencialmente frustrado porque le dijeron que "todo es por mesa de partes virtual". ¿Cómo resuelve la situación?',
    evaluationCriteria: ['Trato preferente y accesible a personas vulnerables', 'Orientación asistida y solución práctica inmediata', 'Cero burocracia indolente'],
    idealLegalPoints: ['Ley N° 27408 (Ley de Atención Preferente)', 'TUO de la Ley N° 27444'],
    matchKeywords: ['27408', 'preferente', 'adulto mayor', 'empatia', 'asistencia', 'presencial', 'orientar', 'ciudadano', '27444'],
    sampleModelAnswer: 'Aplicaría de inmediato la Ley N° 27408 de Atención Preferente con trato cálido y respetuoso. Le recibiría su solicitud por el canal presencial habilitado o lo asistiría personalmente en el módulo de orientación digital para ingresar su trámite y entregarle su cargo impreso, garantizando que el ciudadano salga con su gestión resuelta.',
  },
  {
    id: 'servir-6',
    entity: 'SERVIR',
    role: 'Manejo de Errores y Responsabilidad',
    difficulty: 'Avanzada',
    question: 'Descubrió un error material en un informe técnico que usted firmó y remitió ayer a la alta dirección. Nadie lo ha notado todavía. ¿Qué hace?',
    evaluationCriteria: ['Honestidad y responsabilidad proactiva', 'Corrección inmediata con informe rectificatorio', 'Prevención de repetición del error'],
    idealLegalPoints: ['Art. 212 del TUO de la Ley N° 27444 (Rectificación de errores)', 'Principio de Veracidad y Probidad (Ley N° 27815)'],
    matchKeywords: ['rectificacion', '212', 'veracidad', 'transparencia', 'comunicar', 'inmediato', 'corregir', 'jefe', 'control'],
    sampleModelAnswer: 'Informaría de inmediato a mi jefe directo con total transparencia, llevando ya redactado el informe rectificatorio o fe de erratas conforme al Art. 212 de la Ley N° 27444 y el principio de veracidad de la Ley N° 27815. Asumiría la responsabilidad sin excusas e implementaría una lista de verificación previa antes de cada firma para que no vuelva a ocurrir.',
  },
];

function pickRandomQuestion(
  pool: QuestionTemplate[],
  excludeIds: string[]
): QuestionTemplate {
  const unseen = pool.filter((q) => !excludeIds.includes(q.id));
  const candidates = unseen.length > 0 ? unseen : pool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] || pool[0];
}

export function AiInterviewSimulator() {
  const [selectedEntity, setSelectedEntity] = useState<string>('SUNAT');
  const [surpriseMode, setSurpriseMode] = useState<boolean>(false);
  const [currentTemplate, setCurrentTemplate] = useState<QuestionTemplate>(QUESTION_BANK[0]);
  const [seenIds, setSeenIds] = useState<string[]>([QUESTION_BANK[0].id]);
  const [practicedCount, setPracticedCount] = useState<number>(0);
  const [contextJob, setContextJob] = useState<{ puesto: string; entidad: string } | null>(null);
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<{
    score: number;
    positives: string[];
    improvements: string[];
    verdict: string;
    statusType: 'error' | 'warning' | 'apto' | 'excelente';
  } | null>(null);

  const getPool = useCallback(
    (entity: string, isSurprise: boolean) =>
      isSurprise
        ? QUESTION_BANK
        : QUESTION_BANK.filter((q) => q.entity === entity),
    []
  );

  // Pick a random question on initial client mount (avoids SSR hydration mismatch!)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const puesto = (params.get('puesto') || '').trim();
    const entidad = (params.get('entidad') || '').trim();

    let initialEntity = 'SUNAT';
    if (puesto || entidad) {
      setContextJob({ puesto, entidad });
      const combined = `${entidad} ${puesto}`.toLowerCase();
      if (/salud|hospital|essalud|minsa|diresa|enferm|medic|red de salud/.test(combined)) {
        initialEntity = 'EsSalud';
      } else if (/judicial|corte|juzgad|derecho|abogad|legal|procurad|justicia/.test(combined)) {
        initialEntity = 'Poder Judicial';
      } else if (/fiscal|ministerio publico|policia|mininter/.test(combined)) {
        initialEntity = 'Ministerio Público';
      } else if (/contralor|mef|tesorer|contab|siaf|siga|seace|logistica|abastec/.test(combined)) {
        initialEntity = 'Contraloría / MEF';
      } else if (/municip|alcald|gore|gobierno regional|obra|invierte/.test(combined)) {
        initialEntity = 'Municipalidades';
      } else if (/educac|minedu|ugel|docent|universidad|pronied/.test(combined)) {
        initialEntity = 'MINEDU';
      } else if (/sunat|sistem|informatic|software|tecnolog|tribut|aduan/.test(combined)) {
        initialEntity = 'SUNAT';
      } else {
        initialEntity = 'SERVIR';
      }
      setSelectedEntity(initialEntity);
    }

    const pool = QUESTION_BANK.filter((q) => q.entity === initialEntity);
    const randomInitial = pickRandomQuestion(pool, []);
    setCurrentTemplate(randomInitial);
    setSeenIds([randomInitial.id]);
  }, []);

  const handleSelectEntity = (entityId: string) => {
    setSurpriseMode(false);
    setSelectedEntity(entityId);
    const pool = getPool(entityId, false);
    const nextQ = pickRandomQuestion(pool, seenIds);
    setCurrentTemplate(nextQ);
    setSeenIds((prev) => (prev.includes(nextQ.id) ? [nextQ.id] : [...prev, nextQ.id]));
    setUserAnswer('');
    setEvaluation(null);
  };

  const handleNextRandom = () => {
    const pool = getPool(selectedEntity, surpriseMode);
    const unseenInPool = pool.filter((q) => !seenIds.includes(q.id));
    const resetPoolSeen = unseenInPool.length === 0 ? [currentTemplate.id] : seenIds;
    const nextQ = pickRandomQuestion(pool, resetPoolSeen);
    setCurrentTemplate(nextQ);
    if (surpriseMode) setSelectedEntity(nextQ.entity);
    setSeenIds((prev) =>
      unseenInPool.length === 0 ? [nextQ.id] : [...prev, nextQ.id]
    );
    setUserAnswer('');
    setEvaluation(null);
  };

  const handleToggleSurpriseMode = () => {
    const nextSurprise = !surpriseMode;
    setSurpriseMode(nextSurprise);
    const pool = getPool(selectedEntity, nextSurprise);
    const nextQ = pickRandomQuestion(pool, [currentTemplate.id]);
    setCurrentTemplate(nextQ);
    setSelectedEntity(nextQ.entity);
    setSeenIds([nextQ.id]);
    setUserAnswer('');
    setEvaluation(null);
  };

  const isGibberishOrSpam = (text: string): boolean => {
    const trimmed = text.trim();
    if (trimmed.length < 15) return true;
    const vowels = trimmed.match(/[aeiouáéíóúAEIOUÁÉÍÓÚ]/g) || [];
    const vowelRatio = vowels.length / trimmed.length;
    if (vowelRatio < 0.18 || vowelRatio > 0.65) return true;
    const cleanText = trimmed.toLowerCase().replace(/[^a-zñáéíóú]/g, '');
    const longConsonants = cleanText.match(/[^aeiouáéíóú]{5,}/g);
    if (longConsonants && longConsonants.length > 0) return true;
    const words = trimmed.split(/\s+/).filter((w) => w.length >= 2);
    if (words.length < 4) return true;
    return false;
  };

  const handleRunEvaluation = () => {
    if (!userAnswer.trim()) return;
    setIsAnalyzing(true);
    setEvaluation(null);

    setTimeout(() => {
      const text = userAnswer.trim();
      const lowerText = text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      if (isGibberishOrSpam(text)) {
        setEvaluation({
          score: 0,
          statusType: 'error',
          verdict:
            'DESCALIFICADO (0%) — Texto no válido o incoherente. El Jurado Evaluador requiere una respuesta formal redactada en español.',
          positives: ['Ninguno detectado.'],
          improvements: [
            'Redacta una respuesta estructurada indicando paso a paso qué harías ante el caso planteado.',
            'Puedes usar "Cargar Respuesta Modelo" para revisar cómo estructura el argumento un postulante ganador.',
          ],
        });
        setIsAnalyzing(false);
        return;
      }

      const words = text.split(/\s+/).filter((w) => w.length > 0);
      if (text.length < 55 || words.length < 10) {
        setEvaluation({
          score: 28,
          statusType: 'warning',
          verdict:
            'NO APTO (28%) — Respuesta demasiado breve para sustentar una entrevista personal CAS.',
          positives: ['Plantea una idea inicial comprensible.'],
          improvements: [
            'Desarrolla el paso a paso concreto de tu intervención (qué haces primero, a quién coordinas y cómo dejas constancia).',
            `Cita explícitamente el marco normativo clave: ${currentTemplate.idealLegalPoints.join(' o ')}.`,
          ],
        });
        setIsAnalyzing(false);
        return;
      }

      let score = 46;
      const positives: string[] = [
        'Redacción clara y articulación profesional adecuada ante el comité evaluador.',
      ];
      const improvements: string[] = [];

      // Keyword relevance for THIS specific random question
      const matchedKeywords = currentTemplate.matchKeywords.filter((kw) =>
        lowerText.includes(kw)
      );
      if (matchedKeywords.length >= 3) {
        score += 22;
        positives.push(
          `Excelente dominio técnico del caso específico (${matchedKeywords.slice(0, 4).join(', ')}).`
        );
      } else if (matchedKeywords.length >= 1) {
        score += 12;
        positives.push(
          `Incluye términos clave pertinentes al puesto (${matchedKeywords.join(', ')}).`
        );
        improvements.push(
          `Profundiza en los criterios centrales del jurado: ${currentTemplate.evaluationCriteria.join('; ')}.`
        );
      } else {
        improvements.push(
          `Conecta tu respuesta directamente con: ${currentTemplate.evaluationCriteria.join('; ')}.`
        );
      }

      // Citizen/service orientation
      if (
        /ciudadano|contribuyente|paciente|asegurado|usuario|administrado|estudiante|victima|servicio publico/.test(
          lowerText
        )
      ) {
        score += 8;
        positives.push('Muestra enfoque orientado al ciudadano y al interés público.');
      } else {
        improvements.push(
          'Destaca explícitamente el impacto positivo de tu decisión en el ciudadano o usuario final.'
        );
      }

      // Legal basis check
      if (
        /ley|decreto|d\.l\.|d\.s\.|norma|tuo|codigo|art\.|articulo|directiva|reglamento|iso|servir|27444|30225|27815|1412|1440|1441|1252|29944|29733|29783|30364|27785|1053|1327|28976|29414|27408/.test(
          lowerText
        )
      ) {
        score += 14;
        positives.push('Sustenta la respuesta en base legal y normatividad vigente del Estado peruano.');
      } else {
        improvements.push(
          `Incorpora respaldo normativo concreto: ${currentTemplate.idealLegalPoints.join(' / ')}.`
        );
      }

      if (text.length >= 180) score += 8;
      if (score > 98) score = 98;

      if (improvements.length === 0) {
        improvements.push(
          'Excelente nivel técnico. Practica ahora otra pregunta aleatoria para entrenar agilidad mental ante cambios de tema.'
        );
      }

      let verdict = '';
      let statusType: 'apto' | 'excelente' | 'warning' = 'apto';
      if (score >= 85) {
        statusType = 'excelente';
        verdict =
          'ALTO RENDIMIENTO — Respuesta sólida con nivel de cuadro de méritos para ganar la plaza.';
      } else if (score >= 62) {
        statusType = 'apto';
        verdict =
          'APTO CON OBSERVACIONES — Buen criterio práctico; reforzar la base legal te hará destacar sobre otros postulantes.';
      } else {
        statusType = 'warning';
        verdict =
          'REGULAR — Necesita mayor precisión técnica, orden en la ejecución y referencia normativa.';
      }

      setPracticedCount((c) => c + 1);
      setEvaluation({ score, statusType, verdict, positives, improvements });
      setIsAnalyzing(false);
    }, 650);
  };

  const handleReset = () => {
    setUserAnswer('');
    setEvaluation(null);
  };

  const activePool = getPool(selectedEntity, surpriseMode);
  const currentPosInPool = Math.max(
    1,
    activePool.findIndex((q) => q.id === currentTemplate.id) + 1
  );

  return (
    <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6">
      {/* Header and Entity Selector Tabs */}
      <div className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        {contextJob && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <span className="font-mono uppercase text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                Entrenamiento Contextual Activado
              </span>
              <p className="font-bold text-slate-900 dark:text-white">
                {contextJob.puesto || 'Convocatoria Seleccionada'}
                {contextJob.entidad ? ` — ${contextJob.entidad}` : ''}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-mono text-[10px] font-bold shrink-0">
              Rúbrica sugerida: {selectedEntity}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono font-semibold border border-slate-200 dark:border-slate-700 mb-2.5">
              <UserCheck size={15} className="text-emerald-700 dark:text-emerald-400" />
              <span>Banco de {QUESTION_BANK.length} Preguntas Reales · Modo Aleatorio</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
              Simulador de Entrevista de Selección CAS y Sector Público
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Cada turno sortea preguntas técnicas, casos prácticos y dilemas éticos reales formulados por jurados evaluadores del Estado peruano.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSurpriseMode}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer border ${
                surpriseMode
                  ? 'bg-amber-600 text-white border-amber-500 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500/60'
              }`}
              title="Sortear preguntas aleatorias de todas las entidades sin aviso previo"
            >
              <Sparkles size={14} />
              <span>{surpriseMode ? 'Modo Sorpresa: ON' : 'Modo Sorpresa'}</span>
            </button>
            {practicedCount > 0 && (
              <span className="px-2.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 font-mono text-xs font-bold">
                {practicedCount} evaluada{practicedCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Entity Selector Tabs (8 Peruvian Entities) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2.5">
            1. Selecciona la institución o especialidad ({ENTITIES.length} comités disponibles):
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ENTITIES.map((ent) => {
              const count = QUESTION_BANK.filter((q) => q.entity === ent.id).length;
              const isSelected = !surpriseMode && selectedEntity === ent.id;
              return (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() => handleSelectEntity(ent.id)}
                  className={`p-3 rounded-xl text-left transition-all cursor-pointer border flex flex-col justify-between gap-1 ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 border-emerald-600 dark:border-emerald-500 ring-1 ring-emerald-500 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-mono font-bold uppercase tracking-tight truncate ${
                        isSelected
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {ent.label}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shrink-0">
                      {count}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate">
                    {ent.role}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Official Random Question Box */}
      <div className="p-5 sm:p-6 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
              <Building2 size={15} />
              <span>
                Comité: {currentTemplate.entity} — {currentTemplate.role}
              </span>
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              #{currentPosInPool} de {activePool.length} · {currentTemplate.difficulty}
            </span>
          </div>

          <button
            type="button"
            onClick={handleNextRandom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Shuffle size={13} />
            <span>Otra pregunta aleatoria</span>
          </button>
        </div>

        <p className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-white leading-relaxed">
          &ldquo;{currentTemplate.question}&rdquo;
        </p>

        <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Criterios del jurado:
          </span>
          {currentTemplate.evaluationCriteria.map((c, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            >
              ✓ {c}
            </span>
          ))}
        </div>
      </div>

      {/* User Response Area */}
      <div className="space-y-4">
        <label className="block text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
          2. Redacta tu respuesta como si estuvieras frente al jurado evaluador:
        </label>
        <textarea
          rows={5}
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value)}
          placeholder="Escribe aquí tu respuesta sustentada con base legal, procedimiento paso a paso y enfoque al ciudadano..."
          className="w-full p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-sans leading-relaxed shadow-sm"
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setUserAnswer(currentTemplate.sampleModelAnswer)}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-400 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
          >
            <Lightbulb size={14} />
            <span>Cargar Respuesta Modelo ({currentTemplate.entity})</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNextRandom}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Shuffle size={14} />
              <span>Cambiar Pregunta</span>
            </button>
            {userAnswer && (
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-700 dark:text-rose-400 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        {/* Primary Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleRunEvaluation}
            disabled={!userAnswer.trim() || isAnalyzing}
            className="w-full h-14 px-8 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white font-bold text-base transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 size={20} className="animate-spin text-white" />
                <span>Analizando respuesta con rúbrica oficial del Estado...</span>
              </>
            ) : (
              <>
                <UserCheck size={20} />
                <span>Evaluar Respuesta y Simular Dictamen del Jurado</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Evaluation Report Result */}
      {evaluation && (
        <div
          className={`p-6 rounded-xl border space-y-4 animate-in fade-in duration-300 ${
            evaluation.statusType === 'error'
              ? 'border-rose-300 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/20'
              : evaluation.statusType === 'warning'
              ? 'border-amber-300 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/20'
              : evaluation.statusType === 'excelente'
              ? 'border-emerald-300 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/20'
              : 'border-sky-300 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/20'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-14 h-14 rounded-xl flex items-center justify-center font-bold font-mono text-xl border shrink-0 ${
                  evaluation.statusType === 'error'
                    ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                    : evaluation.statusType === 'warning'
                    ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-400 border-amber-300 dark:border-amber-800'
                    : evaluation.statusType === 'excelente'
                    ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                    : 'bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-400 border-sky-300 dark:border-sky-800'
                }`}
              >
                {evaluation.score}%
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide block">
                  Dictamen del Comité Evaluador
                </span>
                <span className="text-sm font-bold font-display text-slate-900 dark:text-white">
                  {evaluation.verdict}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextRandom}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              <Shuffle size={14} />
              <span>Siguiente Pregunta Aleatoria</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 size={16} />
                <span>Aspectos Positivos Destacados:</span>
              </span>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc list-inside">
                {evaluation.positives.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span
                className={`font-bold flex items-center gap-1.5 ${
                  evaluation.statusType === 'error'
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {evaluation.statusType === 'error' ? (
                  <XCircle size={16} />
                ) : (
                  <AlertTriangle size={16} />
                )}
                <span>
                  {evaluation.statusType === 'error'
                    ? 'Acción Requerida:'
                    : 'Recomendaciones de Mejora:'}
                </span>
              </span>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc list-inside">
                {evaluation.improvements.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
              Marco normativo clave de referencia:
            </span>
            <p className="text-slate-600 dark:text-slate-400">
              {currentTemplate.idealLegalPoints.join(' · ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
