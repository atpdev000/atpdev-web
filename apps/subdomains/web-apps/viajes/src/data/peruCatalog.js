import peruUbigeo from './peruUbigeo.json';

/**
 * Rich metadata for all 25 regions of Peru (24 departments + Callao),
 * linked 1-to-1 with official INEI UBIGEO codes ("01".."25") and peruGeo.json.
 */
export const PERU_REGIONS = [
  {
    id: '01',
    name: 'Amazonas',
    capital: 'Chachapoyas',
    macroRegion: 'Selva',
    color: '#1D7A63',
    tagline: 'Kuélap, Catarata Gocta y bosques de neblina',
    highlights: ['Chachapoyas', 'Tingo (Kuélap)', 'Valera (Gocta)', 'Leymebamba', 'Luya (Karajía)'],
    labelOffset: { dx: 0, dy: 4 },
  },
  {
    id: '02',
    name: 'Áncash',
    capital: 'Huaraz',
    macroRegion: 'Sierra',
    color: '#1E6FA8',
    tagline: 'Cordillera Blanca, Laguna 69 y Chavín',
    highlights: ['Huaraz', 'Yungay (Laguna 69)', 'Caraz', 'Chavín de Huántar', 'Chimbote', 'Huarmey'],
    labelOffset: { dx: 0, dy: 2 },
  },
  {
    id: '03',
    name: 'Apurímac',
    capital: 'Abancay',
    macroRegion: 'Sierra',
    color: '#8E5B32',
    tagline: 'Santuario Ampay, Choquequirao y cañones andinos',
    highlights: ['Abancay', 'Andahuaylas', 'Curahuasi', 'Tamburco', 'San Pedro de Cachora'],
    labelOffset: { dx: 0, dy: 2 },
  },
  {
    id: '04',
    name: 'Arequipa',
    capital: 'Arequipa',
    macroRegion: 'Sierra',
    color: '#B84A39',
    tagline: 'Ciudad Blanca, Misti y Valle del Colca',
    highlights: ['Arequipa', 'Yanahuara', 'Chivay (Colca)', 'Yanque', 'Mollendo', 'Camaná'],
    labelOffset: { dx: 0, dy: 4 },
  },
  {
    id: '05',
    name: 'Ayacucho',
    capital: 'Ayacucho',
    macroRegion: 'Sierra',
    color: '#9C3D54',
    tagline: 'Pampa de la Quinua, Millpu y 33 iglesias',
    highlights: ['Ayacucho', 'Quinua', 'Circamarca (Millpu)', 'Huanta', 'Vilcas Huamán'],
    labelOffset: { dx: 0, dy: 4 },
  },
  {
    id: '06',
    name: 'Cajamarca',
    capital: 'Cajamarca',
    macroRegion: 'Sierra',
    color: '#C27D2C',
    tagline: 'Baños del Inca, Cumbemayo y carnaval',
    highlights: ['Cajamarca', 'Los Baños del Inca', 'Namora', 'Celendín', 'Jaén', 'Cutervo'],
    labelOffset: { dx: -2, dy: 0 },
  },
  {
    id: '07',
    name: 'Callao',
    capital: 'Callao',
    macroRegion: 'Costa',
    color: '#2563EB',
    tagline: 'La Punta, Real Felipe e Islas Palomino',
    highlights: ['Callao', 'La Punta', 'Bellavista', 'La Perla', 'Ventanilla'],
    labelOffset: { dx: -22, dy: 2 },
  },
  {
    id: '08',
    name: 'Cusco',
    capital: 'Cusco',
    macroRegion: 'Sierra',
    color: '#B5651D',
    tagline: 'Machu Picchu, Valle Sagrado y Vinicunca',
    highlights: ['Cusco', 'Machupicchu', 'Ollantaytambo', 'Pisac', 'Maras', 'Chinchero', 'Urubamba'],
    labelOffset: { dx: 4, dy: 4 },
  },
  {
    id: '09',
    name: 'Huancavelica',
    capital: 'Huancavelica',
    macroRegion: 'Sierra',
    color: '#6B5B95',
    tagline: 'Tren Macho, lagunas altoandinas y piedra volcánica',
    highlights: ['Huancavelica', 'Castrovirreyna', 'Pampas', 'Lircay', 'Acobamba'],
    labelOffset: { dx: 0, dy: 2 },
  },
  {
    id: '10',
    name: 'Huánuco',
    capital: 'Huánuco',
    macroRegion: 'Sierra',
    color: '#3A7D44',
    tagline: 'Kotosh, Tingo María y la Bella Durmiente',
    highlights: ['Huánuco', 'Rupa-Rupa (Tingo María)', 'Amarilis', 'La Unión', 'Tomay Kichwa'],
    labelOffset: { dx: 0, dy: 2 },
  },
  {
    id: '11',
    name: 'Ica',
    capital: 'Ica',
    macroRegion: 'Costa',
    color: '#C87F28',
    tagline: 'Huacachina, Paracas y Líneas de Nasca',
    highlights: ['Ica', 'Paracas', 'Nasca', 'Pisco', 'Chincha Alta'],
    labelOffset: { dx: -2, dy: 4 },
  },
  {
    id: '12',
    name: 'Junín',
    capital: 'Huancayo',
    macroRegion: 'Sierra',
    color: '#2E8B57',
    tagline: 'Valle del Mantaro, Huaytapallana y Selva Central',
    highlights: ['Huancayo', 'Chanchamayo (La Merced)', 'Tarma', 'Jauja', 'Concepción', 'Satipo'],
    labelOffset: { dx: 2, dy: 2 },
  },
  {
    id: '13',
    name: 'La Libertad',
    capital: 'Trujillo',
    macroRegion: 'Costa',
    color: '#A84448',
    tagline: 'Chan Chan, Huanchaco y marinera norteña',
    highlights: ['Trujillo', 'Huanchaco', 'Moche', 'Pacasmayo', 'Huamachuco'],
    labelOffset: { dx: -4, dy: 2 },
  },
  {
    id: '14',
    name: 'Lambayeque',
    capital: 'Chiclayo',
    macroRegion: 'Costa',
    color: '#B86B27',
    tagline: 'Señor de Sipán, Túcume y Pimentel',
    highlights: ['Chiclayo', 'Lambayeque', 'Pimentel', 'Túcume', 'Zaña', 'Monsefú'],
    labelOffset: { dx: -6, dy: 0 },
  },
  {
    id: '15',
    name: 'Lima',
    capital: 'Lima',
    macroRegion: 'Costa',
    color: '#255C99',
    tagline: 'Miraflores, Barranco, Caral y sierra limeña',
    highlights: ['Miraflores', 'Barranco', 'Lima (Centro)', 'Lunahuaná', 'Canta', 'Supe (Caral)', 'Chosica'],
    labelOffset: { dx: -4, dy: 4 },
  },
  {
    id: '16',
    name: 'Loreto',
    capital: 'Iquitos',
    macroRegion: 'Selva',
    color: '#166D4B',
    tagline: 'Río Amazonas, Iquitos y Pacaya Samiria',
    highlights: ['Iquitos', 'Punchana', 'Belén', 'Nauta', 'Yurimaguas', 'San Juan Bautista'],
    labelOffset: { dx: 0, dy: 0 },
  },
  {
    id: '17',
    name: 'Madre de Dios',
    capital: 'Puerto Maldonado',
    macroRegion: 'Selva',
    color: '#237A4B',
    tagline: 'Tambopata, Lago Sandoval y Parque del Manu',
    highlights: ['Tambopata (Puerto Maldonado)', 'Las Piedras', 'Manu', 'Laberinto', 'Iñapari'],
    labelOffset: { dx: 2, dy: 4 },
  },
  {
    id: '18',
    name: 'Moquegua',
    capital: 'Moquegua',
    macroRegion: 'Costa',
    color: '#9A5B3A',
    tagline: 'Valle de pisco, Ilo y arquitectura colonial',
    highlights: ['Moquegua', 'Ilo', 'Samegua', 'Torata', 'Omate'],
    labelOffset: { dx: 4, dy: 0 },
  },
  {
    id: '19',
    name: 'Pasco',
    capital: 'Cerro de Pasco',
    macroRegion: 'Selva',
    color: '#2E7D5B',
    tagline: 'Oxapampa, Pozuzo y Bosque de Piedras Huayllay',
    highlights: ['Oxapampa', 'Pozuzo', 'Villa Rica', 'Huayllay', 'Chaupimarca'],
    labelOffset: { dx: 2, dy: 2 },
  },
  {
    id: '20',
    name: 'Piura',
    capital: 'Piura',
    macroRegion: 'Costa',
    color: '#0E7C94',
    tagline: 'Máncora, Catacaos, Órganos y sol eterno',
    highlights: ['Máncora', 'Los Órganos', 'Piura', 'Catacaos', 'Colán', 'Sechura'],
    labelOffset: { dx: -4, dy: 4 },
  },
  {
    id: '21',
    name: 'Puno',
    capital: 'Puno',
    macroRegion: 'Sierra',
    color: '#1F5696',
    tagline: 'Lago Titicaca, Uros, Taquile y Candelaria',
    highlights: ['Puno', 'Amantaní', 'Chucuito', 'Juliaca', 'Lampa', 'Pucará'],
    labelOffset: { dx: 0, dy: 6 },
  },
  {
    id: '22',
    name: 'San Martín',
    capital: 'Moyobamba',
    macroRegion: 'Selva',
    color: '#2B8A5E',
    tagline: 'Tarapoto, Laguna Azul y Lamas',
    highlights: ['Tarapoto', 'Sauce (Laguna Azul)', 'Lamas', 'Moyobamba', 'Rioja', 'Morales'],
    labelOffset: { dx: 0, dy: 4 },
  },
  {
    id: '23',
    name: 'Tacna',
    capital: 'Tacna',
    macroRegion: 'Costa',
    color: '#A1463A',
    tagline: 'Arco Parabólico, Boca del Río y Miculla',
    highlights: ['Tacna', 'Pocollay', 'Pachía', 'Calana', 'Sama'],
    labelOffset: { dx: 2, dy: 4 },
  },
  {
    id: '24',
    name: 'Tumbes',
    capital: 'Tumbes',
    macroRegion: 'Costa',
    color: '#0D8A8A',
    tagline: 'Punta Sal, Zorritos y Manglares de Tumbes',
    highlights: ['Canoas de Punta Sal', 'Zorritos', 'Tumbes', 'Zarumilla', 'Aguas Verdes'],
    labelOffset: { dx: -8, dy: -6 },
  },
  {
    id: '25',
    name: 'Ucayali',
    capital: 'Pucallpa',
    macroRegion: 'Selva',
    color: '#1D7452',
    tagline: 'Yarinacocha, Pucallpa y arte shipibo-konibo',
    highlights: ['Callería (Pucallpa)', 'Yarinacocha', 'Aguaytía', 'Padre Abad', 'Atalaya'],
    labelOffset: { dx: 0, dy: 4 },
  },
];

