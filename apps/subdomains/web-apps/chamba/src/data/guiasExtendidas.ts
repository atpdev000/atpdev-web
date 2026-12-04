import type { GuiaLaboral } from './guias';

export const GUIAS_EXTENDIDAS: GuiaLaboral[] = [
  {
    slug: 'como-llenar-anexos-cas-6-7-8-servir',
    title: 'Cómo Llenar y Firmar los Anexos CAS (Anexo 6, 7 y 8) y la Ficha Curricular sin Errores',
    metaTitle: 'Cómo Llenar Anexos CAS 6, 7 y 8 SERVIR sin Descalificación (2026) | Convocatorias Perú',
    description: 'Manual práctico paso a paso para completar la Ficha de Resumen Curricular y las Declaraciones Juradas CAS (Nepotismo, No Inhabilitación y RNSSC) con firma, huella y foliado correctos.',
    category: 'Convocatorias CAS',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-04-12',
    updatedAt: '2026-11-28',
    readTime: '8 min de lectura',
    keywords: [
      'anexo 6 cas como llenar',
      'anexo 7 declaracion jurada cas',
      'ficha curricular servir ejemplo',
      'foliado de expediente cas peru',
      'errores anexos convocatorias estado',
    ],
    summary: 'Más del 60% de los postulantes eliminados en la fase curricular caen por errores de forma en los anexos obligatorios. Aprende el llenado exacto, foliado en orden inverso y reglas de firma manuscrita o digital.',
    content: `
## 1. ¿Por qué los Anexos CAS eliminan a tantos postulantes?
En los concursos públicos bajo el **Decreto Legislativo N° 1057**, las bases tienen carácter vinculante. Esto significa que el Comité de Selección no puede subsanar ni presumir datos omitidos: si falta una firma, una fecha, el código del proceso o una casilla marcada en una Declaración Jurada, el resultado es **NO APTO** inmediato.

---

## 2. Desglose de los 4 formatos más exigidos en todo el Estado
Aunque la numeración varía ligeramente entre ministerios, municipalidades y organismos autónomos, casi todas las bases piden estos cuatro documentos:

1. **Ficha de Resumen Curricular (Anexo 5 o Anexo 6):** Resume en tablas tu formación académica, experiencia general, experiencia específica y cursos. **Regla de oro:** cada fila declarada debe tener exactamente el mismo periodo de fechas que el certificado adjunto y el número de folio donde se ubica el sustento.
2. **Declaración Jurada de Cumplimiento y No Impedimentos (Anexo 7):** Declaras bajo responsabilidad penal (Art. 411 del Código Penal) no tener antecedentes penales, judiciales ni policiales, no figurar en el **RNSSC** (Registro Nacional de Sanciones contra Servidores Civiles), ni en el **REDAM** (Registro de Deudores Alimentarios Morosos).
3. **Declaración Jurada de Ausencia de Nepotismo (Ley N° 26771):** Debes marcar explícitamente **"SÍ"** o **"NO"** respecto a parientes hasta el cuarto grado de consanguinidad y segundo de afinidad en la entidad. Dejar la casilla en blanco equivale a descalificación.
4. **Declaración Jurada de No Doble Percepción del Estado:** Conforme al Art. 40 de la Constitución y la Ley Marco del Empleo Público, ningún servidor puede percibir dos remuneraciones del Estado salvo función docente o dietas permitidas.

---

## 3. Reglas exactas de Firma, Huella y Foliado
* **Firma manuscrita:** Imprime los anexos, firma con lapicero de tinta azul (para distinguir fácilmente que no es una fotocopia) y coloca tu huella dactilar del índice derecho si el formato incluye recuadro de huella.
* **Firma digital válida:** Solo si las bases lo autorizan expresamente, puedes firmar con DNI electrónico (DNIe) o certificado digital acreditado por INDECOPI (Refirma PDF). **Nunca pegues una foto recortada de tu firma en Word.**
* **Foliado de atrás hacia adelante:** Salvo indicación distinta en las bases, se numera empezando por el **folio 1 en la última página** del expediente (el último certificado) hasta llegar al número más alto en la primera página (la carta de presentación o anexo inicial). Escribe los números en la esquina superior derecha, sin enmendaduras ni corrector líquido.

---

## 4. Lista de verificación antes de enviar el PDF
* Comprueba que el **nombre del archivo PDF** cumpla la nomenclatura pedida (ejemplo: \`CAS-015-2026_APELLIDOS_NOMBRES.pdf\`).
* Verifica que el peso total no exceda el límite de la mesa de partes virtual (usualmente 10 MB o 20 MB).
* Confirma que el código exacto de la convocatoria y la denominación del puesto coincidan letra por letra con las bases publicadas.
`,
    faqs: [
      {
        question: '¿Puedo llenar los anexos CAS en computadora y solo firmarlos a mano?',
        answer: 'Sí, de hecho es lo más recomendable porque garantiza legibilidad total. Llena todos los cuadros en Word o PDF editable, imprime, firma con lapicero azul, coloca tu huella si corresponde y escanea a 150–200 DPI en un solo PDF nítido.',
      },
      {
        question: '¿Qué pasa si olvido numerar una hoja en el foliado?',
        answer: 'No uses corrector líquido ni taches números; eso invalida el foliado en muchas entidades. Si te faltó una hoja antes de entregar, vuelve a imprimir o renumera limpiamente el juego completo.',
      },
      {
        question: '¿Si no tengo parientes en la entidad debo dejar vacío el Anexo de Nepotismo?',
        answer: 'Nunca lo dejes vacío. Debes marcar expresamente la opción "NO tengo parientes", colocar fecha, firma y DNI. Dejarlo sin marcar es causal frecuente de descalificación.',
      },
    ],
    relatedTools: [
      { label: 'Plantillas y Anexos SERVIR', href: '/plantillas-anexos', description: 'Descarga y estructura tus formatos oficiales antes de postular.' },
      { label: 'Generador de CV Formato SERVIR', href: '/crear-cv-cas', description: 'Crea tu hoja de vida lista para anexar en formato A4.' },
    ],
  },
  {
    slug: 'como-acreditar-experiencia-laboral-servir',
    title: 'Cómo Calcular y Acreditar Experiencia General y Específica en SERVIR (2026)',
    metaTitle: 'Cálculo de Experiencia General y Específica SERVIR: Prácticas y Órdenes de Servicio | Convocatorias Perú',
    description: 'Descubre desde qué fecha cuenta la experiencia general según SERVIR, cómo sumar prácticas pre y profesionales (D.L. 1401), órdenes de servicio y cómo evitar traslapes de fechas.',
    category: 'Hojas de Vida',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-04-20',
    updatedAt: '2026-11-29',
    readTime: '9 min de lectura',
    keywords: [
      'experiencia general y especifica servir',
      'constancia de egresado servir',
      'practicas preprofesionales cuentan como experiencia cas',
      'acreditar ordenes de servicio experiencia',
      'traslape experiencia laboral servir',
    ],
    summary: 'El cálculo incorrecto de la fecha de egreso o adjuntar contratos sin conformidad hace perder años válidos de experiencia. Domina los criterios oficiales de la Directiva de SERVIR sobre cómputo de experiencia.',
    content: `
## 1. Diferencia entre Experiencia General y Experiencia Específica
Según la **Directiva N° 001-2022-SERVIR-GDSRH** y sus modificatorias vigentes:
* **Experiencia General:** Es el tiempo total laborado en cualquier sector (público o privado), independientemente del puesto, **contabilizado a partir de la fecha de egreso** de la formación técnica o universitaria exigida en el perfil (salvo puestos de nivel auxiliar o secundaria).
* **Experiencia Específica:** Forma parte de la experiencia general y comprende únicamente los periodos en los que realizaste **funciones equivalentes o directamente relacionadas** a la materia del puesto convocado (y en el nivel mínimo exigido: auxiliar, asistente, analista o especialista).

---

## 2. ¿Por qué es obligatoria la Constancia de Egreso?
Uno de los errores más costosos ocurre cuando un bachiller o titulado solo adjunta su diploma de grado:
* Si **adjuntas Constancia de Egreso** (por ejemplo, egresado el 15/12/2021), el jurado cuenta tu experiencia desde esa fecha.
* Si **NO adjuntas Constancia de Egreso**, el jurado está obligado a contar tu experiencia recién desde la fecha de expedición de tu **Grado de Bachiller o Título** (por ejemplo, 20/08/2023), haciéndote perder casi dos años completos de trabajo real.

---

## 3. ¿Cuentan las Prácticas Preprofesionales y Profesionales?
Con la **Ley N° 31396**, se modificaron las reglas a favor de los jóvenes profesionales:
1. **Prácticas Preprofesionales:** Se reconocen como experiencia laboral general **hasta por un máximo de 1 año** (cuando se realizaron durante el último año o últimos dos años de estudios, según convenio válido y certificado de prácticas).
2. **Prácticas Profesionales:** Se reconocen íntegramente como experiencia laboral general y específica (si las funciones coinciden con el puesto) hasta por el máximo legal de 24 meses tras el egreso.

---

## 4. Documentos válidos para acreditar experiencia (y cuáles rechazan)
| Tipo de vínculo | Documento que SÍ acepta el jurado | Documento que suelen RECHAZAR |
| :--- | :--- | :--- |
| **Planilla privada o CAS** | Certificado o Constancia de Trabajo con fecha exacta de inicio y término (día/mes/año), cargo y firma de RR.HH. | Solo boletas aisladas o contratos sin fecha de cese. |
| **Locación de Servicios (Terceros)** | **Orden de Servicio + Acta de Conformidad** (o Constancia de Prestación emitida por Logística/Administración). | Solo Recibos por Honorarios (RxH) o la Orden de Servicio sin conformidad. |
| **Designación / Cargo Directivo** | Resolución de designación **y** Resolución de cese (o constancia de continuidad si sigues activo). | Solo la resolución de inicio sin probar cuánto duró el encargo. |

---

## 5. Cuidado con los periodos traslapados
Si trabajaste en dos entidades simultáneamente (por ejemplo, de enero a junio de 2025 en la Entidad A y de marzo a agosto de 2025 en la Entidad B), **los meses superpuestos (marzo–junio) se contabilizan UNA SOLA VEZ**, nunca al doble. Suma tus meses reales en una hoja aparte antes de postular.
`,
    faqs: [
      {
        question: '¿Los Recibos por Honorarios sirven por sí solos para acreditar experiencia CAS?',
        answer: 'No. Por criterio reiterado de SERVIR, los Recibos por Honorarios solo prueban un pago tributario, no la ejecución efectiva ni las funciones del servicio. Debes adjuntar Constancia de Prestación o la Orden de Servicio acompañada de su Conformidad.',
      },
      {
        question: '¿Si sigo trabajando actualmente, cómo acredito la fecha de fin?',
        answer: 'Solicita una Constancia de Trabajo actualizada que indique "laborando desde el DD/MM/AAAA hasta la actualidad", emitida con fecha reciente (el cómputo se cerrará en la fecha de emisión de la constancia).',
      },
      {
        question: '¿La experiencia en el sector privado cuenta para experiencia específica en el Estado?',
        answer: 'Sí, salvo que las bases indiquen expresamente un subrequisito de "X años de experiencia específica en el sector público". Verifica siempre esa distinción en el perfil del puesto.',
      },
    ],
    relatedTools: [
      { label: 'Evaluador de CV contra Bases', href: '/match-cv', description: 'Cruza tus años de experiencia con cientos de convocatorias activas.' },
      { label: 'Generador de CV SERVIR', href: '/crear-cv-cas', description: 'Ordena tus experiencias con fechas exactas y formato oficial.' },
    ],
  },
  {
    slug: 'bonificaciones-puntaje-concursos-publicos-peru',
    title: 'Bonificaciones de Puntaje en Concursos Públicos: 15% CONADIS, 10% FF.AA. y Deportistas',
    metaTitle: 'Bonificaciones CAS Perú: 15% Discapacidad CONADIS y 10% Licenciados FF.AA. | Convocatorias Perú',
    description: 'Conoce cómo solicitar y acreditar legalmente las bonificaciones del 15% por discapacidad (Ley 29973), 10% para Licenciados de las Fuerzas Armadas (Ley 29248) y Deportistas Calificados.',
    category: 'Derechos Laborales',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-05-03',
    updatedAt: '2026-11-28',
    readTime: '6 min de lectura',
    keywords: [
      'bonificacion 15 porciento conadis cas',
      'bonificacion 10 porciento licenciados fuerzas armadas',
      'bonificacion deportista calificado servir',
      'como pedir bonificacion concurso publico peru',
    ],
    summary: 'Las bonificaciones legales pueden darte la ventaja decisiva en el cuadro de méritos final, pero se pierden si no las declaras y acreditas en el momento exacto de la postulación.',
    content: `
## 1. ¿Cómo funcionan las bonificaciones legales en concursos del Estado?
La legislación peruana obliga a todas las entidades públicas (ministerios, municipalidades, Poder Judicial, EsSalud, SUNAT, universidades nacionales) a otorgar bonificaciones porcentuales adicionales al postulante que **haya aprobado previamente todas las etapas eliminatorias** (evaluación curricular, técnica y entrevista).

---

## 2. Tabla oficial de bonificaciones vigentes en Perú
| Beneficiario | Bonificación | Base Legal | Sobre qué puntaje se aplica |
| :--- | :---: | :--- | :--- |
| **Persona con Discapacidad** | **+15%** | Ley N° 29973 (Art. 48) | Sobre el **puntaje final total** obtenido. |
| **Licenciado de las FF.AA.** | **+10%** | Ley N° 29248 y R.P.E. N° 330-2017-SERVIR | Sobre el **puntaje final total** obtenido. |
| **Deportista Calificado de Alto Nivel** | **+4% a +20%** | Ley N° 27674 | Sobre el puntaje de **evaluación curricular** (según nivel 1 al 5). |

> **Importante:** Las bonificaciones por Discapacidad (15%) y por Licenciado de las FF.AA. (10%) **son acumulables** si el postulante cumple ambos supuestos y los acredita debidamente.

---

## 3. Documentos obligatorios para que no te la nieguen
1. **Para el 15% por Discapacidad:** Debes adjuntar copia legible de tu **Resolución Ejecutiva de Inscripción o Carné vigente emitido por CONADIS** (o Certificado de Discapacidad expedido por hospital autorizado conforme a la Ley N° 29973). Además, debes marcar la casilla correspondiente en la ficha de postulación.
2. **Para el 10% por Licenciado de las FF.AA.:** Adjunta tu **documento oficial emitido por la autoridad competente (Ejército, Marina o Fuerza Aérea)** que acredite haber cumplido el Servicio Militar Acuartelado o No Acuartelado. La libreta militar antigua sin constancia de licenciamiento suele ser observada.
3. **Para Deportista Calificado:** Adjunta la constancia vigente emitida por el **Instituto Peruano del Deporte (IPD)** precisando tu nivel competitivo.

---

## 4. ¿Cuándo debe presentarse el documento?
**Siempre en la etapa de inscripción / presentación del expediente curricular.** Si olvidas adjuntar tu carné CONADIS o constancia de licenciado al postular y lo presentas recién después de la entrevista o al ver el cuadro de méritos, la entidad lo declarará improcedente por extemporáneo.
`,
    faqs: [
      {
        question: '¿La bonificación del 15% me ayuda a aprobar si jalé la entrevista personal?',
        answer: 'No. Primero debes alcanzar el puntaje mínimo aprobatorio en cada etapa (curricular, conocimientos y entrevista). Una vez que resultas APTO en todas las fases, la bonificación del 15% se suma sobre tu puntaje final total.',
      },
      {
        question: '¿Qué hago si acredité mi carné CONADIS en mi expediente pero el comité no me sumó el 15%?',
        answer: 'Presenta de inmediato un escrito de rectificación o recurso de reconsideración/apelación ante la Oficina de Recursos Humanos dentro del plazo legal (15 días hábiles desde la publicación de resultados), adjuntando el cargo de tu postulación.',
      },
    ],
    relatedTools: [
      { label: 'Buscador de Convocatorias CAS', href: '/empleos', description: 'Filtra convocatorias vigentes en todo el Perú.' },
      { label: 'Simulador de Entrevista CAS', href: '/simulador-entrevista-ia', description: 'Asegura tu puntaje aprobatorio en la entrevista personal.' },
    ],
  },
  {
    slug: 'guia-postular-convocatorias-sunat-2026',
    title: 'Guía para Postular a Convocatorias SUNAT 2026: Requisitos, Evaluaciones y Sueldos',
    metaTitle: 'Cómo Postular a SUNAT 2026: Convocatorias CAS, 728, Examen y Entrevista | Convocatorias Perú',
    description: 'Todo lo que necesitas saber para ingresar a trabajar a la SUNAT: portal Únete SUNAT, cursos CAT/CAAT, pruebas de integridad, evaluación técnica y estructura salarial.',
    category: 'Convocatorias CAS',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-05-18',
    updatedAt: '2026-11-30',
    readTime: '8 min de lectura',
    keywords: [
      'convocatorias sunat 2026',
      'como trabajar en sunat requisitos',
      'curso aduanero tributario cat sunat',
      'examen conocimientos sunat',
      'sueldos sunat 728 cas',
    ],
    summary: 'La SUNAT es una de las entidades mejor remuneradas del Perú bajo D.L. 728 y CAS. Aprende cómo funcionan sus filtros virtuales, la prueba de integridad y qué estudia todo ingresante.',
    content: `
## 1. Modalidades de ingreso a la SUNAT
La Superintendencia Nacional de Aduanas y de Administración Tributaria contrata personal por tres vías principales:
1. **Concursos D.L. 728 (Plazo Indeterminado):** Ofrecen estabilidad, gratificaciones completas (julio y diciembre), CTS, asignación familiar y línea de carrera. Muchos ingresos masivos para jóvenes profesionales se realizan mediante el **Curso Aduanero y Tributario (CAT)**.
2. **Convocatorias CAS (D.L. 1057):** Dirigidas a especialistas en TI, analistas de datos, abogados tributaristas, contadores, orientadores y gestores de cobranza, con sueldos competitivos entre **S/ 3,500 y S/ 11,000**.
3. **Prácticas Preprofesionales y Profesionales (D.L. 1401):** Excelente puerta de entrada para estudiantes y egresados de Contabilidad, Derecho, Economía, Administración e Ingeniería de Sistemas.

---

## 2. Etapas reales de un proceso de selección en SUNAT
A diferencia de municipalidades pequeñas, SUNAT aplica filtros estrictamente automatizados en su plataforma **Únete a la SUNAT**:
* **Inscripción virtual única:** Llenas tu ficha digital declarando estudios, cursos y experiencia; cualquier error de tipeo en fechas puede excluirte automáticamente.
* **Evaluación de Integridad y Psicotécnica:** Evalúa honestidad, razonamiento lógico, comprensión verbal y apego a normas éticas. **Contesta con coherencia total:** el sistema detecta respuestas contradictorias.
* **Evaluación Técnica / Conocimientos:** Incluye preguntas de Código Tributario, Ley del IGV, Impuesto a la Renta, Ley General de Aduanas (D.L. 1053), TUO de la Ley N° 27444 o conocimientos técnicos de tu especialidad (SQL, redes, auditoría, finanzas).
* **Evaluación Curricular Documentada:** Recién tras aprobar las pruebas técnicas te solicitan subir los PDFs sustentatorios de todo lo declarado al inicio.
* **Entrevista Personal por Competencias:** Jurado integrado por representantes del área usuaria y Recursos Humanos, enfocado en casos prácticos y enfoque al contribuyente.

---

## 3. Consejos clave para aprobar la postulación en SUNAT
* **No infles tu ficha inicial:** Todo lo que declares en el formulario web deberá sustentarse con PDF exactos luego; una sola inconsistencia implica eliminación por declaración inexacta.
* **Domina la cultura de servicio al contribuyente:** En la entrevista, equilibra siempre la firmeza técnica normativa con el trato respetuoso y la facilitación del cumplimiento voluntario.
* **Prepara tu entorno para pruebas virtuales:** Usa conexión por cable Ethernet, cámara funcional y ambiente silencioso, ya que el sistema de monitoreo en línea anula el examen si detecta cambios de pestaña o terceros en cámara.
`,
    faqs: [
      {
        question: '¿Necesito experiencia previa para postular al Curso Aduanero y Tributario (CAT) de SUNAT?',
        answer: 'Generalmente las convocatorias del CAT están diseñadas para egresados o bachilleres recientes sin exigir años previos de experiencia específica, priorizando el rendimiento en las pruebas de aptitud, integridad y conocimientos.',
      },
      {
        question: '¿Puedo postular a SUNAT desde provincia?',
        answer: 'Sí. SUNAT convoca plazas descentralizadas para intendencias de Lima, Callao, Arequipa, Trujillo, Piura, Cusco, Chiclayo, Tacna, Puno, Iquitos y puestos de control fronterizo.',
      },
    ],
    relatedTools: [
      { label: 'Convocatorias Vigentes SUNAT', href: '/entidad/sunat', description: 'Revisa si existen plazas abiertas hoy en SUNAT.' },
      { label: 'Simulador de Entrevista SUNAT', href: '/simulador-entrevista-ia?entidad=SUNAT', description: 'Practica preguntas reales de comités evaluadores de SUNAT.' },
    ],
  },
  {
    slug: 'guia-postular-poder-judicial-cas-728',
    title: 'Cómo Postular al Poder Judicial (CAS y D.L. 728): PUESTO, SIJ y Criterios del Jurado',
    metaTitle: 'Convocatorias Poder Judicial 2026: Guía PUESTO, CAS, 728 y Entrevista | Convocatorias Perú',
    description: 'Aprende a postular correctamente a las Cortes Superiores del Poder Judicial mediante el aplicativo PUESTO: puestos más demandados, temario jurídico y errores comunes.',
    category: 'Convocatorias CAS',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-06-02',
    updatedAt: '2026-11-30',
    readTime: '7 min de lectura',
    keywords: [
      'convocatorias poder judicial 2026',
      'aplicativo puesto poder judicial',
      'asistente jurisdiccional requisitos',
      'especialista judicial de juzgado cas 728',
      'examen poder judicial balotario',
    ],
    summary: 'El Poder Judicial es uno de los mayores empleadores del Estado en las 35 Cortes Superiores del país. Domina el registro en PUESTO, los requisitos de Derecho/Administración y el examen técnico.',
    content: `
## 1. Perfiles más convocados en el Poder Judicial
Las 35 Cortes Superiores de Justicia y la Gerencia General publican cada mes cientos de plazas bajo **CAS 1057** y **D.L. 728** en perfiles como:
* **Especialista Judicial de Juzgado / Sala** (Abogado titulado, colegiado y habilitado).
* **Asistente Jurisdiccional y Asistente de Comunicaciones** (Estudiantes de últimos ciclos, egresados o bachilleres en Derecho).
* **Resguardo, Custodia y Vigilancia / Choferes / Auxiliares Administrativos** (Secundaria completa o técnicos).
* **Psicólogos, Trabajadores Sociales, Contadores e Ingenieros de Sistemas** (Equipos multidisciplinarios de Familia y soporte del SIJ/EJE).

---

## 2. Cómo usar sin errores el aplicativo oficial PUESTO
Casi todas las postulaciones del Poder Judicial se gestionan en el **Aplicativo de Postulación, Selección y Evaluación de Personal (PUESTO)**:
1. **Registra tus datos con tu DNI vigente** y verifica que tu correo personal esté bien escrito (las notificaciones de citas virtuales llegan allí).
2. **Solo puedes postular a UN código por convocatoria:** Si intentas registrar dos códigos dentro del mismo concurso, el sistema te descalifica automáticamente en ambos.
3. **Adjunta tu habilitación del Colegio de Abogados vigente** (para plazas que exigen título y colegiatura). Las constancias vencidas por un solo día causan descalificación.

---

## 3. Qué evalúan en el examen técnico y la entrevista
* **Especialidad procesal:** Código Procesal Penal (NCPP), Código Procesal Civil, Nueva Ley Procesal del Trabajo (Ley N° 29497) o Ley N° 30364 de Violencia contra la Mujer, según el módulo al que postules.
* **Manejo de sistemas judiciales:** Conocer cómo operan el **SIJ** (Sistema Integrado Judicial), el **SINOE** (notificaciones electrónicas) y el **EJE** (Expediente Judicial Electrónico) te otorga ventaja directa en entrevista.
* **Ética e imparcialidad:** El jurado evalúa tu criterio frente a presiones externas, reserva procesal y trato digno al litigante.
`,
    faqs: [
      {
        question: '¿Las convocatorias D.L. 728 a plazo fijo del Poder Judicial tienen CTS y gratificaciones?',
        answer: 'Sí. Incluso los contratos D.L. 728 por suplencia o servicio específico gozan de gratificaciones completas en julio y diciembre, depósito de CTS y asignación familiar conforme a ley.',
      },
      {
        question: '¿Puedo postular siendo estudiante de Derecho de 8vo o 9no ciclo?',
        answer: 'Sí, para cargos de Auxiliar Judicial, Asistente de Atención al Público o Asistente Jurisdiccional muchas bases aceptan estudios universitarios desde el 6to u 8vo ciclo acreditados con constancia oficial de estudios.',
      },
    ],
    relatedTools: [
      { label: 'Convocatorias del Poder Judicial', href: '/entidad/poder-judicial', description: 'Explora las plazas vigentes en Cortes Superiores de todo el país.' },
      { label: 'Simulador de Entrevista Poder Judicial', href: '/simulador-entrevista-ia?entidad=Poder+Judicial', description: 'Entrena casos reales de LPAG, SIJ y ética judicial.' },
    ],
  },
  {
    slug: 'convocatorias-essalud-minsa-salud-2026',
    title: 'Convocatorias EsSalud y MINSA 2026: SERUMS, Colegiatura, Habilitación y Puntaje',
    metaTitle: 'Convocatorias EsSalud y MINSA 2026: Requisitos SERUMS, Salud y Sueldos | Convocatorias Perú',
    description: 'Guía especializada para médicos, enfermeros, obstetras, biólogos, tecnólogos y técnicos en enfermería que postulan a EsSalud, hospitales MINSA y Redes de Salud.',
    category: 'Convocatorias CAS',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-06-15',
    updatedAt: '2026-11-29',
    readTime: '7 min de lectura',
    keywords: [
      'convocatorias essalud 2026',
      'convocatorias minsa redes de salud',
      'resolucion serums requisito cas',
      'enfermeria convocatorias estado peru',
      'sice essalud postulacion',
    ],
    summary: 'El sector salud concentra uno de los mayores volúmenes de vacantes en todo el Perú. Conoce los requisitos obligatorios de SERUMS, RNE, habilitación y cómo destacar en EsSalud y MINSA.',
    content: `
## 1. Requisitos indispensables para profesionales de la salud
En concursos de **EsSalud**, **MINSA**, **DIRESA**, **GERESA** y **Redes de Salud**, los cuatro documentos eliminatorios que nunca pueden faltar son:
1. **Título Profesional registrado en SUNEDU** (o Título Técnico a nombre de la Nación para Técnicos en Enfermería, Farmacia o Laboratorio).
2. **Resolución de Término del SERUMS:** Obligatoria por la Ley N° 23330 para médicos, enfermeros, obstetras, odontólogos, químicos farmacéuticos, nutricionistas, biólogos, psicólogos y tecnólogos médicos. **No basta la constancia de inicio; debe ser la Resolución Directoral de Término.**
3. **Constancia de Colegiatura y Habilitación Vigente:** Emitida por el colegio profesional respectivo (CMP, CEP, COP, etc.) vigente a la fecha de inscripción.
4. **Registro Nacional de Especialista (RNE):** Exigible únicamente para plazas de médicos especialistas o enfermeras especialistas (UCI, Centro Quirúrgico, Emergencias).

---

## 2. Cómo postular en EsSalud (Sistema SISE) vs Redes MINSA
* **EsSalud:** Publica plazas CAS y D.L. 728 (plazo indeterminado o suplencia) a través de su Sistema de Selección de Personal (**SISE**). El proceso incluye evaluación psicotécnica, conocimientos clínicos/administrativos, revisión curricular y entrevista.
* **MINSA / Redes de Salud / Hospitales Regionales:** Suelen recibir expedientes foliados de forma virtual o presencial en mesa de partes, otorgando puntaje adicional por experiencia en establecimientos de salud de nivel I-3, I-4, II o III y cursos actualizados en los últimos 5 años.

---

## 3. Capacitaciones que más suman puntaje en salud
* Soporte Vital Básico y Avanzado (**BLS / ACLS**).
* Gestión de Servicios de Salud, Auditoría Médica y Calidad (SUSALUD).
* Bioseguridad hospitalaria, inmunizaciones, telemedicina y manejo del sistema **HIS-MINSA** o **ESSI** (EsSalud).
`,
    faqs: [
      {
        question: '¿El año de SERUMS cuenta como experiencia laboral para convocatorias CAS?',
        answer: 'Sí. Según los lineamientos de SERVIR y el MINSA, el periodo efectivamente cumplido del SERUMS se contabiliza como 1 año de experiencia general y específica en salud.',
      },
      {
        question: '¿Un Técnico en Enfermería necesita SERUMS?',
        answer: 'No. El SERUMS aplica exclusivamente a profesionales universitarios de ciencias de la salud. Los técnicos solo requieren título a nombre de la Nación y experiencia/cursos según bases.',
      },
    ],
    relatedTools: [
      { label: 'Convocatorias en EsSalud', href: '/entidad/essalud', description: 'Revisa convocatorias activas en redes asistenciales de EsSalud.' },
      { label: 'Simulador de Entrevista Salud', href: '/simulador-entrevista-ia?entidad=EsSalud', description: 'Practica preguntas sobre triaje, bioseguridad, SUSALUD y farmacia.' },
    ],
  },
  {
    slug: 'convocatorias-minedu-ugel-dre-peru',
    title: 'Guía de Convocatorias MINEDU, UGEL y DRE: Plazas Administrativas, Especialistas y Auxiliares',
    metaTitle: 'Convocatorias MINEDU y UGEL 2026: Plazas CAS, Intervenciones Pedagógicas y Requisitos | Convocatorias Perú',
    description: 'Descubre qué plazas CAS convocan las UGEL, DRE y el MINEDU cada año (Psicólogos JEC, Coordinadores, CIST, Auxiliares y Administrativos) y cómo superar su evaluación.',
    category: 'Convocatorias CAS',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-06-28',
    updatedAt: '2026-11-29',
    readTime: '7 min de lectura',
    keywords: [
      'convocatorias ugel 2026',
      'convocatorias minedu cas intervenciones pedagogicas',
      'cist ugel requisitos',
      'psicologo jec convocatoria cas',
      'personal vigilancia colegio ugel',
    ],
    summary: 'Las más de 220 UGEL del país y el MINEDU publican miles de plazas CAS al año en intervenciones pedagógicas y gestión administrativa. Conoce los perfiles y qué valida cada comité.',
    content: `
## 1. Tipos de convocatorias en el sector Educación
El sector Educación ofrece oportunidades tanto para docentes como para profesionales de otras carreras (psicólogos, ingenieros, contadores, administradores, técnicos y personal de apoyo):
1. **Intervenciones Pedagógicas (UGEL / DRE):** Contratos CAS financiados anualmente para colegios de Jornada Escolar Completa (**JEC**), Centros de Educación Básica Especial (**CEBE**), **SAANEE** y acompañamiento pedagógico. Destacan puestos como Psicólogo Escolar, Coordinador de Innovación y Soporte Tecnológico (**CIST**), Personal de Vigilancia y Mantenimiento.
2. **Sede Central MINEDU y PRONIED / PRONABEC:** Plazas especializadas de alto sueldo para analistas presupuestales, arquitectos, ingenieros civiles, abogados y especialistas en políticas educativas.
3. **Personal Administrativo D.L. 276 (Reemplazo/Contrato):** Oficinistas, secretarias y trabajadores de servicio en instituciones educativas públicas.

---

## 2. Filtros críticos en UGEL y DRE
* **Verificación obligatoria en Registro de Sancionados por Delitos contra Menores (Ley N° 29988):** Ninguna persona condenada o procesada por delitos contra la libertad sexual, terrorismo o tráfico ilícito de drogas puede trabajar en colegios o UGEL.
* **Experiencia en el sector Educación:** Para cargos como Psicólogo JEC o CIST, las bases valoran especialmente experiencia previa en instituciones educativas públicas o privadas y manejo del portal **SíseVe** o **SIAGIE**.
* **Cronogramas exprés:** Muchas UGEL dan solo 2 a 3 días hábiles para presentar el expediente. Revisar diariamente las plazas de tu región marca la diferencia.
`,
    faqs: [
      {
        question: '¿Necesito ser docente para postular a una convocatoria CAS en una UGEL?',
        answer: 'No. Más de la mitad de las plazas CAS en UGEL y MINEDU están abiertas a administradores, contadores, abogados, ingenieros de sistemas, psicólogos, arquitectos y técnicos administrativos.',
      },
      {
        question: '¿Qué hace un CIST en un colegio JEC?',
        answer: 'El Coordinador de Innovación y Soporte Tecnológico brinda soporte a las aulas de innovación, redes, tabletas y capacitación digital a docentes; suele requerir carrera técnica o universitaria en Computación, Informática o Ingeniería de Sistemas.',
      },
    ],
    relatedTools: [
      { label: 'Convocatorias MINEDU', href: '/entidad/minedu', description: 'Consulta las convocatorias activas en el Ministerio de Educación.' },
      { label: 'Simulador de Entrevista MINEDU', href: '/simulador-entrevista-ia?entidad=MINEDU', description: 'Entrena casos reales de presupuesto escolar, SíseVe y gestión UGEL.' },
    ],
  },
  {
    slug: 'practicas-preprofesionales-profesionales-estado-dl-1401',
    title: 'Prácticas Preprofesionales y Profesionales en el Estado (D.L. 1401): Guía Completa 2026',
    metaTitle: 'Prácticas en el Estado Perú (D.L. 1401): Subvención, Carta y Requisitos 2026 | Convocatorias Perú',
    description: 'Todo sobre las prácticas pre y profesionales en ministerios y entidades públicas: jornada de 30 o 48 horas, subvención mínima, media subvención cada 6 meses y carta de presentación.',
    category: 'Regímenes Laborales',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-07-10',
    updatedAt: '2026-11-28',
    readTime: '7 min de lectura',
    keywords: [
      'practicas preprofesionales estado peru dl 1401',
      'practicas profesionales estado subvencion',
      'carta de presentacion practicas servir',
      'beneficios practicantes sector publico',
    ],
    summary: 'Hacer prácticas en una entidad pública bajo el D.L. 1401 te da subvención formal, seguro médico privado, descanso pagado y experiencia reconocida oficialmente para futuras convocatorias CAS.',
    content: `
## 1. Diferencias clave entre Prácticas Preprofesionales y Profesionales (D.L. 1401)
| Característica | Prácticas Preprofesionales | Prácticas Profesionales |
| :--- | :--- | :--- |
| **Quiénes postulan** | Estudiantes de últimos 2 años de universidad o último año de instituto/CETPRO. | Egresados (universidad o instituto) dentro de los **24 meses** posteriores al egreso y sin título aún (o según bases). |
| **Jornada máxima** | **6 horas diarias / 30 horas semanales**. | **8 horas diarias / 48 horas semanales**. |
| **Subvención económica** | Proporcional a las horas (en muchas entidades equivale a 1 RMV completa o S/ 1,130–1,400). | No menor a **1 Remuneración Mínima Vital** (en ministerios suele oscilar entre S/ 1,200 y S/ 2,000). |
| **Duración máxima** | Hasta adquirir la condición de egresado. | Hasta **24 meses** acumulados en el sector público. |

---

## 2. Derechos obligatorios del practicante en el Estado
1. **Media subvención económica adicional** por cada 6 meses de duración continua del convenio.
2. **15 días de descanso subvencionado** cuando la duración de las prácticas supera los 12 meses.
3. **Seguro médico privado** (FOLA o equivalente) cubierto al 100% por la entidad pública.
4. **Certificado oficial de prácticas**, válido como experiencia laboral general y específica ante SERVIR conforme a la Ley N° 31396.

---

## 3. Documentos indispensables para postular
* **Carta de Presentación** emitida por tu Facultad o Instituto (para preprofesionales) o **Constancia de Egresado** (para profesionales) indicando ciclo/fecha exacta.
* **Orden de mérito (Tercio / Quinto Superior):** No es obligatorio en todas las plazas, pero cuando lo tienes suma puntaje adicional o sirve de criterio de desempate en entidades top como BCRP, MEF, SBS, OSINERGMIN y SUNAT.
`,
    faqs: [
      {
        question: '¿Si ya obtuve mi Título Profesional puedo postular a prácticas profesionales del Estado?',
        answer: 'No. Conforme al D.L. 1401, las prácticas profesionales están destinadas únicamente a egresados o bachilleres que aún no han obtenido el título profesional y dentro de los 24 meses de egresados.',
      },
      {
        question: '¿A los practicantes del Estado les descuentan AFP u ONP?',
        answer: 'No. Al ser una modalidad formativa y no un contrato laboral tradicional, la subvención económica no está sujeta a descuentos obligatorios de AFP/ONP ni impuesto a la renta de 5ta categoría.',
      },
    ],
    relatedTools: [
      { label: 'Convocatorias de Prácticas Vigentes', href: '/convocatorias/practicas', description: 'Explora las plazas de prácticas pre y profesionales abiertas hoy.' },
      { label: 'Creador de CV para Practicantes', href: '/crear-cv-cas', description: 'Destaca tu formación, cursos y proyectos universitarios en A4.' },
    ],
  },
  {
    slug: 'recurso-apelacion-tribunal-servicio-civil-servir',
    title: '¿Te Pusieron NO APTO Injustamente? Cómo Presentar Reconsideración o Apelación ante SERVIR',
    metaTitle: 'Cómo Apelar un Concurso CAS ante el Tribunal del Servicio Civil (SERVIR) | Convocatorias Perú',
    description: 'Conoce tus derechos como postulante si detectas un error de calificación o favoritismo en una convocatoria pública: reclamo de etapa, acceso al expediente y apelación ante SERVIR.',
    category: 'Derechos Laborales',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-07-24',
    updatedAt: '2026-11-28',
    readTime: '7 min de lectura',
    keywords: [
      'recurso de apelacion concurso cas servir',
      'reclamo evaluacion curricular no apto',
      'tribunal del servicio civil servir apelacion',
      'impugnar resultados convocatoria publica peru',
    ],
    summary: 'Si cumpliste todos los requisitos de las bases y el comité te excluyó por error material o sin motivación, la Ley N° 27444 y SERVIR te otorgan mecanismos formales para defender tu derecho.',
    content: `
## 1. Dos momentos distintos para reclamar
Es fundamental no confundir el **reclamo durante el concurso** con el **recurso administrativo contra el resultado final**:
1. **Observación / Reclamo en etapa preliminar (evaluación curricular):** Muchas bases contemplan un plazo breve (24 horas o 1 día hábil) para presentar reclamos por correo o mesa de partes si hubo un error material evidente (por ejemplo, no contaron una constancia que sí estaba en el folio 12).
2. **Recurso de Reconsideración o Apelación (contra el Cuadro de Méritos Final):** Conforme al **TUO de la Ley N° 27444** y el Reglamento del Tribunal del Servicio Civil (**D.S. N° 008-2010-PCM**), solo el acto definitivo que pone fin al concurso (la publicación de resultados finales) es impugnable formalmente dentro de los **15 días hábiles** siguientes.

---

## 2. Paso a paso para fundamentar tu reclamo con éxito
* **Paso 1 — Solicita acceso al expediente del concurso (Ley N° 27806 de Transparencia):** Tienes derecho a pedir copia de tu ficha de evaluación detallada y las actas de calificación para verificar exactamente dónde te restaron puntos.
* **Paso 2 — Acredita el error con pruebas objetivas:** Señala con precisión el número de folio, la fecha del certificado y el numeral exacto de las bases que sí cumpliste. Evita argumentos emocionales; céntrate en los hechos verificables.
* **Paso 3 — Presenta el recurso ante la propia entidad:** Aunque tu apelación va dirigida al **Tribunal del Servicio Civil (SERVIR)**, siempre se ingresa por Mesa de Partes de la entidad que organizó el concurso, la cual tiene obligación legal de elevarlo a SERVIR en 10 días hábiles.

---

## 3. ¿Qué puede resolver el Tribunal del Servicio Civil?
Si el Tribunal comprueba vulneración al debido procedimiento, falta de motivación o incumplimiento de las bases, declara la **nulidad del proceso** retrotrayéndolo al momento del vicio para que la entidad vuelva a evaluar con transparencia e imparcialidad.
`,
    faqs: [
      {
        question: '¿Tiene algún costo presentar un recurso de apelación ante SERVIR?',
        answer: 'No. Tanto el recurso de reconsideración ante la entidad como el recurso de apelación elevado al Tribunal del Servicio Civil son 100% gratuitos y no requieren firma obligatoria de abogado.',
      },
      {
        question: '¿El reclamo suspende la firma del contrato del ganador?',
        answer: 'La sola presentación del recurso no suspende automáticamente la contratación, pero si SERVIR declara la nulidad posterior del proceso, el contrato queda sin efecto y la entidad debe reponer el concurso a la etapa viciada.',
      },
    ],
    relatedTools: [
      { label: 'Guía Completa de Postulación CAS', href: '/guias/guia-postulacion-cas-2026', description: 'Evita desde el inicio las 6 causas técnicas de NO APTO.' },
      { label: 'Evaluador de CV con Bases', href: '/match-cv', description: 'Verifica previamente tu compatibilidad antes de postular.' },
    ],
  },
  {
    slug: 'certificados-siaf-siga-seace-puntaje-cas',
    title: 'Cursos y Diplomados que Más Puntaje Suman en Concursos CAS: SIAF, SIGA, SEACE y Ofimática',
    metaTitle: 'Cursos SIAF, SIGA, SEACE y Ofimática para Convocatorias CAS 2026 | Convocatorias Perú',
    description: 'Descubre qué capacitaciones son realmente exigidas en los perfiles del Estado, cuántas horas lectivas pide SERVIR (12h, 24h, 90h) y cómo verificar que un certificado sea válido.',
    category: 'Hojas de Vida',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-08-05',
    updatedAt: '2026-11-30',
    readTime: '7 min de lectura',
    keywords: [
      'cursos siaf siga seace convocatorias cas',
      'horas lectivas cursos diplomados servir',
      'ofimatica intermedia certificado cas',
      'que cursos estudiar para trabajar en el estado peru',
    ],
    summary: 'Invertir en certificados sin cumplir el mínimo de horas académicas de SERVIR es botar el dinero. Conoce exactamente qué cursos piden más las entidades y qué requisitos de validez revisa el comité.',
    content: `
## 1. Regla oficial de horas académicas según SERVIR
La Directiva de perfiles de puestos de **SERVIR** establece dos niveles estándar de capacitación que aparecen en casi todas las convocatorias:
* **Cursos o Talleres:** Deben tener una duración mínima de **12 horas lectivas** (acumulables si las bases permiten sumar cursos afines; algunas entidades piden mínimo 24 horas por curso).
* **Programas de Especialización o Diplomados:** Deben acreditar un mínimo de **90 horas lectivas** (u 80 horas si son organizados por disposición de un ente rector como el MEF, OSCE o Contraloría).

---

## 2. Los 6 conocimientos más demandados en convocatorias del Estado
1. **SIAF-RP (Sistema Integrado de Administración Financiera):** Indispensable para Contabilidad, Tesorería, Presupuesto, Economía y Administración en ministerios, GOREs y municipalidades.
2. **SIGA-MEF (Sistema Integrado de Gestión Administrativa):** Muy solicitado en Logística, Almacén, Patrimonio y Abastecimiento.
3. **Ley de Contrataciones del Estado y SEACE (Certificación OECE/OSCE):** Obligatoria si postulas al Órgano Encargado de las Contrataciones (OEC); contar con certificación vigente por niveles abre acceso a sueldos de S/ 5,000 a S/ 10,000+.
4. **Ofimática Nivel Intermedio/Avanzado (Excel, Word, PowerPoint):** Presente en más del 80% de los perfiles CAS y 728.
5. **Procedimiento Administrativo General (TUO Ley N° 27444) y Gestión Pública Moderna:** Fundamental para abogados, asistentes administrativos y analistas de cualquier ministerio.
6. **Gestión Documental, Archivo y Mesa de Partes Digital:** Clave para puestos de asistente administrativo, secretaria ejecutiva y trámite documentario.

---

## 3. Cómo verificar que tu certificado NO sea rechazado
Antes de llevar un curso o diplomado, asegúrate de que el certificado incluya:
* **Cantidad exacta de horas lectivas** (un certificado sin número de horas suele ser descartado).
* **Temario o módulos cursados** en el reverso (para probar afinidad con el puesto).
* **Código QR o enlace de verificación** y respaldo de una universidad licenciada, colegio profesional o escuela de gestión pública formalmente constituida.
* **Antigüedad máxima:** La mayoría de entidades solo acepta capacitaciones cursadas en los **últimos 5 años** (a veces últimos 3 años en TI y salud).
`,
    faqs: [
      {
        question: '¿Los cursos gratuitos de la ENAP (Escuela Nacional de Administración Pública de SERVIR) son válidos?',
        answer: 'Sí, los certificados MOOC y cursos de la ENAP-SERVIR son 100% oficiales, gratuitos, cuentan con verificación digital y son altamente valorados por todos los comités evaluadores del Estado.',
      },
      {
        question: '¿Puedo acreditar Ofimática con una Declaración Jurada?',
        answer: 'Depende de las bases. En conocimientos generales (ofimática e inglés básico) muchas bases permiten Declaración Jurada, pero si el requisito figura en el apartado de "Cursos y/o Programas de Especialización", sí debes adjuntar certificado.',
      },
    ],
    relatedTools: [
      { label: 'Generador de CV Formato SERVIR', href: '/crear-cv-cas', description: 'Registra tus cursos y diplomados con horas lectivas claras.' },
      { label: 'Buscador de Convocatorias', href: '/empleos', description: 'Filtra plazas donde tus certificaciones marcan la diferencia.' },
    ],
  },
  {
    slug: 'regimen-ley-servir-30057-transito-entidades',
    title: 'Ley del Servicio Civil (Ley N° 30057): Qué Entidades Ya Convocan, Sueldos y Beneficios',
    metaTitle: 'Ley SERVIR 30057 en 2026: Beneficios, Sueldos, CTS y Cómo Postular | Convocatorias Perú',
    description: 'Descubre qué diferencia a los concursos públicos de la Ley N° 30057 frente al CAS 1057, qué entidades ya están en el régimen del Servicio Civil y qué beneficios incluye.',
    category: 'Regímenes Laborales',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-08-22',
    updatedAt: '2026-11-28',
    readTime: '6 min de lectura',
    keywords: [
      'ley servir 30057 convocatorias',
      'entidades en transito ley servir',
      'beneficios regimen servir vs cas',
      'sueldos ley 30057 peru',
    ],
    summary: 'El régimen de la Ley del Servicio Civil (Ley N° 30057) ofrece estabilidad por mérito, dos aguinaldos equivalentes a un sueldo completo y CTS, superando ampliamente al CAS tradicional.',
    content: `
## 1. ¿Qué hace especial al Régimen de la Ley N° 30057?
La **Ley del Servicio Civil (Ley N° 30057)** nació para unificar progresivamente los regímenes D.L. 276, D.L. 728 y CAS 1057 en un sistema meritocrático moderno. Las entidades que ya aprobaron su Cuadro de Puestos de la Entidad (**CPE**) —como la propia **SERVIR**, **ONP**, **OEFA**, **MINAM**, **MEF**, **OSITRAN** y otros organismos— convocan concursos públicos abiertos bajo este régimen.

---

## 2. Beneficios superiores frente al CAS 1057
* **Dos aguinaldos completos al año:** A diferencia del aguinaldo fijo de S/ 300 en CAS, el servidor civil de la Ley N° 30057 percibe **1 sueldo completo en julio y 1 sueldo completo en diciembre**.
* **Compensación por Tiempo de Servicios (CTS):** Equivale aproximadamente a una remuneración anual depositada conforme a ley.
* **Vacaciones de 30 días** y progresión profesional basada en evaluaciones de desempeño anuales.
* **Escalas salariales transparentes:** Definidas en el CPE según la familia de puestos (Servidor de Actividades Complementarias, Servidor de Carrera, Directivo Público).

---

## 3. Cómo prepararte para un concurso de Ley N° 30057
Estos procesos son más exigentes que un CAS estándar e incluyen:
1. Evaluación curricular rigurosa alineada al perfil del CPE.
2. Evaluación de conocimientos técnicos y **evaluación psicométrica / competencias**.
3. Entrevista final ante Comité de Selección con énfasis en gestión por resultados e integridad.
`,
    faqs: [
      {
        question: '¿Cualquier ciudadano puede postular a un concurso de Ley N° 30057 o solo trabajadores estatales?',
        answer: 'Los Concursos Públicos de Méritos Abiertos (CPMA) están abiertos a cualquier ciudadano del sector privado o público que cumpla el perfil del puesto.',
      },
      {
        question: '¿La Ley 30057 elimina automáticamente los contratos CAS?',
        answer: 'No. El tránsito es voluntario y progresivo por entidad; por ello, las convocatorias CAS 1057 siguen representando la gran mayoría de plazas estatales en el Perú.',
      },
    ],
    relatedTools: [
      { label: 'Comparador CAS vs 728 vs 276', href: '/comparador-regimenes', description: 'Compara los beneficios y sueldos anuales entre regímenes.' },
      { label: 'Calculadora de Sueldo Neto', href: '/calculadora-sueldo', description: 'Estima tu ingreso mensual líquido y beneficios anuales.' },
    ],
  },
  {
    slug: 'trabajo-remoto-internacional-desde-peru-dolares',
    title: 'Guía de Trabajo Remoto Internacional desde Perú: Sueldos en Dólares, CV y Cobros (2026)',
    metaTitle: 'Cómo Conseguir Trabajo Remoto Internacional desde Perú en Dólares (2026) | Convocatorias Perú',
    description: 'Aprende paso a paso cómo postular desde Perú a empresas extranjeras de EE.UU. y Europa: perfiles más buscados, CV internacional ATS, impuestos SUNAT y cómo cobrar en dólares sin comisiones altas.',
    category: 'Trabajo Remoto',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Carreras Digitales y Empleo Remoto',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-09-10',
    updatedAt: '2026-12-02',
    readTime: '9 min de lectura',
    keywords: [
      'trabajo remoto desde peru en dolares',
      'trabajos remotos internacionales latam peru',
      'como cobrar sueldo del extranjero en peru',
      'impuestos trabajo remoto extranjero sunat peru',
      'cv en ingles formato ats',
    ],
    summary: 'Miles de profesionales peruanos trabajan hoy de forma 100% remota para empresas de Estados Unidos, Canadá y Europa ganando en dólares. Descubre los perfiles con mayor demanda, cómo adaptar tu CV y cómo tributar legalmente en Perú.',
    content: `
## 1. ¿Por qué Perú es una zona privilegiada para el trabajo remoto global?
Perú comparte exactamente la misma franja horaria (**UTC-5**) que la Costa Este de Estados Unidos (Nueva York, Miami) y gran parte de Canadá. Eso convierte a los profesionales peruanos en candidatos altamente competitivos para empresas internacionales que buscan colaboración en tiempo real sin desfases horarios.

---

## 2. Perfiles más contratados en modalidad remota (en USD)
No solo programadores consiguen empleo remoto internacional; las áreas con mayor demanda desde Latinoamérica incluyen:
* **Tecnología y Datos:** Desarrolladores Full-Stack (React, Node, Python, Java), QA Automation, DevOps, Analistas de Datos y Soporte Técnico Nivel 2/3.
* **Diseño y Producto:** Diseñadores UX/UI, Product Designers, Editores de Video y Diseñadores Gráficos digitales.
* **Operaciones, Marketing y Negocios:** Asistentes Ejecutivos Bilingües, Especialistas SEO/Paid Media, Customer Success, Contabilidad/Bookkeeping y Reclutadores IT.

---

## 3. Cómo adaptar tu CV para empresas extranjeras (Formato ATS)
A diferencia de un CV formato SERVIR para el Estado peruano, una empresa internacional espera:
1. **Máximo 1 a 2 páginas limpias** (sin foto, sin número de DNI, sin dirección exacta y sin estado civil).
2. **Logros cuantificados en viñetas:** Ejemplo: *"Reduje los tiempos de respuesta de soporte en 35% mediante automatización de tickets"*.
3. **Idioma acorde a la oferta:** Si la vacante está publicada en inglés, tu currículum y carta de presentación deben ir en inglés claro y directo.

---

## 4. Cómo recibir pagos en dólares y tributar correctamente en Perú
* **Plataformas de pago más usadas por empleadores globales:** Deel, Remote.com, Ontop, Wise, Payoneer o transferencia SWIFT directa a cuenta en dólares en bancos peruanos (BCP, Interbank, BBVA, Scotiabank).
* **Tributación en SUNAT:** Como residente domiciliado en Perú que presta servicios independientes al exterior, normalmente emites **Recibo por Honorarios Electrónico** (Renta de 4ta Categoría / Renta de Fuente Extranjera según modalidad) y declaras en la Renta Anual de SUNAT. Si tus ingresos anuales superan los topes vigentes, consulta con un contador especializado en exportación de servicios para optimizar legalmente tus deducciones.
`,
    faqs: [
      {
        question: '¿Es obligatorio hablar inglés perfecto para trabajar remoto para el extranjero?',
        answer: 'Para empresas de EE.UU. o Europa suele exigirse inglés intermedio-avanzado (B2) conversacional; sin embargo, existen cada vez más vacantes remotas 100% en español para empresas tecnológicas de España, México, Colombia, Chile y startups LATAM.',
      },
      {
        question: '¿Cómo sé si una oferta de trabajo remoto internacional es legítima y no una estafa?',
        answer: 'Desconfía siempre si te piden dinero por adelantado, pagos por "capacitación inicial", entrevistas únicamente por Telegram sin videollamada o correos gratuitos (@gmail.com) que no pertenecen al dominio oficial de la empresa.',
      },
    ],
    relatedTools: [
      { label: 'Explorar Trabajo Remoto Internacional', href: '/trabajo-remoto', description: 'Revisa vacantes remotas verificadas abiertas a talento de Perú y LATAM.' },
      { label: 'Generador de CV ATS / Profesional', href: '/crear-cv-cas', description: 'Crea un currículum limpio y exportable en PDF en minutos.' },
    ],
  },
  {
    slug: 'balotario-examen-conocimientos-cas-ley-27444',
    title: 'Balotario y Temario del Examen de Conocimientos CAS 2026: Ley 27444, Ética y Gestión Pública',
    metaTitle: 'Balotario Examen de Conocimientos CAS 2026: Ley 27444, Ética y SERVIR | Convocatorias Perú',
    description: 'Repasa los 5 ejes normativos que vienen en casi todo examen escrito o virtual de convocatorias CAS y 728 en Perú: TUO Ley 27444, Ley 27815, Contrataciones, Presupuesto y Silencio Administrativo.',
    category: 'Entrevistas de Trabajo',
    author: {
      name: 'Equipo Editorial Convocatorias Perú',
      role: 'Especialistas en Empleo Público y SERVIR',
      avatar: '/icon.svg',
    },
    publishedAt: '2026-09-22',
    updatedAt: '2026-12-03',
    readTime: '9 min de lectura',
    keywords: [
      'balotario examen de conocimientos cas 2026',
      'preguntas ley 27444 examen cas',
      'examen tecnico estado peruano temario',
      'silencio administrativo positivo y negativo 27444',
      'codigo de etica funcion publica preguntas',
    ],
    summary: 'Antes de pasar a la entrevista personal, gran parte de las convocatorias de ministerios, SUNAT, Poder Judicial y organismos reguladores aplican una evaluación escrita o virtual eliminatoria. Domina las 5 normas fijas que siempre preguntan.',
    content: `
## 1. Estructura típica de la Evaluación de Conocimientos
En concursos de entidades del Gobierno Nacional y organismos autónomos, la prueba técnica suele constar de **20 a 40 preguntas de opción múltiple** con una nota mínima aprobatoria de **14 sobre 20** (o 70% de aciertos). Aproximadamente el 40% mide conocimientos transversales del Estado y el 60% conocimientos específicos del TDR.

---

## 2. Los 5 bloques normativos que se repiten en todo el Perú
1. **TUO de la Ley N° 27444 (Ley del Procedimiento Administrativo General):**
   * Principios del procedimiento (Legalidad, Debido Procedimiento, Impulso de Oficio, Informalismo, Presunción de Veracidad).
   * Plazo máximo del procedimiento de evaluación previa (**30 días hábiles**) y plazo para interponer recursos de reconsideración o apelación (**15 días hábiles**).
   * **Silencio Administrativo Positivo vs. Negativo** y causales de nulidad del acto administrativo (Art. 10).
2. **Ley N° 27815 (Código de Ética de la Función Pública):**
   * **Principios:** Respeto, Probidad, Eficiencia, Idoneidad, Veracidad, Lealtad y Obediencia, Justicia y Equidad.
   * **Deberes:** Neutralidad, Transparencia, Discreción, Ejercicio Adecuado del Cargo, Uso Adecuado de los Bienes del Estado y Responsabilidad.
   * **Prohibiciones:** Mantener intereses de conflicto, obtener ventajas indebidas, realizar proselitismo político y presionar o acosar.
3. **TUO de la Ley N° 27806 (Transparencia y Acceso a la Información Pública):**
   * Toda información que posee el Estado se presume pública. Plazo ordinario de atención al ciudadano: **10 días hábiles** (prorrogables excepcionalmente por imposibilidad material debidamente comunicada).
4. **Sistemas Administrativos del Estado (Ley Orgánica del Poder Ejecutivo — Ley N° 29158):**
   * Identificar correctamente los 11 sistemas administrativos y sus entes rectores: Presupuesto y Tesorería (**MEF**), Control (**Contraloría**), Gestión de Recursos Humanos (**SERVIR**), Modernización (**PCM**), Planeamiento (**CEPLAN**).
5. **Ofimática y Redacción Administrativa:**
   * Diferencia entre Oficio (comunicación externa), Memorando (comunicación interna), Informe Técnico (sustento y recomendaciones) y Resolución (acto administrativo decisorio).

---

## 3. Estrategia para aprobar el examen virtual sin contratiempos
* **Lee las preguntas negativas con calma:** Muchos postulantes fallan por pasar por alto palabras como *"NO corresponde"*, *"EXCEPTO"* o *"Es INCORRECTO"*.
* **Administra el tiempo:** Si tienes 30 preguntas en 40 minutos, dedica máximo 1 minuto por pregunta y deja las complejas para el repaso final.
* **Practica también la etapa oral:** Aprobar el examen escrito suele darte solo 24 a 72 horas antes de la entrevista personal; prepárate en paralelo con simuladores de casos reales.
`,
    faqs: [
      {
        question: '¿Las preguntas incorrectas restan puntos en los exámenes de conocimientos CAS?',
        answer: 'En la gran mayoría de convocatorias CAS no existe puntaje en contra, por lo que conviene no dejar ninguna respuesta en blanco. No obstante, verifica siempre las instrucciones en la primera hoja o pantalla del examen.',
      },
      {
        question: '¿Dónde encuentro el balotario oficial de una convocatoria específica?',
        answer: 'No todas las entidades publican balotario cerrado; cuando no lo hacen, el temario exacto siempre sale directamente de las secciones "Conocimientos Técnicos" y "Funciones Principales" del perfil del puesto en las bases.',
      },
    ],
    relatedTools: [
      { label: 'Simulador de Entrevista Aleatorio', href: '/simulador-entrevista-ia', description: 'Entrena 34 casos prácticos reales de SUNAT, MINEDU, PJ, EsSalud y SERVIR.' },
      { label: 'Preguntas Frecuentes de Entrevista CAS', href: '/preguntas-entrevista-cas', description: 'Repasa preguntas clásicas y cómo responder con método STAR.' },
    ],
  },
];
