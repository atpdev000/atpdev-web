/**
 * Directorio Canónico de Portales Oficiales de Convocatorias del Estado Peruano
 * Mapea entidades del Estado a sus secciones exactas de convocatorias institucionales
 * para erradicar el fallback a portadas genéricas (ej: www.gob.pe/servir).
 */

export interface CanonicalEntityInfo {
  name: string;
  shortName: string;
  convocatoriasUrl: string;
  portalName: string;
  officialRuc?: string;
  searchPattern?: string;
}

export const CANONICAL_ENTITIES: CanonicalEntityInfo[] = [
  // Poderes del Estado y Órganos Constitucionales
  {
    name: 'PRESIDENCIA DEL CONSEJO DE MINISTROS',
    shortName: 'PCM',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pcm/colecciones/3618-convocatorias-de-trabajo-cas',
    portalName: 'PCM - Portal Oficial de Convocatorias CAS',
    officialRuc: '20168999926',
    searchPattern: 'pcm OR "consejo de ministros"'
  },
  {
    name: 'PODER JUDICIAL DEL PERÚ',
    shortName: 'PODER JUDICIAL',
    convocatoriasUrl: 'https://aplicativo.pj.gob.pe/psep/',
    portalName: 'Poder Judicial - Sistema PSEP de Convocatorias',
    officialRuc: '20159981216',
    searchPattern: '"poder judicial" OR "corte superior"'
  },
  {
    name: 'MINISTERIO PÚBLICO - FISCALÍA DE LA NACIÓN',
    shortName: 'FISCALÍA',
    convocatoriasUrl: 'https://portal.mpfn.gob.pe/convoca/convocatorias',
    portalName: 'Ministerio Público - Portal de Convocatorias MPFN',
    officialRuc: '20131370301',
    searchPattern: '"ministerio publico" OR "fiscalia de la nacion" OR mpfn'
  },
  {
    name: 'CONGRESO DE LA REPÚBLICA',
    shortName: 'CONGRESO',
    convocatoriasUrl: 'https://www.congreso.gob.pe/convocatorias-cas/',
    portalName: 'Congreso de la República - Convocatorias CAS',
    officialRuc: '20161749126',
    searchPattern: '"congreso de la republica"'
  },
  {
    name: 'DEFENSORÍA DEL PUEBLO',
    shortName: 'DEFENSORÍA',
    convocatoriasUrl: 'https://www.defensoria.gob.pe/convocatorias-cas/',
    portalName: 'Defensoría del Pueblo - Portal de Convocatorias CAS',
    officialRuc: '20304117142',
    searchPattern: '"defensoria del pueblo"'
  },
  {
    name: 'CONTRALORÍA GENERAL DE LA REPÚBLICA',
    shortName: 'CONTRALORÍA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/contraloria/colecciones/183-convocatorias-de-trabajo-cas',
    portalName: 'Contraloría General - Convocatorias de Trabajo',
    officialRuc: '20131378972',
    searchPattern: 'contraloria'
  },
  {
    name: 'INSTITUTO NACIONAL DE ESTADÍSTICA E INFORMÁTICA',
    shortName: 'INEI',
    convocatoriasUrl: 'https://uneteservicios.inei.gob.pe/',
    portalName: 'INEI - Sistema Únete Servicios y Convocatorias',
    officialRuc: '20131369982',
    searchPattern: 'inei OR "instituto nacional de estadistica e informatica"'
  },

  // Sistema Electoral
  {
    name: 'OFICINA NACIONAL DE PROCESOS ELECTORALES',
    shortName: 'ONPE',
    convocatoriasUrl: 'https://reclutamiento.onpe.gob.pe/convocatorias',
    portalName: 'ONPE - Sistema de Reclutamiento y Selección',
    officialRuc: '20291973851',
    searchPattern: 'onpe'
  },
  {
    name: 'REGISTRO NACIONAL DE IDENTIFICACIÓN Y ESTADO CIVIL',
    shortName: 'RENIEC',
    convocatoriasUrl: 'https://apps.reniec.gob.pe/convocaWeb/',
    portalName: 'RENIEC - Portal de Convocatorias de Personal',
    officialRuc: '20295613620',
    searchPattern: 'reniec'
  },
  {
    name: 'JURADO NACIONAL DE ELECCIONES',
    shortName: 'JNE',
    convocatoriasUrl: 'https://seleccionpersonal.jne.gob.pe/',
    portalName: 'JNE - Sistema de Selección de Personal',
    officialRuc: '20134444551',
    searchPattern: 'jne OR "jurado nacional de elecciones"'
  },

  // Organismos Tributarios y Financieros
  {
    name: 'SUPERINTENDENCIA NACIONAL DE ADUANAS Y DE ADMINISTRACIÓN TRIBUTARIA',
    shortName: 'SUNAT',
    convocatoriasUrl: 'https://unete.sunat.gob.pe/',
    portalName: 'SUNAT - Únete a SUNAT Convocatorias',
    officialRuc: '20131312955',
    searchPattern: 'sunat'
  },
  {
    name: 'BANCO CENTRAL DE RESERVA DEL PERÚ',
    shortName: 'BCRP',
    convocatoriasUrl: 'https://bcrp.hiringroom.com/jobs',
    portalName: 'BCRP - Convocatorias Laborales Oficiales',
    officialRuc: '20131377810',
    searchPattern: 'bcrp'
  },
  {
    name: 'BANCO DE LA NACIÓN',
    shortName: 'BANCO DE LA NACIÓN',
    convocatoriasUrl: 'https://www.bn.com.pe/oportunidad-laboral/',
    portalName: 'Banco de la Nación - Oportunidad Laboral',
    officialRuc: '20100030595',
    searchPattern: '"banco de la nacion"'
  },
  {
    name: 'SUPERINTENDENCIA DE BANCA, SEGUROS Y AFP',
    shortName: 'SBS',
    convocatoriasUrl: 'https://www.sbs.gob.pe/trabaja-en-la-sbs',
    portalName: 'SBS - Trabaja en la SBS',
    officialRuc: '20131379782',
    searchPattern: 'sbs OR "banca, seguros y afp"'
  },

  // Salud y Seguridad Social
  {
    name: 'SEGURO SOCIAL DE SALUD',
    shortName: 'ESSALUD',
    convocatoriasUrl: 'https://convocatorias.essalud.gob.pe/',
    portalName: 'EsSalud - Sistema Oficial de Convocatorias de Personal',
    officialRuc: '20131257750',
    searchPattern: 'essalud'
  },
  {
    name: 'MINISTERIO DE SALUD',
    shortName: 'MINSA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/minsa/colecciones/185-convocatorias-de-trabajo',
    portalName: 'MINSA - Convocatorias de Trabajo CAS',
    officialRuc: '20131372931',
    searchPattern: 'minsa'
  },
  {
    name: 'SEGURO INTEGRAL DE SALUD',
    shortName: 'SIS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sis/colecciones/229-convocatorias-de-trabajo-cas',
    portalName: 'SIS - Convocatorias de Trabajo CAS',
    officialRuc: '20504798127',
    searchPattern: 'sis OR "seguro integral de salud"'
  },
  {
    name: 'INSTITUTO NACIONAL DE SALUD',
    shortName: 'INS',
    convocatoriasUrl: 'https://web.ins.gob.pe/es/convocatorias',
    portalName: 'INS - Convocatorias de Personal',
    officialRuc: '20131373580',
    searchPattern: '"instituto nacional de salud"'
  },

  // Ministerios Principales
  {
    name: 'MINISTERIO DE EDUCACIÓN',
    shortName: 'MINEDU',
    convocatoriasUrl: 'https://postulacioncas.minedu.gob.pe/PostulacionCas/',
    portalName: 'MINEDU - Sistema de Postulación CAS en Línea',
    officialRuc: '20131370998',
    searchPattern: 'minedu OR "postulacioncas.minedu.gob.pe"'
  },
  {
    name: 'MINISTERIO DE ECONOMÍA Y FINANZAS',
    shortName: 'MEF',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mef/colecciones/182-convocatorias-de-trabajo-cas-y-fag',
    portalName: 'MEF - Convocatorias de Trabajo CAS y FAG',
    officialRuc: '20131370645',
    searchPattern: 'mef'
  },
  {
    name: 'MINISTERIO DEL INTERIOR',
    shortName: 'MININTER',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mininter/colecciones/284-convocatorias-de-trabajo',
    portalName: 'MININTER - Convocatorias de Personal CAS',
    officialRuc: '20131366966',
    searchPattern: 'mininter OR "policia nacional"'
  },
  {
    name: 'MINISTERIO DE DEFENSA',
    shortName: 'MINDEF',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mindef/colecciones/280-convocatorias-de-trabajo',
    portalName: 'MINDEF - Convocatorias de Trabajo',
    officialRuc: '20131367938',
    searchPattern: 'mindef OR "marina de guerra" OR "fuerza aerea"'
  },
  {
    name: 'PROCURADURÍA GENERAL DEL ESTADO',
    shortName: 'PGE',
    convocatoriasUrl: 'https://convocas.pge.gob.pe/',
    portalName: 'Procuraduría General del Estado - Sistema de Convocatorias',
    officialRuc: '20606497483',
    searchPattern: 'pge OR "procuraduria general del estado" OR "procuraduria del estado"'
  },
  {
    name: 'MINISTERIO DE JUSTICIA Y DERECHOS HUMANOS',
    shortName: 'MINJUSDH',
    convocatoriasUrl: 'https://convocatoria.minjus.gob.pe/convocatoria/public/index.xhtml',
    portalName: 'MINJUSDH - Sistema Oficial de Convocatorias CAS',
    officialRuc: '20131371617',
    searchPattern: 'minjus OR minjusdh OR "ministerio de justicia"'
  },
  {
    name: 'MINISTERIO DE TRANSPORTES Y COMUNICACIONES',
    shortName: 'MTC',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mtc/colecciones/199-convocatorias-de-trabajo',
    portalName: 'MTC - Convocatorias de Trabajo CAS',
    officialRuc: '20131372931',
    searchPattern: 'mtc'
  },
  {
    name: 'MINISTERIO DE DESARROLLO AGRARIO Y RIEGO',
    shortName: 'MIDAGRI',
    convocatoriasUrl: 'https://www.gob.pe/institucion/midagri/colecciones/294-convocatorias-de-trabajo',
    portalName: 'MIDAGRI - Convocatorias de Trabajo',
    officialRuc: '20131372931',
    searchPattern: 'midagri OR minagri'
  },
  {
    name: 'MINISTERIO DE TRABAJO Y PROMOCIÓN DEL EMPLEO',
    shortName: 'MTPE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mtpe/colecciones/188-convocatorias-de-trabajo',
    portalName: 'MTPE - Convocatorias de Trabajo CAS',
    officialRuc: '20131370815',
    searchPattern: 'mtpe'
  },
  {
    name: 'MINISTERIO DE DESARROLLO E INCLUSIÓN SOCIAL',
    shortName: 'MIDIS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/midis/colecciones/186-convocatorias-de-trabajo',
    portalName: 'MIDIS - Convocatorias de Trabajo',
    officialRuc: '20546592237',
    searchPattern: 'midis'
  },
  {
    name: 'MINISTERIO DE ENERGÍA Y MINAS',
    shortName: 'MINEM',
    convocatoriasUrl: 'https://www.gob.pe/institucion/minem/colecciones/282-convocatorias-de-trabajo',
    portalName: 'MINEM - Convocatorias de Trabajo',
    officialRuc: '20131368829',
    searchPattern: 'minem'
  },
  {
    name: 'MINISTERIO DE LA PRODUCCIÓN',
    shortName: 'PRODUCE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/produce/colecciones/233-convocatorias-de-trabajo',
    portalName: 'PRODUCE - Convocatorias de Trabajo',
    officialRuc: '20504794644',
    searchPattern: 'produce'
  },
  {
    name: 'MINISTERIO DE COMERCIO EXTERIOR Y TURISMO',
    shortName: 'MINCETUR',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mincetur/colecciones/191-convocatorias-de-trabajo',
    portalName: 'MINCETUR - Convocatorias de Trabajo',
    officialRuc: '20504774295',
    searchPattern: 'mincetur'
  },
  {
    name: 'MINISTERIO DEL AMBIENTE',
    shortName: 'MINAM',
    convocatoriasUrl: 'https://www.gob.pe/institucion/minam/colecciones/292-convocatorias-de-trabajo',
    portalName: 'MINAM - Convocatorias de Trabajo',
    officialRuc: '20492982171',
    searchPattern: 'minam'
  },
  {
    name: 'MINISTERIO DE CULTURA',
    shortName: 'CULTURA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/cultura/colecciones/202-convocatorias-de-trabajo',
    portalName: 'Ministerio de Cultura - Convocatorias de Trabajo',
    officialRuc: '20537630222',
    searchPattern: '"ministerio de cultura"'
  },
  {
    name: 'MINISTERIO DE VIVIENDA, CONSTRUCCIÓN Y SANEAMIENTO',
    shortName: 'VIVIENDA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/vivienda/colecciones/279-convocatorias-de-trabajo',
    portalName: 'VIVIENDA - Convocatorias de Trabajo',
    officialRuc: '20504775348',
    searchPattern: 'vivienda'
  },
  {
    name: 'MINISTERIO DE LA MUJER Y POBLACIONES VULNERABLES',
    shortName: 'MIMP',
    convocatoriasUrl: 'https://www.gob.pe/institucion/mimp/colecciones/189-convocatorias-de-trabajo',
    portalName: 'MIMP - Convocatorias de Trabajo',
    officialRuc: '20131370211',
    searchPattern: 'mimp'
  },

  // Organismos Especializados, Reguladores y Sociales
  {
    name: 'CONSEJO NACIONAL PARA LA INTEGRACIÓN DE LA PERSONA CON DISCAPACIDAD',
    shortName: 'CONADIS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/conadis/colecciones/453-convocatorias-de-trabajo-cas',
    portalName: 'CONADIS - Convocatorias de Trabajo CAS',
    officialRuc: '20452391039',
    searchPattern: 'conadis'
  },
  {
    name: 'INSTITUTO NACIONAL DE ESTADÍSTICA E INFORMÁTICA',
    shortName: 'INEI',
    convocatoriasUrl: 'https://uneteservicios.inei.gob.pe/',
    portalName: 'INEI - Convocatorias del Sistema Únete',
    officialRuc: '20131369981',
    searchPattern: 'inei'
  },
  {
    name: 'SUPERINTENDENCIA NACIONAL DE FISCALIZACIÓN LABORAL',
    shortName: 'SUNAFIL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sunafil/colecciones/203-convocatorias-de-trabajo',
    portalName: 'SUNAFIL - Convocatorias de Trabajo',
    officialRuc: '20555195444',
    searchPattern: 'sunafil'
  },
  {
    name: 'INDECOPI',
    shortName: 'INDECOPI',
    convocatoriasUrl: 'https://www.gob.pe/institucion/indecopi/colecciones/184-convocatorias-de-trabajo',
    portalName: 'INDECOPI - Convocatorias de Trabajo',
    officialRuc: '20133840533',
    searchPattern: 'indecopi'
  },
  {
    name: 'OSINERGMIN',
    shortName: 'OSINERGMIN',
    convocatoriasUrl: 'https://www.osinergmin.gob.pe/seccion/institucional/oportunidades-laborales',
    portalName: 'OSINERGMIN - Oportunidades Laborales',
    officialRuc: '20376082114',
    searchPattern: 'osinergmin'
  },
  {
    name: 'OSIPTEL',
    shortName: 'OSIPTEL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/osiptel/colecciones/3610-convocatorias-de-trabajo',
    portalName: 'OSIPTEL - Convocatorias de Trabajo',
    officialRuc: '20216072127',
    searchPattern: 'osiptel'
  },
  {
    name: 'SUNASS',
    shortName: 'SUNASS',
    convocatoriasUrl: 'https://www.sunass.gob.pe/trabaja-con-nosotros/',
    portalName: 'SUNASS - Trabaja con Nosotros',
    officialRuc: '20165999488',
    searchPattern: 'sunass'
  },
  {
    name: 'SUTRAN',
    shortName: 'SUTRAN',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sutran/colecciones/204-convocatorias-de-trabajo',
    portalName: 'SUTRAN - Convocatorias de Trabajo',
    officialRuc: '20536902385',
    searchPattern: 'sutran'
  },
  {
    name: 'AUTORIDAD DE TRANSPORTE URBANO PARA LIMA Y CALLAO',
    shortName: 'ATU',
    convocatoriasUrl: 'https://portal.atu.gob.pe/convocatorias/',
    portalName: 'ATU - Portal de Convocatorias',
    officialRuc: '20605151528',
    searchPattern: 'atu'
  },
  {
    name: 'SUPERINTENDENCIA NACIONAL DE LOS REGISTROS PÚBLICOS',
    shortName: 'SUNARP',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sunarp/colecciones/195-convocatorias-de-trabajo',
    portalName: 'SUNARP - Convocatorias de Trabajo',
    officialRuc: '20267073010',
    searchPattern: 'sunarp'
  },
  {
    name: 'INSTITUTO NACIONAL PENITENCIARIO',
    shortName: 'INPE',
    convocatoriasUrl: 'https://www.inpe.gob.pe/convocatorias.html',
    portalName: 'INPE - Convocatorias de Personal',
    officialRuc: '20131370483',
    searchPattern: 'inpe'
  },
  {
    name: 'MIGRACIONES PERÚ',
    shortName: 'MIGRACIONES',
    convocatoriasUrl: 'https://www.gob.pe/institucion/migraciones/colecciones/228-convocatorias-de-trabajo',
    portalName: 'MIGRACIONES - Convocatorias de Trabajo',
    officialRuc: '20551246206',
    searchPattern: 'migraciones'
  },
  {
    name: 'PROINVERSIÓN',
    shortName: 'PROINVERSIÓN',
    convocatoriasUrl: 'https://www.investinperu.pe/es/proinversion/convocatorias-de-trabajo',
    portalName: 'PROINVERSIÓN - Convocatorias de Trabajo',
    officialRuc: '20380799643',
    searchPattern: 'proinversion'
  },
  {
    name: 'PROGRAMA NACIONAL CUNA MÁS',
    shortName: 'CUNA MÁS',
    convocatoriasUrl: 'http://extranet.cunamas.gob.pe/jobs',
    portalName: 'Cuna Más - Convocatorias de Trabajo',
    officialRuc: '20546592237',
    searchPattern: '"cuna mas"'
  },
  {
    name: 'PROGRAMA NACIONAL JUNTOS',
    shortName: 'JUNTOS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/juntos/colecciones/291-convocatorias-de-trabajo',
    portalName: 'Juntos - Convocatorias de Trabajo',
    officialRuc: '20546592237',
    searchPattern: '"programa juntos"'
  },
  {
    name: 'PROGRAMA NACIONAL QALI WARMA',
    shortName: 'QALI WARMA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/qaliwarma/colecciones/289-convocatorias-de-trabajo',
    portalName: 'Qali Warma - Convocatorias de Trabajo',
    officialRuc: '20546592237',
    searchPattern: '"qali warma"'
  },
  {
    name: 'PROGRAMA NACIONAL PAIS',
    shortName: 'PAIS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pais/colecciones/290-convocatorias-de-trabajo',
    portalName: 'Programa PAIS - Convocatorias de Trabajo',
    officialRuc: '20546592237',
    searchPattern: '"programa pais"'
  },
  {
    name: 'PRONABEC',
    shortName: 'PRONABEC',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pronabec/colecciones/285-convocatorias-de-trabajo',
    portalName: 'PRONABEC - Convocatorias de Trabajo',
    officialRuc: '20546798153',
    searchPattern: 'pronabec'
  },
  {
    name: 'DEVIDA',
    shortName: 'DEVIDA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/devida/colecciones/293-convocatorias-de-trabajo',
    portalName: 'DEVIDA - Convocatorias de Trabajo',
    officialRuc: '20168999926',
    searchPattern: 'devida'
  },
  {
    name: 'SERFOR',
    shortName: 'SERFOR',
    convocatoriasUrl: 'https://www.gob.pe/institucion/serfor/colecciones/3612-convocatorias-de-trabajo',
    portalName: 'SERFOR - Convocatorias de Trabajo',
    officialRuc: '20562836928',
    searchPattern: 'serfor'
  },
  {
    name: 'SENASA',
    shortName: 'SENASA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/senasa/colecciones/3613-convocatorias-de-trabajo',
    portalName: 'SENASA - Convocatorias de Trabajo',
    officialRuc: '20207000148',
    searchPattern: 'senasa'
  },
  {
    name: 'OEFA',
    shortName: 'OEFA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/oefa/colecciones/286-convocatorias-de-trabajo',
    portalName: 'OEFA - Convocatorias de Trabajo',
    officialRuc: '20521286769',
    searchPattern: 'oefa'
  },
  {
    name: 'SERNANP',
    shortName: 'SERNANP',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sernanp/colecciones/3614-convocatorias-de-trabajo',
    portalName: 'SERNANP - Convocatorias de Trabajo',
    officialRuc: '20478053164',
    searchPattern: 'sernanp'
  },
  {
    name: 'AUTORIDAD NACIONAL DE INFRAESTRUCTURA',
    shortName: 'ANIN',
    convocatoriasUrl: 'https://www.gob.pe/institucion/anin/informes-publicaciones?categoria[]=40-convocatorias-de-trabajo',
    portalName: 'ANIN - Portal Oficial de Convocatorias CAS Gob.pe',
    officialRuc: '20611739221',
    searchPattern: 'anin OR "autoridad nacional de infraestructura"'
  },
  {
    name: 'UGEL PAUCAR DEL SARA SARA',
    shortName: 'UGEL PAUCAR DEL SARA SARA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/ugelpaucardelsarasara/informes-publicaciones',
    portalName: 'UGEL Páucar del Sara Sara - Portal Oficial Gob.pe',
    officialRuc: '20494488316',
    searchPattern: '"paucar del sara sara" OR ugelpaucardelsarasara'
  },
  {
    name: 'SENAMHI',
    shortName: 'SENAMHI',
    convocatoriasUrl: 'https://www.gob.pe/institucion/senamhi/colecciones/3615-convocatorias-de-trabajo',
    portalName: 'SENAMHI - Convocatorias de Trabajo',
    officialRuc: '20131372779',
    searchPattern: 'senamhi'
  },

  // Universidades Públicas Principales
  {
    name: 'UNIVERSIDAD NACIONAL MAYOR DE SAN MARCOS',
    shortName: 'UNMSM',
    convocatoriasUrl: 'https://unmsm.edu.pe/trabaja-con-nosotros',
    portalName: 'UNMSM - Portal de Convocatorias',
    officialRuc: '20148092282',
    searchPattern: 'unmsm'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE INGENIERÍA',
    shortName: 'UNI',
    convocatoriasUrl: 'https://www.gob.pe/institucion/uni/informes-publicaciones',
    portalName: 'UNI - Convocatorias CAS y Docentes',
    officialRuc: '20169004359',
    searchPattern: 'uni'
  },
  {
    name: 'UNIVERSIDAD NACIONAL AUTÓNOMA ALTOANDINA DE TARMA',
    shortName: 'UNAAT',
    convocatoriasUrl: 'https://www.gob.pe/institucion/unaat/informes-publicaciones',
    portalName: 'UNAAT - Convocatorias y Procesos de Selección',
    officialRuc: '20568285514',
    searchPattern: 'unaat OR "altoandina de tarma"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DEL CENTRO DEL PERÚ',
    shortName: 'UNCP',
    convocatoriasUrl: 'https://uncp.edu.pe/convocatorias/',
    portalName: 'UNCP - Portal de Convocatorias',
    officialRuc: '20148092100',
    searchPattern: 'uncp OR "centro del peru"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL AGRARIA LA MOLINA',
    shortName: 'UNALM',
    convocatoriasUrl: 'https://www.lamolina.edu.pe/convocatorias/',
    portalName: 'UNALM - Portal de Convocatorias de Personal',
    officialRuc: '20148092363',
    searchPattern: 'unalm OR "agraria la molina"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS',
    shortName: 'UNAJMA',
    convocatoriasUrl: 'https://www.unajma.edu.pe/convocatorias',
    portalName: 'UNAJMA - Convocatorias CAS y 276',
    officialRuc: '20452391039',
    searchPattern: 'unajma'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE SAN AGUSTÍN DE AREQUIPA',
    shortName: 'UNSA',
    convocatoriasUrl: 'https://www.unsa.edu.pe/convocatorias/',
    portalName: 'UNSA - Convocatorias de Personal',
    officialRuc: '20148092444',
    searchPattern: 'unsa OR "san agustin de arequipa"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE SAN ANTONIO ABAD DEL CUSCO',
    shortName: 'UNSAAC',
    convocatoriasUrl: 'https://www.unsaac.edu.pe/convocatorias/',
    portalName: 'UNSAAC - Convocatorias Laborales',
    officialRuc: '20148092525',
    searchPattern: 'unsaac'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE TRUJILLO',
    shortName: 'UNT',
    convocatoriasUrl: 'https://unitru.edu.pe/convocatorias',
    portalName: 'UNT - Convocatorias de Personal',
    officialRuc: '20148092606',
    searchPattern: 'unitru OR "universidad nacional de trujillo"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE LA AMAZONÍA PERUANA',
    shortName: 'UNAP',
    convocatoriasUrl: 'https://www.unapiquitos.edu.pe/convocatorias.php',
    portalName: 'UNAP - Convocatorias de Personal',
    officialRuc: '20148092797',
    searchPattern: 'unap OR "amazonia peruana"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DEL ALTIPLANO DE PUNO',
    shortName: 'UNA PUNO',
    convocatoriasUrl: 'https://www.unap.edu.pe/web/convocatorias',
    portalName: 'UNA Puno - Convocatorias de Personal',
    officialRuc: '20148092878',
    searchPattern: '"una puno" OR "altiplano de puno"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE PIURA',
    shortName: 'UNP',
    convocatoriasUrl: 'https://www.unp.edu.pe/convocatorias/',
    portalName: 'UNP - Convocatorias de Personal',
    officialRuc: '20148092959',
    searchPattern: 'unp OR "universidad nacional de piura"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL DE SAN CRISTÓBAL DE HUAMANGA',
    shortName: 'UNSCH',
    convocatoriasUrl: 'https://unsch.edu.pe/convocatorias/',
    portalName: 'UNSCH - Convocatorias de Personal',
    officialRuc: '20148093092',
    searchPattern: 'unsch OR "san cristobal de huamanga"'
  },
  {
    name: 'UNIVERSIDAD NACIONAL AGRARIA DE LA SELVA',
    shortName: 'UNAS',
    convocatoriasUrl: 'https://www.unas.edu.pe/convocatorias/',
    portalName: 'UNAS - Portal de Convocatorias Oficiales',
    officialRuc: '20148093173',
    searchPattern: 'unas OR "agraria de la selva"'
  },

  // Gobiernos Locales y Municipalidades Principales
  {
    name: 'MUNICIPALIDAD DISTRITAL DE COMAS',
    shortName: 'MUNICIPALIDAD DE COMAS',
    convocatoriasUrl: 'https://www.municomas.gob.pe/gestion-municipal/convocatorias-cas',
    portalName: 'Municipalidad Distrital de Comas - Portal Oficial de Convocatorias CAS',
    officialRuc: '20131370735',
    searchPattern: '"municipalidad de comas" OR "municomas"'
  },
  {
    name: 'MUNICIPALIDAD METROPOLITANA DE LIMA',
    shortName: 'MUNICIPALIDAD DE LIMA',
    convocatoriasUrl: 'https://www.munlima.gob.pe/',
    portalName: 'Municipalidad Metropolitana de Lima - Portal Oficial',
    officialRuc: '20131380951',
    searchPattern: '"municipalidad de lima" OR "munlima"'
  },
  {
    name: 'MUNICIPALIDAD DE SAN JUAN DE LURIGANCHO',
    shortName: 'MUNICIPALIDAD DE SAN JUAN DE LURIGANCHO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/munisanjuandelurigancho/informes-publicaciones',
    portalName: 'Municipalidad de San Juan de Lurigancho - Convocatorias Gob.pe',
    officialRuc: '20131378891',
    searchPattern: '"san juan de lurigancho" OR munisjl'
  },
  {
    name: 'MUNICIPALIDAD DISTRITAL DE VILLA EL SALVADOR',
    shortName: 'MUNICIPALIDAD DE VILLA EL SALVADOR',
    convocatoriasUrl: 'https://www.gob.pe/institucion/munivillaelsalvador/informes-publicaciones',
    portalName: 'Municipalidad de Villa El Salvador - Convocatorias Gob.pe',
    officialRuc: '20131375361',
    searchPattern: '"villa el salvador" OR munives'
  },
  {
    name: 'MUNICIPALIDAD DE PUEBLO LIBRE',
    shortName: 'MUNICIPALIDAD DE PUEBLO LIBRE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/munipueblolibre/informes-publicaciones',
    portalName: 'Municipalidad de Pueblo Libre - Convocatorias Gob.pe',
    officialRuc: '20131368919',
    searchPattern: '"pueblo libre" OR muniplibre'
  },
  {
    name: 'MUNICIPALIDAD DE MAGDALENA DEL MAR',
    shortName: 'MUNICIPALIDAD DE MAGDALENA DEL MAR',
    convocatoriasUrl: 'https://www.gob.pe/munimagdalena-lima',
    portalName: 'Municipalidad de Magdalena del Mar - Portal Gob.pe',
    officialRuc: '20131374551',
    searchPattern: '"magdalena del mar" OR munimagdalena'
  },
  {
    name: 'MUNICIPALIDAD DE ATE',
    shortName: 'MUNICIPALIDAD DE ATE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/muniate/informes-publicaciones',
    portalName: 'Municipalidad de Ate - Convocatorias Gob.pe',
    officialRuc: '20131377577',
    searchPattern: '"municipalidad de ate" OR muniate'
  },
  {
    name: 'MUNICIPALIDAD DE MIRAFLORES',
    shortName: 'MUNICIPALIDAD DE MIRAFLORES',
    convocatoriasUrl: 'https://www.miraflores.gob.pe/pagina-inicio-2/transparencia/convocatorias-cas/',
    portalName: 'Municipalidad de Miraflores - Portal de Convocatorias CAS',
    officialRuc: '20131376171',
    searchPattern: '"municipalidad de miraflores"'
  },
  {
    name: 'MUNICIPALIDAD DE SAN ISIDRO',
    shortName: 'MUNICIPALIDAD DE SAN ISIDRO',
    convocatoriasUrl: 'https://www.gob.pe/munisanisidro-lima',
    portalName: 'Municipalidad de San Isidro - Portal Gob.pe',
    officialRuc: '20131375108',
    searchPattern: '"san isidro"'
  },
  {
    name: 'MUNICIPALIDAD DE SAN BORJA',
    shortName: 'MUNICIPALIDAD DE SAN BORJA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/munisanborja/informes-publicaciones',
    portalName: 'Municipalidad de San Borja - Convocatorias Gob.pe',
    officialRuc: '20131372699',
    searchPattern: '"san borja"'
  },
  {
    name: 'MUNICIPALIDAD DE SANTIAGO DE SURCO',
    shortName: 'MUNICIPALIDAD DE SURCO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/munisurco/informes-publicaciones',
    portalName: 'Municipalidad de Santiago de Surco - Convocatorias Gob.pe',
    officialRuc: '20131374471',
    searchPattern: '"santiago de surco" OR munisurco'
  },

  // Direcciones Regionales de Educación (DRE) y Hospitales Regionales
  {
    name: 'DIRECCION REGIONAL DE EDUCACION DEL CALLAO',
    shortName: 'DRE CALLAO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/regioncallao-dre/informes-publicaciones',
    portalName: 'DRE Callao - Portal Oficial de Convocatorias Gob.pe',
    officialRuc: '20131370905',
    searchPattern: '"DRE Callao" OR "DREC" OR "regioncallao-dre"'
  },
  {
    name: 'HOSPITAL REZOLA DE CAÑETE',
    shortName: 'HOSPITAL REZOLA',
    convocatoriasUrl: 'https://hospitalrezola.gob.pe/gestiondearchivos/src/pages/convocatoria/convocatoria.php',
    portalName: 'Hospital Rezola de Cañete - Portal Oficial de Convocatorias',
    officialRuc: '20201977734',
    searchPattern: '"hospital rezola" OR "rezola cañete"'
  },

  // Entidades Públicas Nacionales, Salud, Hospitales y Empresas del Estado (Alta Frecuencia)
  {
    name: 'SERVICIO DE ADMINISTRACIÓN TRIBUTARIA DE LIMA',
    shortName: 'SAT LIMA',
    convocatoriasUrl: 'https://www.sat.gob.pe/websitev9/Servicios/Convocatorias',
    portalName: 'SAT Lima - Portal Oficial de Convocatorias',
    officialRuc: '20338915471',
    searchPattern: '"sat lima" OR "servicio de administracion tributaria"'
  },
  {
    name: 'INSTITUTO NACIONAL DE ENFERMEDADES NEOPLÁSICAS',
    shortName: 'INEN',
    convocatoriasUrl: 'https://plataforma.inen.sld.pe/sistemas/CAS/CAS1.php',
    portalName: 'INEN - Plataforma Oficial de Convocatorias CAS',
    officialRuc: '20514964778',
    searchPattern: 'inen OR "enfermedades neoplasicas"'
  },
  {
    name: 'PROGRAMA NACIONAL WARMI ÑAN',
    shortName: 'WARMI ÑAN',
    convocatoriasUrl: 'https://casrrhh.warminan.gob.pe/convocatorias/',
    portalName: 'Programa Nacional Warmi Ñan - Portal de Convocatorias CAS',
    officialRuc: '20512807411',
    searchPattern: '"warmi nan" OR "programa aurora" OR warminan'
  },
  {
    name: 'BANCO AGROPECUARIO',
    shortName: 'AGROBANCO',
    convocatoriasUrl: 'https://www.agrobanco.com.pe/trabaja-con-nosotros/',
    portalName: 'Agrobanco - Portal Oficial de Oportunidades Laborales',
    officialRuc: '20504565794',
    searchPattern: 'agrobanco OR "banco agropecuario"'
  },
  {
    name: 'DIRECCIÓN REGIONAL DE SALUD CALLAO',
    shortName: 'DIRESA CALLAO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/diresacallao/informes-publicaciones',
    portalName: 'DIRESA Callao - Convocatorias Oficiales Gob.pe',
    officialRuc: '20147907487',
    searchPattern: '"diresa callao"'
  },
  {
    name: 'GERENCIA REGIONAL DE SALUD LA LIBERTAD',
    shortName: 'GERESA LA LIBERTAD',
    convocatoriasUrl: 'https://www.gob.pe/institucion/regionlalibertad-geresa/informes-publicaciones',
    portalName: 'GERESA La Libertad - Convocatorias Oficiales Gob.pe',
    officialRuc: '20440374248',
    searchPattern: '"gerencia de salud la libertad" OR "geresa la libertad"'
  },
  {
    name: 'HOSPITAL GENERAL DE JAÉN',
    shortName: 'HOSPITAL GENERAL DE JAÉN',
    convocatoriasUrl: 'https://convocatoriasgrc.regioncajamarca.gob.pe/',
    portalName: 'Hospital General de Jaén - Sistema Oficial de Convocatorias GRC',
    officialRuc: '20453744168',
    searchPattern: '"hospital general de jaen" OR "hospital jaen"'
  },
  {
    name: 'HOSPITAL REGIONAL DOCENTE DE TRUJILLO',
    shortName: 'HOSPITAL DOCENTE DE TRUJILLO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/hrdt/informes-publicaciones',
    portalName: 'Hospital Regional Docente de Trujillo - Convocatorias Gob.pe',
    officialRuc: '20440374248',
    searchPattern: '"hospital docente de trujillo" OR hrdt'
  },
  {
    name: 'HOSPITAL NACIONAL HIPÓLITO UNANUE',
    shortName: 'HOSPITAL HIPÓLITO UNANUE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/hnhu/informes-publicaciones',
    portalName: 'Hospital Nacional Hipólito Unanue - Convocatorias Gob.pe',
    officialRuc: '20131373156',
    searchPattern: '"hipolito unanue" OR hnhu'
  },
  {
    name: 'HOSPITAL MARÍA AUXILIADORA',
    shortName: 'HOSPITAL MARÍA AUXILIADORA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/hma/informes-publicaciones',
    portalName: 'Hospital María Auxiliadora - Convocatorias Gob.pe',
    officialRuc: '20162041666',
    searchPattern: '"maria auxiliadora"'
  },
  {
    name: 'HOSPITAL DE EMERGENCIAS PEDIÁTRICAS',
    shortName: 'HOSPITAL EMERGENCIAS PEDIÁTRICAS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/hep/informes-publicaciones',
    portalName: 'Hospital de Emergencias Pediátricas - Convocatorias Gob.pe',
    officialRuc: '20155240874',
    searchPattern: '"emergencias pediatricas"'
  },
  {
    name: 'HOSPITAL CARLOS LANFRANCO LA HOZ',
    shortName: 'HOSPITAL CARLOS LANFRANCO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/hcllh/informes-publicaciones',
    portalName: 'Hospital Carlos Lanfranco La Hoz - Convocatorias Gob.pe',
    officialRuc: '20510599587',
    searchPattern: '"carlos lanfranco"'
  },
  {
    name: 'HOSPITAL DE LA AMISTAD PERÚ COREA SANTA ROSA II-2 PIURA',
    shortName: 'HOSPITAL SANTA ROSA PIURA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/hsr-piura/informes-publicaciones',
    portalName: 'Hospital Santa Rosa Piura - Convocatorias Gob.pe',
    officialRuc: '20525461487',
    searchPattern: '"santa rosa piura"'
  },
  {
    name: 'INTENDENCIA NACIONAL DE BOMBEROS DEL PERÚ',
    shortName: 'INBP',
    convocatoriasUrl: 'https://www.gob.pe/institucion/inbp/informes-publicaciones',
    portalName: 'Intendencia Nacional de Bomberos (INBP) - Convocatorias Gob.pe',
    officialRuc: '20601533881',
    searchPattern: '"bomberos" OR inbp'
  },
  {
    name: 'FONDO NACIONAL DE DESARROLLO PESQUERO',
    shortName: 'FONDEPES',
    convocatoriasUrl: 'https://www.gob.pe/institucion/fondepes/informes-publicaciones',
    portalName: 'FONDEPES - Convocatorias Oficiales Gob.pe',
    officialRuc: '20137921601',
    searchPattern: 'fondepes'
  },
  {
    name: 'FONDO DE ASEGURAMIENTO EN SALUD DE LA POLICÍA NACIONAL',
    shortName: 'SALUDPOL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/saludpol/informes-publicaciones',
    portalName: 'SALUDPOL - Convocatorias Oficiales Gob.pe',
    officialRuc: '20178922581',
    searchPattern: 'saludpol'
  },
  {
    name: 'PROYECTO ESPECIAL DE INFRAESTRUCTURA DE TRANSPORTE NACIONAL',
    shortName: 'PROVÍAS NACIONAL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pvn/informes-publicaciones',
    portalName: 'Provías Nacional - Convocatorias Oficiales Gob.pe',
    officialRuc: '20503503639',
    searchPattern: '"provias nacional" OR pvn'
  },
  {
    name: 'PROVÍAS DESCENTRALIZADO',
    shortName: 'PROVÍAS DESCENTRALIZADO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pvd/informes-publicaciones',
    portalName: 'Provías Descentralizado - Convocatorias Oficiales Gob.pe',
    officialRuc: '20380419247',
    searchPattern: '"provias descentralizado"'
  },
  {
    name: 'AUTORIDAD PORTUARIA NACIONAL',
    shortName: 'APN',
    convocatoriasUrl: 'https://www.gob.pe/institucion/apn/informes-publicaciones',
    portalName: 'Autoridad Portuaria Nacional (APN) - Convocatorias Gob.pe',
    officialRuc: '20509645150',
    searchPattern: '"autoridad portuaria" OR apn'
  },
  {
    name: 'SUPERINTENDENCIA NACIONAL DE EDUCACIÓN SUPERIOR UNIVERSITARIA',
    shortName: 'SUNEDU',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sunedu/informes-publicaciones',
    portalName: 'SUNEDU - Convocatorias Oficiales Gob.pe',
    officialRuc: '20600044975',
    searchPattern: 'sunedu'
  },
  {
    name: 'COMISIÓN DE PROMOCIÓN DEL PERÚ PARA LA EXPORTACIÓN Y EL TURISMO',
    shortName: 'PROMPERÚ',
    convocatoriasUrl: 'https://www.gob.pe/institucion/promperu/informes-publicaciones',
    portalName: 'PROMPERÚ - Convocatorias Oficiales Gob.pe',
    officialRuc: '20304167142',
    searchPattern: 'promperu'
  },
  {
    name: 'CORPORACIÓN PERUANA DE AEROPUERTOS Y AVIACIÓN COMERCIAL',
    shortName: 'CORPAC',
    convocatoriasUrl: 'https://www.corpac.gob.pe/app/web/convocatorias/',
    portalName: 'CORPAC - Portal Oficial de Convocatorias',
    officialRuc: '20100004675',
    searchPattern: 'corpac'
  },
  {
    name: 'INSTITUTO NACIONAL DE RADIO Y TELEVISIÓN DEL PERÚ',
    shortName: 'IRTP',
    convocatoriasUrl: 'https://www.gob.pe/institucion/irtp/informes-publicaciones',
    portalName: 'IRTP - Convocatorias Oficiales Gob.pe',
    officialRuc: '20338915471',
    searchPattern: 'irtp'
  },
  {
    name: 'CENTRAL DE COMPRAS PÚBLICAS',
    shortName: 'PERÚ COMPRAS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/perucompras/informes-publicaciones',
    portalName: 'PERÚ COMPRAS - Convocatorias Oficiales Gob.pe',
    officialRuc: '20600927818',
    searchPattern: '"peru compras" OR perucompras'
  },
  {
    name: 'SERVICIO NACIONAL DE CAPACITACIÓN PARA LA INDUSTRIA DE LA CONSTRUCCIÓN',
    shortName: 'SENCICO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones',
    portalName: 'SENCICO - Convocatorias Oficiales Gob.pe',
    officialRuc: '20131377810',
    searchPattern: 'sencico'
  },
  {
    name: 'ACADEMIA DE LA MAGISTRATURA',
    shortName: 'AMAG',
    convocatoriasUrl: 'https://www.gob.pe/institucion/amag/informes-publicaciones',
    portalName: 'Academia de la Magistratura (AMAG) - Convocatorias Gob.pe',
    officialRuc: '20290898685',
    searchPattern: '"academia de la magistratura" OR amag'
  },
  {
    name: 'PROGRAMA NACIONAL DE CENTROS JUVENILES',
    shortName: 'PRONACEJ',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pronacej/informes-publicaciones',
    portalName: 'PRONACEJ - Convocatorias Oficiales Gob.pe',
    officialRuc: '20604920192',
    searchPattern: 'pronacej OR "centros juveniles"'
  },
  {
    name: 'INSTITUTO NACIONAL DE INNOVACIÓN AGRARIA',
    shortName: 'INIA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/inia/informes-publicaciones',
    portalName: 'INIA - Convocatorias Oficiales Gob.pe',
    officialRuc: '20131365994',
    searchPattern: 'inia'
  },
  {
    name: 'FONDO DE COOPERACIÓN PARA EL DESARROLLO SOCIAL',
    shortName: 'FONCODES',
    convocatoriasUrl: 'https://www.gob.pe/institucion/foncodes/informes-publicaciones',
    portalName: 'FONCODES - Convocatorias Oficiales Gob.pe',
    officialRuc: '20172606777',
    searchPattern: 'foncodes'
  },
  {
    name: 'INSTITUTO DE INVESTIGACIONES DE LA AMAZONÍA PERUANA',
    shortName: 'IIAP',
    convocatoriasUrl: 'https://www.gob.pe/institucion/iiap/informes-publicaciones',
    portalName: 'IIAP - Convocatorias Oficiales Gob.pe',
    officialRuc: '20171781648',
    searchPattern: 'iiap OR "investigaciones de la amazonia"'
  },
  {
    name: 'SERVICIO DE AGUA POTABLE Y ALCANTARILLADO DE AREQUIPA',
    shortName: 'SEDAPAR',
    convocatoriasUrl: 'https://www.sedapar.com.pe/convocatorias-de-personal/',
    portalName: 'SEDAPAR - Convocatorias de Personal',
    officialRuc: '20100211675',
    searchPattern: 'sedapar'
  },
  {
    name: 'SERVICIO DE AGUA POTABLE Y ALCANTARILLADO DE LA LIBERTAD',
    shortName: 'SEDALIB',
    convocatoriasUrl: 'https://www.sedalib.com.pe/convocatorias/',
    portalName: 'SEDALIB - Convocatorias de Personal',
    officialRuc: '20131911310',
    searchPattern: 'sedalib'
  },
  {
    name: 'SERVICIO DE AGUA POTABLE Y ALCANTARILLADO DE LIMA',
    shortName: 'SEDAPAL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/sedapal/informes-publicaciones',
    portalName: 'SEDAPAL - Convocatorias Oficiales',
    officialRuc: '20100152356',
    searchPattern: 'sedapal'
  },
  {
    name: 'ZONA ARQUEOLÓGICA CARAL',
    shortName: 'ZONA ARQUEOLÓGICA CARAL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/caral/informes-publicaciones',
    portalName: 'Zona Arqueológica Caral - Convocatorias Gob.pe',
    officialRuc: '20507943268',
    searchPattern: '"zona arqueologica caral" OR caral'
  },
  {
    name: 'PROYECTO ESPECIAL CHAVIMOCHIC',
    shortName: 'CHAVIMOCHIC',
    convocatoriasUrl: 'https://www.gob.pe/institucion/chavimochic/informes-publicaciones',
    portalName: 'Proyecto Especial Chavimochic - Convocatorias Gob.pe',
    officialRuc: '20440374248',
    searchPattern: 'chavimochic'
  },
  {
    name: 'PROGRAMA NACIONAL DE CONSERVACIÓN DE BOSQUES',
    shortName: 'BOSQUES',
    convocatoriasUrl: 'https://www.gob.pe/institucion/bosques/informes-publicaciones',
    portalName: 'Programa Nacional de Conservación de Bosques - Convocatorias Gob.pe',
    officialRuc: '20492982171',
    searchPattern: '"conservacion de bosques"'
  },
  {
    name: 'AUTORIDAD NACIONAL DEL AGUA',
    shortName: 'ANA',
    convocatoriasUrl: 'https://www.gob.pe/institucion/ana/informes-publicaciones',
    portalName: 'Autoridad Nacional del Agua (ANA) - Convocatorias Gob.pe',
    officialRuc: '20520711865',
    searchPattern: '"autoridad nacional del agua"'
  },
  {
    name: 'INSTITUTO NACIONAL DE DEFENSA CIVIL',
    shortName: 'INDECI',
    convocatoriasUrl: 'https://www.gob.pe/institucion/indeci/informes-publicaciones',
    portalName: 'INDECI - Convocatorias Oficiales Gob.pe',
    officialRuc: '20135890031',
    searchPattern: 'indeci'
  },
  {
    name: 'ORGANISMO DE FORMALIZACIÓN DE LA PROPIEDAD INFORMAL',
    shortName: 'COFOPRI',
    convocatoriasUrl: 'https://www.gob.pe/institucion/cofopri/informes-publicaciones',
    portalName: 'COFOPRI - Convocatorias Oficiales Gob.pe',
    officialRuc: '20306484479',
    searchPattern: 'cofopri'
  },
  {
    name: 'ORGANISMO SUPERVISOR DE LAS CONTRATACIONES DEL ESTADO',
    shortName: 'OSCE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/osce/informes-publicaciones',
    portalName: 'OSCE / OECE - Convocatorias Oficiales Gob.pe',
    officialRuc: '20419026809',
    searchPattern: 'osce OR oece'
  },
  {
    name: 'OSITRAN',
    shortName: 'OSITRAN',
    convocatoriasUrl: 'https://www.gob.pe/institucion/ositran/informes-publicaciones',
    portalName: 'OSITRAN - Convocatorias Oficiales Gob.pe',
    officialRuc: '20420248645',
    searchPattern: 'ositran'
  },
  {
    name: 'SENACE',
    shortName: 'SENACE',
    convocatoriasUrl: 'https://www.gob.pe/institucion/senace/informes-publicaciones',
    portalName: 'SENACE - Convocatorias Oficiales Gob.pe',
    officialRuc: '20556097055',
    searchPattern: 'senace'
  },
  {
    name: 'INSTITUTO PERUANO DEL DEPORTE',
    shortName: 'IPD',
    convocatoriasUrl: 'https://www.gob.pe/institucion/ipd/informes-publicaciones',
    portalName: 'IPD - Convocatorias Oficiales Gob.pe',
    officialRuc: '20135897044',
    searchPattern: '"instituto peruano del deporte" OR ipd'
  },
  {
    name: 'CENTRO NACIONAL DE ABASTECIMIENTO DE RECURSOS ESTRATÉGICOS EN SALUD',
    shortName: 'CENARES',
    convocatoriasUrl: 'https://www.gob.pe/institucion/cenares/informes-publicaciones',
    portalName: 'CENARES - Convocatorias Oficiales Gob.pe',
    officialRuc: '20538298485',
    searchPattern: 'cenares'
  },
  {
    name: 'PROGRAMA NACIONAL DE INVERSIONES EN SALUD',
    shortName: 'PRONIS',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pronis/informes-publicaciones',
    portalName: 'PRONIS - Convocatorias Oficiales Gob.pe',
    officialRuc: '20601765226',
    searchPattern: 'pronis'
  },
  {
    name: 'PROGRAMA NACIONAL DE INFRAESTRUCTURA EDUCATIVA',
    shortName: 'PRONIED',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pronied/informes-publicaciones',
    portalName: 'PRONIED - Convocatorias Oficiales Gob.pe',
    officialRuc: '20514347221',
    searchPattern: 'pronied'
  },
  {
    name: 'PROGRAMA NACIONAL DE TELECOMUNICACIONES',
    shortName: 'PRONATEL',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pronatel/informes-publicaciones',
    portalName: 'PRONATEL - Convocatorias Oficiales Gob.pe',
    officialRuc: '20604676305',
    searchPattern: 'pronatel'
  },
  {
    name: 'PROGRAMA NACIONAL DE ASISTENCIA SOLIDARIA PENSIÓN 65',
    shortName: 'PENSIÓN 65',
    convocatoriasUrl: 'https://www.gob.pe/institucion/pension65/informes-publicaciones',
    portalName: 'Pensión 65 - Convocatorias Oficiales Gob.pe',
    officialRuc: '20547960051',
    searchPattern: '"pension 65"'
  },
  {
    name: 'PROGRAMA NACIONAL CONTIGO',
    shortName: 'CONTIGO',
    convocatoriasUrl: 'https://www.gob.pe/institucion/contigo/informes-publicaciones',
    portalName: 'Programa Nacional CONTIGO - Convocatorias Gob.pe',
    officialRuc: '20605733281',
    searchPattern: '"programa contigo"'
  },
  {
    name: 'PETROPERÚ',
    shortName: 'PETROPERÚ',
    convocatoriasUrl: 'https://www.petroperu.com.pe/nosotros/trabaja-con-nosotros/',
    portalName: 'Petroperú - Trabaja con Nosotros',
    officialRuc: '20100128218',
    searchPattern: 'petroperu'
  }
];