export const PERU_REGION_BY_ID = Object.fromEntries(PERU_REGIONS.map((r) => [r.id, r]));

export function normalizeText(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getDepartmentUbigeo(depId) {
  return peruUbigeo[depId] || { id: depId, name: PERU_REGION_BY_ID[depId]?.name || '', provinces: [] };
}

export function getFlatDistrictsForDepartment(depId) {
  const dep = peruUbigeo[depId];
  if (!dep) return [];
  const out = [];
  for (const prov of dep.provinces) {
    for (const dist of prov.districts) {
      out.push({
        id: dist.id,
        name: dist.name,
        provinceId: prov.id,
        provinceName: prov.name,
        departmentId: depId,
        departmentName: dep.name,
      });
    }
  }
  return out;
}

export function searchDepartmentDistricts(depId, query = '', limit = 60) {
  const all = getFlatDistrictsForDepartment(depId);
  const q = normalizeText(query);
  if (!q) return all.slice(0, limit);
  return all
    .filter((d) => normalizeText(d.name).includes(q) || normalizeText(d.provinceName).includes(q))
    .slice(0, limit);
}

export const TOTAL_PERU_DISTRICTS = Object.values(peruUbigeo).reduce(
  (sum, dep) => sum + dep.provinces.reduce((pSum, prov) => pSum + prov.districts.length, 0),
  0
);

export const TOTAL_PERU_PROVINCES = Object.values(peruUbigeo).reduce(
  (sum, dep) => sum + dep.provinces.length,
  0
);

