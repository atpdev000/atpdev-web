/**
 * World Countries Catalog mapped to Natural Earth / world-atlas ISO-3166 numeric IDs.
 * Supports Scratch-Off World Map + drill-down registry (`hasDetailedMap`) starting with Peru.
 */

export const SCRATCH_PALETTE = [
  '#E04F5F',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#EA580C',
  '#14B8A6',
  '#84CC16',
];

export const WORLD_COUNTRY_META = {
  // América del Sur
  '604': { name: 'Perú', flag: '🇵🇪', continent: 'América del Sur', color: '#E03E52', hasDetailedMap: true },
  '032': { name: 'Argentina', flag: '🇦🇷', continent: 'América del Sur', color: '#38BDF8' },
  '068': { name: 'Bolivia', flag: '🇧🇴', continent: 'América del Sur', color: '#EAB308' },
  '076': { name: 'Brasil', flag: '🇧🇷', continent: 'América del Sur', color: '#10B981' },
  '152': { name: 'Chile', flag: '🇨🇱', continent: 'América del Sur', color: '#EF4444' },
  '170': { name: 'Colombia', flag: '🇨🇴', continent: 'América del Sur', color: '#F59E0B' },
  '218': { name: 'Ecuador', flag: '🇪🇨', continent: 'América del Sur', color: '#FBBF24' },
  '328': { name: 'Guyana', flag: '🇬🇾', continent: 'América del Sur', color: '#22C55E' },
  '600': { name: 'Paraguay', flag: '🇵🇾', continent: 'América del Sur', color: '#F43F5E' },
  '740': { name: 'Surinam', flag: '🇸🇷', continent: 'América del Sur', color: '#14B8A6' },
  '858': { name: 'Uruguay', flag: '🇺🇾', continent: 'América del Sur', color: '#60A5FA' },
  '862': { name: 'Venezuela', flag: '🇻🇪', continent: 'América del Sur', color: '#F97316' },

  // América del Norte y Centroamérica
  '484': { name: 'México', flag: '🇲🇽', continent: 'América del Norte y Centro', color: '#16A34A' },
  '840': { name: 'Estados Unidos', flag: '🇺🇸', continent: 'América del Norte y Centro', color: '#3B82F6' },
  '124': { name: 'Canadá', flag: '🇨🇦', continent: 'América del Norte y Centro', color: '#DC2626' },
  '188': { name: 'Costa Rica', flag: '🇨🇷', continent: 'América del Norte y Centro', color: '#06B6D4' },
  '591': { name: 'Panamá', flag: '🇵🇦', continent: 'América del Norte y Centro', color: '#EC4899' },
  '192': { name: 'Cuba', flag: '🇨🇺', continent: 'América del Norte y Centro', color: '#2563EB' },
  '214': { name: 'República Dominicana', flag: '🇩🇴', continent: 'América del Norte y Centro', color: '#E11D48' },
  '320': { name: 'Guatemala', flag: '🇬🇹', continent: 'América del Norte y Centro', color: '#0EA5E9' },
  '222': { name: 'El Salvador', flag: '🇸🇻', continent: 'América del Norte y Centro', color: '#6366F1' },
  '340': { name: 'Honduras', flag: '🇭🇳', continent: 'América del Norte y Centro', color: '#38BDF8' },
  '558': { name: 'Nicaragua', flag: '🇳🇮', continent: 'América del Norte y Centro', color: '#0284C7' },
  '388': { name: 'Jamaica', flag: '🇯🇲', continent: 'América del Norte y Centro', color: '#84CC16' },
  '630': { name: 'Puerto Rico', flag: '🇵🇷', continent: 'América del Norte y Centro', color: '#F43F5E' },

  // Europa
  '724': { name: 'España', flag: '🇪🇸', continent: 'Europa', color: '#EA580C' },
  '250': { name: 'Francia', flag: '🇫🇷', continent: 'Europa', color: '#3B82F6' },
  '380': { name: 'Italia', flag: '🇮🇹', continent: 'Europa', color: '#10B981' },
  '620': { name: 'Portugal', flag: '🇵🇹', continent: 'Europa', color: '#059669' },
  '826': { name: 'Reino Unido', flag: '🇬🇧', continent: 'Europa', color: '#E11D48' },
  '276': { name: 'Alemania', flag: '🇩🇪', continent: 'Europa', color: '#F59E0B' },
  '756': { name: 'Suiza', flag: '🇨🇭', continent: 'Europa', color: '#EF4444' },
  '528': { name: 'Países Bajos', flag: '🇳🇱', continent: 'Europa', color: '#F97316' },
  '056': { name: 'Bélgica', flag: '🇧🇪', continent: 'Europa', color: '#D97706' },
  '040': { name: 'Austria', flag: '🇦🇹', continent: 'Europa', color: '#EC4899' },
  '300': { name: 'Grecia', flag: '🇬🇷', continent: 'Europa', color: '#0EA5E9' },
  '191': { name: 'Croacia', flag: '🇭🇷', continent: 'Europa', color: '#F43F5E' },
  '203': { name: 'República Checa', flag: '🇨🇿', continent: 'Europa', color: '#6366F1' },
  '616': { name: 'Polonia', flag: '🇵🇱', continent: 'Europa', color: '#E11D48' },
  '372': { name: 'Irlanda', flag: '🇮🇪', continent: 'Europa', color: '#22C55E' },
  '752': { name: 'Suecia', flag: '🇸🇪', continent: 'Europa', color: '#FACC15' },
  '578': { name: 'Noruega', flag: '🇳🇴', continent: 'Europa', color: '#EF4444' },
  '208': { name: 'Dinamarca', flag: '🇩🇰', continent: 'Europa', color: '#F43F5E' },
  '246': { name: 'Finlandia', flag: '🇫🇮', continent: 'Europa', color: '#38BDF8' },
  '352': { name: 'Islandia', flag: '🇮🇸', continent: 'Europa', color: '#06B6D4' },
  '348': { name: 'Hungría', flag: '🇭🇺', continent: 'Europa', color: '#14B8A6' },
  '792': { name: 'Turquía', flag: '🇹🇷', continent: 'Europa', color: '#DC2626' },
  '643': { name: 'Rusia', flag: '🇷🇺', continent: 'Europa', color: '#8B5CF6' },

  // Asia
  '392': { name: 'Japón', flag: '🇯🇵', continent: 'Asia', color: '#F43F5E' },
  '410': { name: 'Corea del Sur', flag: '🇰🇷', continent: 'Asia', color: '#3B82F6' },
  '156': { name: 'China', flag: '🇨🇳', continent: 'Asia', color: '#DC2626' },
  '356': { name: 'India', flag: '🇮🇳', continent: 'Asia', color: '#F97316' },
  '764': { name: 'Tailandia', flag: '🇹🇭', continent: 'Asia', color: '#8B5CF6' },
  '704': { name: 'Vietnam', flag: '🇻🇳', continent: 'Asia', color: '#EF4444' },
  '360': { name: 'Indonesia', flag: '🇮🇩', continent: 'Asia', color: '#10B981' },
  '784': { name: 'Emiratos Árabes', flag: '🇦🇪', continent: 'Asia', color: '#F59E0B' },
  '376': { name: 'Israel', flag: '🇮🇱', continent: 'Asia', color: '#0EA5E9' },
  '400': { name: 'Jordania', flag: '🇯🇴', continent: 'Asia', color: '#D97706' },
  '458': { name: 'Malasia', flag: '🇲🇾', continent: 'Asia', color: '#14B8A6' },
  '608': { name: 'Filipinas', flag: '🇵🇭', continent: 'Asia', color: '#06B6D4' },

  // África
  '504': { name: 'Marruecos', flag: '🇲🇦', continent: 'África', color: '#DC2626' },
  '818': { name: 'Egipto', flag: '🇪🇬', continent: 'África', color: '#D97706' },
  '710': { name: 'Sudáfrica', flag: '🇿🇦', continent: 'África', color: '#10B981' },
  '404': { name: 'Kenia', flag: '🇰🇪', continent: 'África', color: '#EA580C' },
  '834': { name: 'Tanzania', flag: '🇹🇿', continent: 'África', color: '#06B6D4' },
  '450': { name: 'Madagascar', flag: '🇲🇬', continent: 'África', color: '#EC4899' },

  // Oceanía
  '036': { name: 'Australia', flag: '🇦🇺', continent: 'Oceanía', color: '#F59E0B' },
  '554': { name: 'Nueva Zelanda', flag: '🇳🇿', continent: 'Oceanía', color: '#EC4899' },
};

export function getCountryMeta(numericId, fallbackName = '') {
  const key = String(numericId || '').padStart(3, '0');
  const known = WORLD_COUNTRY_META[key];
  if (known) return { id: key, ...known };
  const hash = key.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    id: key,
    name: fallbackName || `País ${key}`,
    flag: '🌍',
    continent: 'Mundo',
    color: SCRATCH_PALETTE[hash % SCRATCH_PALETTE.length],
    hasDetailedMap: false,
  };
}