export function decodeHtmlEntities(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#34;/g, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return code > 0 ? String.fromCharCode(code) : _;
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return code > 0 ? String.fromCharCode(code) : _;
    })
    .replace(/P\uFFFDBLIC/gi, 'PÚBLIC')
    .replace(/NACI\uFFFDN/gi, 'NACIÓN')
    .replace(/EDUCACI\uFFFDN/gi, 'EDUCACIÓN')
    .replace(/DIRECCI\uFFFDN/gi, 'DIRECCIÓN')
    .replace(/ADMINISTRACI\uFFFDN/gi, 'ADMINISTRACIÓN')
    .replace(/GESTI\uFFFDN/gi, 'GESTIÓN')
    .replace(/REGI\uFFFDN/gi, 'REGIÓN')
    .replace(/PER\uFFFD/gi, 'PERÚ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanEntityDisplayName(raw?: string): string {
  const decoded = decodeHtmlEntities(raw);
  if (!decoded) return '';
  // Limpiar prefijos burocráticos de SERVIR como UNIDAD EJECUTORA: "NOMBRE DE LA ENTIDAD"
  const ueMatch = decoded.match(/^UNIDAD\s+EJECUTORA(?:\s+N?[°º]?\s*\d+)?\s*:\s*["«']?([^"»']+)["»']?$/i);
  if (ueMatch && ueMatch[1] && ueMatch[1].trim().length >= 5) {
    return ueMatch[1].trim();
  }
  return decoded.replace(/^["']+|["']+$/g, '').trim();
}

function cleanEntityMatchText(s: string): string {
  return cleanEntityDisplayName(s)
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/["'«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesCanonicalEntity(normRaw: string, entity: CanonicalEntityInfo): boolean {
  const norm = cleanEntityMatchText(normRaw);
  const entName = cleanEntityMatchText(entity.name);
  const entShort = cleanEntityMatchText(entity.shortName);

  // 1. Coincidencia completa del nombre institucional
  if (norm.includes(entName)) {
    return true;
  }

  // 1a. Coincidencias amplias para órganos desconcentrados y unidades ejecutoras de entidades matrices
  if (entShort === 'PGE') {
    if (norm.includes('PROCURADURIA') || /\bPGE\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'MINJUSDH') {
    if (norm.includes('MINISTERIO DE JUSTICIA') || /\bMINJUS\b/.test(norm) || /\bMINJUSDH\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'WARMI NAN') {
    if (norm.includes('WARMI') || norm.includes('PROGRAMA AURORA')) {
      return true;
    }
  }

  if (entShort === 'AGROBANCO') {
    if (norm.includes('AGROBANCO') || norm.includes('BANCO AGROPECUARIO')) {
      return true;
    }
  }

  if (entShort === 'INBP') {
    if (norm.includes('BOMBEROS') || /\bINBP\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'APN') {
    if (norm.includes('AUTORIDAD PORTUARIA') || /\bAPN\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'AMAG') {
    if (norm.includes('ACADEMIA DE LA MAGISTRATURA') || /\bAMAG\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'PRONACEJ') {
    if (norm.includes('PRONACEJ') || norm.includes('CENTROS JUVENILES')) {
      return true;
    }
  }

  if (entShort === 'IIAP') {
    if (norm.includes('IIAP') || (norm.includes('INVESTIGACIONES') && norm.includes('AMAZONIA'))) {
      return true;
    }
  }

  if (entShort === 'PROVIAS NACIONAL') {
    if (norm.includes('PROVIAS NACIONAL') || (norm.includes('PROVIAS') && !norm.includes('DESCENTRALIZADO'))) {
      return true;
    }
  }

  if (entShort === 'GERESA LA LIBERTAD') {
    if ((norm.includes('GERENCIA') || norm.includes('GERESA')) && norm.includes('SALUD') && norm.includes('LA LIBERTAD')) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL DOCENTE DE TRUJILLO') {
    if (norm.includes('HOSPITAL') && norm.includes('DOCENTE') && norm.includes('TRUJILLO')) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL HIPOLITO UNANUE') {
    if (norm.includes('HIPOLITO UNANUE') || /\bHNHU\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL MARIA AUXILIADORA') {
    if (norm.includes('MARIA AUXILIADORA')) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL EMERGENCIAS PEDIATRICAS') {
    if (norm.includes('EMERGENCIAS PEDIATRICAS')) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL CARLOS LANFRANCO') {
    if (norm.includes('CARLOS LANFRANCO') || norm.includes('LANFRANCO LA HOZ')) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL SANTA ROSA PIURA') {
    if (norm.includes('SANTA ROSA') && norm.includes('PIURA')) {
      return true;
    }
  }

  if (entShort === 'BOSQUES') {
    if (norm.includes('CONSERVACION DE BOSQUES')) {
      return true;
    }
  }

  if (entShort === 'OSCE') {
    if (/\bOSCE\b/.test(norm) || /\bOECE\b/.test(norm) || norm.includes('CONTRATACIONES DEL ESTADO')) {
      return true;
    }
  }

  if (entShort === 'FISCALIA') {
    if (
      norm.includes('MINISTERIO PUBLICO') ||
      norm.includes('FISCALIA DE LA NACION') ||
      norm.includes('DISTRITO FISCAL') ||
      norm.includes('MEDICINA LEGAL') ||
      /\bMPFN\b/.test(norm)
    ) {
      return true;
    }
  }

  if (entShort === 'PODER JUDICIAL') {
    if (
      norm.includes('PODER JUDICIAL') ||
      norm.includes('CORTE SUPERIOR DE JUSTICIA') ||
      norm.includes('CORTE SUPREMA')
    ) {
      return true;
    }
  }

  if (entShort === 'ESSALUD') {
    if (
      norm.includes('ESSALUD') ||
      norm.includes('SEGURO SOCIAL DE SALUD') ||
      norm.includes('RED ASISTENCIAL') ||
      norm.includes('RED PRESTACIONAL')
    ) {
      return true;
    }
  }

  if (entShort === 'MINSA') {
    if (
      norm.includes('MINISTERIO DE SALUD') ||
      norm.includes('DIRIS ') ||
      norm.includes('DIRECCION DE REDES INTEGRADAS DE SALUD')
    ) {
      return true;
    }
  }

  if (entShort === 'MININTER') {
    if (
      norm.includes('MINISTERIO DEL INTERIOR') ||
      norm.includes('POLICIA NACIONAL') ||
      norm.includes('REGION POLICIAL') ||
      norm.includes('SANIDAD POLICIAL') ||
      norm.includes('DIRSAPOL')
    ) {
      return true;
    }
  }

  if (entShort === 'MINDEF') {
    if (
      norm.includes('MINISTERIO DE DEFENSA') ||
      norm.includes('EJERCITO DEL PERU') ||
      norm.includes('MARINA DE GUERRA') ||
      norm.includes('FUERZA AEREA') ||
      norm.includes('COMANDO CONJUNTO')
    ) {
      return true;
    }
  }

  // 1b. Coincidencias específicas por entidad
  if (entShort === 'UNAAT') {
    if (norm.includes('ALTOANDINA') || norm.includes('UNAAT') || (norm.includes('TARMA') && norm.includes('UNIVERSIDAD'))) {
      return true;
    }
  }

  if (entShort === 'UNCP') {
    if (norm.includes('CENTRO DEL PERU') || norm.includes('CENTRO DEL PERÚ') || /\bUNCP\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'UNAS') {
    if (norm.includes('AGRARIA DE LA SELVA') || (norm.includes('AGRARIA') && norm.includes('SELVA')) || /\bUNAS\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'UNALM') {
    if (norm.includes('AGRARIA LA MOLINA') || (norm.includes('AGRARIA') && norm.includes('MOLINA')) || /\bUNALM\b/.test(norm)) {
      return true;
    }
  }

  if (entShort === 'UNT') {
    if ((norm.includes('UNIVERSIDAD') && norm.includes('TRUJILLO')) || /\bUNT\b/.test(norm)) {
      if (!norm.includes('JUNTOS')) return true;
    }
  }

  if (entShort === 'UNI') {
    const disqualifiers = [
      'ALTOANDINA', 'TARMA', 'TRUJILLO', 'SAN MARCOS', 'SAN AGUSTIN', 'SAN ANTONIO',
      'SAN CRISTOBAL', 'HUAMANGA', 'ALTIPLANO', 'PIURA', 'CUSCO', 'AMAZONIA',
      'MUNICIPALIDAD', 'GOBIERNO', 'GORE', 'UGEL', 'DRE', 'SELVA', 'CAJAMARCA'
    ];
    if (disqualifiers.some(d => norm.includes(d))) {
      return false;
    }
    return norm.includes('INGENIERIA') || norm.includes('INGENIERÍA') || /\bUNI\b/.test(norm);
  }

  // Coincidencias específicas para Gobiernos Locales / Municipalidades
  if (entShort.includes('COMAS')) {
    if (norm.includes('COMAS') && (norm.includes('MUNICIPALIDAD') || norm.includes('MUNI') || norm.includes('DISTRITAL'))) {
      return true;
    }
  }

  if (entShort.includes('SAN JUAN DE LURIGANCHO')) {
    if (norm.includes('SAN JUAN DE LURIGANCHO') || (norm.includes('MUNICIPALIDAD') && norm.includes('SJL'))) {
      return true;
    }
  }

  if (entShort.includes('VILLA EL SALVADOR')) {
    if (norm.includes('VILLA EL SALVADOR') || (norm.includes('MUNICIPALIDAD') && norm.includes('VES'))) {
      return true;
    }
  }

  if (entShort.includes('PUEBLO LIBRE')) {
    if (norm.includes('PUEBLO LIBRE')) {
      return true;
    }
  }

  if (entShort.includes('MAGDALENA DEL MAR')) {
    if (norm.includes('MAGDALENA')) {
      return true;
    }
  }

  if (entShort.includes('ATE')) {
    if (norm.includes('MUNICIPALIDAD') && (norm.includes('ATE') || norm.includes('VITARTE'))) {
      return true;
    }
  }

  if (entShort.includes('MIRAFLORES')) {
    if (norm.includes('MUNICIPALIDAD') && norm.includes('MIRAFLORES')) {
      return true;
    }
  }

  if (entShort.includes('SAN ISIDRO')) {
    if (norm.includes('MUNICIPALIDAD') && norm.includes('SAN ISIDRO')) {
      return true;
    }
  }

  if (entShort.includes('SAN BORJA')) {
    if (norm.includes('MUNICIPALIDAD') && norm.includes('SAN BORJA')) {
      return true;
    }
  }

  if (entShort.includes('SURCO')) {
    if (norm.includes('MUNICIPALIDAD') && (norm.includes('SURCO') || norm.includes('SANTIAGO DE SURCO'))) {
      return true;
    }
  }

  if (entShort === 'DRE CALLAO') {
    if (norm.includes('CALLAO') && (norm.includes('DRE') || norm.includes('EDUCACION') || norm.includes('EDUCACIÓN'))) {
      return true;
    }
  }

  if (entShort === 'HOSPITAL REZOLA') {
    if (norm.includes('REZOLA')) {
      return true;
    }
  }

  if (entShort === 'ANIN') {
    if (norm.includes('ANIN') || (norm.includes('AUTORIDAD') && norm.includes('INFRAESTRUCTURA'))) {
      return true;
    }
  }

  if (entShort.includes('PAUCAR DEL SARA SARA')) {
    if (norm.includes('PAUCAR') && norm.includes('SARA')) {
      return true;
    }
  }

  // 2. Coincidencia estricta por sigla / acrónimo (debe ser palabra completa o estar entre paréntesis/guiones)
  // NUNCA como subcadena dentro de otra palabra (ej: 'UNI' NO debe coincidir en 'UNIVERSIDAD' o 'MUNICIPALIDAD')
  const escapedShort = entShort.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordBoundaryRegex = new RegExp(`(?:^|[^A-Z0-9])${escapedShort}(?:$|[^A-Z0-9])`, 'i');

  if (wordBoundaryRegex.test(norm)) {
    // Filtros de seguridad para siglas cortas con riesgo de colisión
    if (entShort === 'INS') {
      if (norm.includes('INSN') || norm.includes('MINSA')) return false;
      return norm.includes('SALUD') && /\bINS\b/.test(norm);
    }

    if (entShort === 'ATU') {
      return norm.includes('TRANSPORTE') || /\bATU\b/.test(norm);
    }

    return true;
  }

  return false;
}

/**
 * Resuelve la URL canónica institucional de convocatorias para cualquier entidad dada.
 * Si la entidad no coincide de forma exacta, usa el buscador oficial de SERVIR Talento Perú
 * con los parámetros de la entidad para que el usuario caiga en sus resultados directos,
 * eliminando la redirección ciega a la portada general de www.gob.pe/servir.
 */
const CANONICAL_PORTAL_CACHE = new Map<string, {
  url: string;
  portalName: string;
  isSpecific: boolean;
  shortName?: string;
  searchPattern?: string;
}>();

export function resolveEntityCanonicalPortal(entityName?: string): {
  url: string;
  portalName: string;
  isSpecific: boolean;
  shortName?: string;
  searchPattern?: string;
} {
  if (!entityName || typeof entityName !== 'string') {
    return {
      url: 'https://app.servir.gob.pe/DifusionOfertasExterno/faces/consultas/ofertas_laborales.xhtml',
      portalName: 'SERVIR - Sistema Oficial Talento Perú',
      isSpecific: false
    };
  }

  const cached = CANONICAL_PORTAL_CACHE.get(entityName);
  if (cached) return cached;

  const result = resolveEntityCanonicalPortalUncached(entityName);
  CANONICAL_PORTAL_CACHE.set(entityName, result);
  return result;
}

function resolveEntityCanonicalPortalUncached(entityName: string): {
  url: string;
  portalName: string;
  isSpecific: boolean;
  shortName?: string;
  searchPattern?: string;
} {

  const cleanDisplay = cleanEntityDisplayName(entityName);
  const norm = cleanEntityMatchText(cleanDisplay);

  // 1. Buscar coincidencia en el directorio canónico de forma rigurosa y segura
  for (const entity of CANONICAL_ENTITIES) {
    if (matchesCanonicalEntity(cleanDisplay, entity)) {
      return {
        url: entity.convocatoriasUrl,
        portalName: entity.portalName,
        isSpecific: true,
        shortName: entity.shortName,
        searchPattern: entity.searchPattern
      };
    }
  }

  // 2. Coincidencias por patrones de tipo de institución en gob.pe
  if (norm.includes('GOBIERNO REGIONAL') || norm.includes('GORE')) {
    const goreMatch = norm.match(/(?:GOBIERNO REGIONAL|GORE)\s+(?:DE\s+)?([A-ZÁÉÍÓÚÑ]+)/i);
    const regionName = goreMatch ? goreMatch[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
    if (regionName) {
      return {
        url: `https://www.gob.pe/region${regionName}`,
        portalName: `GORE ${regionName.toUpperCase()} - Portal Institucional Oficial`,
        isSpecific: true,
        shortName: `GORE ${regionName.toUpperCase()}`
      };
    }
  }

  if (norm.includes('MUNICIPALIDAD PROVINCIAL') || norm.includes('MUNICIPALIDAD DISTRITAL') || norm.includes('MUNICIPALIDAD')) {
    const muniMatch = norm.match(/MUNICIPALIDAD\s+(?:PROVINCIAL|DISTRITAL)?\s*(?:DE\s+)?([A-ZÁÉÍÓÚÑ]+)/i);
    const muniName = muniMatch ? muniMatch[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
    if (muniName && muniName.length > 2) {
      const knownValidMuniGob = ['paucarpata', 'pisac', 'maras', 'bellavista', 'socos', 'paucar', 'luricocha', 'llochegua', 'sanisidro-lima', 'magdalena-lima'];
      if (knownValidMuniGob.includes(muniName)) {
        return {
          url: `https://www.gob.pe/muni${muniName}`,
          portalName: `Municipalidad de ${muniName.toUpperCase()} - Portal Oficial`,
          isSpecific: true,
          shortName: `Muni ${muniName.toUpperCase()}`
        };
      }
      // Búsqueda directa ordenada por más recientes 2026 en Gob.pe (marcada como fallback de búsqueda)
      const encodedMuni = encodeURIComponent(`${cleanDisplay.slice(0, 60)} convocatoria 2026`);
      return {
        url: `https://www.gob.pe/busquedas?contenido[]=publicaciones&sort_by=recent&term=${encodedMuni}`,
        portalName: `${cleanDisplay} - Publicaciones Oficiales Gob.pe`,
        isSpecific: false,
        shortName: `Muni ${muniName.toUpperCase()}`
      };
    }
  }

  if (norm.includes('UGEL')) {
    if (norm.includes('PAUCAR') && norm.includes('SARA')) {
      return {
        url: 'https://www.gob.pe/institucion/ugelpaucardelsarasara/informes-publicaciones',
        portalName: 'UGEL Páucar del Sara Sara - Portal Oficial Gob.pe',
        isSpecific: true,
        shortName: 'UGEL PAUCAR DEL SARA SARA',
        searchPattern: '"paucar del sara sara" OR ugelpaucardelsarasara'
      };
    }

    // Extraer nombre de la UGEL eliminando palabras como UGEL, N°, etc.
    const cleanUgelTarget = norm
      .replace(/^.*?\bUGEL\b(?:\s*N[°º]?\s*\d+)?/i, '')
      .replace(/^(?:PROVINCIAL|DISTRITAL)?\s*(?:DE\s+|DEL?\s+|DE\s+LA\s+)?/i, '')
      .trim();

    const slugName = cleanUgelTarget
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');

    if (slugName && slugName.length >= 3 && !/^\d+$/.test(slugName)) {
      return {
        url: `https://www.gob.pe/institucion/ugel${slugName}/informes-publicaciones`,
        portalName: `UGEL ${cleanUgelTarget.toUpperCase()} - Portal Oficial de Convocatorias Gob.pe`,
        isSpecific: true,
        shortName: `UGEL ${cleanUgelTarget.toUpperCase()}`,
        searchPattern: `"ugel ${cleanUgelTarget.toLowerCase()}" OR ugel${slugName}`
      };
    }

    // Fallback para UGELs numeradas o que no tienen portal individual en gob.pe:
    const encodedUgel = encodeURIComponent(`${cleanDisplay.slice(0, 50)} convocatoria 2026`);
    return {
      url: `https://www.gob.pe/busquedas?contenido[]=publicaciones&sort_by=recent&term=${encodedUgel}`,
      portalName: `${cleanDisplay} - Publicaciones Oficiales Gob.pe`,
      isSpecific: false,
      shortName: 'UGEL'
    };
  }

  if (norm.includes('DRE') || norm.includes('DIRECCION REGIONAL DE EDUCACION') || norm.includes('DIRECCIÓN REGIONAL DE EDUCACIÓN') || norm.includes('DIRECCION DE EDUCACION')) {
    if (norm.includes('CALLAO')) {
      return {
        url: 'https://www.gob.pe/institucion/regioncallao-dre/informes-publicaciones',
        portalName: 'DRE Callao - Portal Oficial de Convocatorias Gob.pe',
        isSpecific: true,
        shortName: 'DRE CALLAO'
      };
    }
    const dreMatch = norm.match(/(?:DRE|DIRECCI[OÓ]N\s+(?:REGIONAL\s+)?DE\s+EDUCACI[OÓ]N(?:\s*\(DRE\))?)\s*(?:DEL?|DE\s+LA)?\s*([A-ZÁÉÍÓÚÑ]+)/i);
    const dreName = dreMatch ? dreMatch[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
    if (dreName && dreName.length >= 3) {
      return {
        url: `https://www.gob.pe/institucion/dre${dreName}/informes-publicaciones`,
        portalName: `DRE ${dreName.toUpperCase()} - Portal Oficial de Convocatorias Gob.pe`,
        isSpecific: true,
        shortName: `DRE ${dreName.toUpperCase()}`
      };
    }
  }

  if (norm.includes('HOSPITAL')) {
    if (norm.includes('REZOLA')) {
      return {
        url: 'https://hospitalrezola.gob.pe/gestiondearchivos/src/pages/convocatoria/convocatoria.php',
        portalName: 'Hospital Rezola de Cañete - Portal Oficial de Convocatorias',
        isSpecific: true,
        shortName: 'HOSPITAL REZOLA'
      };
    }
  }

  if (norm.includes('RED DE SALUD') || norm.includes('DIRESA')) {
    if (norm.includes('CONCHUCOS') || norm.includes('HUAYLAS') || norm.includes('PACIFICO NORTE') || norm.includes('PACIFICO SUR') || norm.includes('ANCASH')) {
      return {
        url: 'https://www.gob.pe/institucion/regionancash-diresa/informes-publicaciones',
        portalName: `${cleanDisplay} - DIRESA Áncash Gob.pe`,
        isSpecific: true,
        shortName: 'DIRESA ÁNCASH'
      };
    }
    if (norm.includes('JAUJA') || norm.includes('JUNIN') || norm.includes('HUANCAYO') || norm.includes('TARMA') || norm.includes('CHANCHAMAYO') || norm.includes('SATIPO')) {
      return {
        url: 'https://www.gob.pe/institucion/regionjunin-diresa/informes-publicaciones',
        portalName: `${cleanDisplay} - DIRESA Junín Gob.pe`,
        isSpecific: true,
        shortName: 'DIRESA JUNÍN'
      };
    }
    if (norm.includes('ASCOPE') || norm.includes('TRUJILLO') || norm.includes('LA LIBERTAD') || norm.includes('VIRU') || norm.includes('CHEPEN')) {
      return {
        url: 'https://www.gob.pe/institucion/regionlalibertad-geresa/informes-publicaciones',
        portalName: `${cleanDisplay} - GERESA La Libertad Gob.pe`,
        isSpecific: true,
        shortName: 'GERESA LA LIBERTAD'
      };
    }
  }

  // 3. Fallback de búsqueda ordenada por más recientes 2026 en Gob.pe (marcado isSpecific: false para nunca sobreescribir enlaces reales)
  const encodedEntity = encodeURIComponent(`${cleanDisplay.slice(0, 60)} convocatoria 2026`);
  return {
    url: `https://www.gob.pe/busquedas?contenido[]=publicaciones&sort_by=recent&term=${encodedEntity}`,
    portalName: `${cleanDisplay} - Publicaciones Oficiales Gob.pe`,
    isSpecific: false
  };
}
