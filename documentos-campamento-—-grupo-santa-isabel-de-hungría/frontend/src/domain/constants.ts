import type { CampDetails, DiseaseKey, DiseaseOption } from './types';

export function getCurrentYear(referenceDate: Date = new Date()): number {
  return referenceDate.getFullYear();
}

export function getCurrentYearString(referenceDate: Date = new Date()): string {
  return String(getCurrentYear(referenceDate));
}

export const GROUP_INFO = {
  fullName: 'Grupo Guías y Scouts Santa Isabel de Hungría',
  shortName: 'Santa Isabel de Hungría',
  compactName: 'Santa Isabel',
  medicalGroupName: 'SANTA ISABEL DE HUNGRÍA',
  district: 'Distrito Pila del Ganso',
  districtUpper: 'PILA DEL GANSO',
  zone: 'Zona Santiago Oeste',
  zoneUpper: 'SANTIAGO OESTE',
  motto: 'Por la educación, el Deber y la Sabiduría',
  identityLine:
    'Grupo Guías y Scouts Santa Isabel de Hungría · Distrito Pila del Ganso · Zona Santiago Oeste',
  letterheadIdentityLine:
    'Grupo Guías y Scouts Santa Isabel de Hungría · «Por la educación, el Deber y la Sabiduría»',
} as const;

export const LOGO_ASSET_PATH = 'assets/logo-santa-isabel.png';

export function getLogoUrl(baseUrl?: string): string {
  const resolvedBase =
    baseUrl ??
    (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/');
  const normalizedBase = resolvedBase.endsWith('/') ? resolvedBase : `${resolvedBase}/`;
  return `${normalizedBase}${LOGO_ASSET_PATH}`;
}

export const OFFICIAL_UNITS = [
  'MANADA',
  'GOLONDRINAS',
  'COMPAÑÍA',
  'TROPA',
  'AVANZADA',
  'CLAN',
] as const;

export type UnitCode = (typeof OFFICIAL_UNITS)[number];

export const UNIDADES_SUGERIDAS = OFFICIAL_UNITS;
export type UnidadSugerida = UnitCode;

export interface UnitBannerMeta {
  id: UnitCode;
  label: string;
  bannerBgHex: string;
  bannerTextHex: string;
}

export const UNIT_METADATA: Readonly<Record<UnitCode, UnitBannerMeta>> = {
  MANADA: { id: 'MANADA', label: 'MANADA', bannerBgHex: '#F5B700', bannerTextHex: '#1F2937' },
  GOLONDRINAS: { id: 'GOLONDRINAS', label: 'GOLONDRINAS', bannerBgHex: '#1D4ED8', bannerTextHex: '#FFFFFF' },
  'COMPAÑÍA': { id: 'COMPAÑÍA', label: 'COMPAÑÍA', bannerBgHex: '#0891B2', bannerTextHex: '#FFFFFF' },
  TROPA: { id: 'TROPA', label: 'TROPA', bannerBgHex: '#15803D', bannerTextHex: '#FFFFFF' },
  AVANZADA: { id: 'AVANZADA', label: 'AVANZADA', bannerBgHex: '#5E1782', bannerTextHex: '#FFFFFF' },
  CLAN: { id: 'CLAN', label: 'CLAN', bannerBgHex: '#B91C1C', bannerTextHex: '#FFFFFF' },
};

const UNIT_ALIAS_MAP: Record<string, UnitCode> = {
  MANADA: 'MANADA',
  GOLONDRINAS: 'GOLONDRINAS',
  GOLONDRINA: 'GOLONDRINAS',
  BANDADA: 'GOLONDRINAS',
  COMPANIA: 'COMPAÑÍA',
  'COMPAÑIA': 'COMPAÑÍA',
  'COMPAÑÍA': 'COMPAÑÍA',
  TROPA: 'TROPA',
  AVANZADA: 'AVANZADA',
  CLAN: 'CLAN',
};

/**
 * Normaliza el nombre de unidad (mayúsculas, tildes o nombre histórico Bandada -> GOLONDRINAS)
 * hacia el identificador oficial del grupo si corresponde.
 */
export function normalizeUnitName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const folded = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return UNIT_ALIAS_MAP[trimmed.toUpperCase()] ?? UNIT_ALIAS_MAP[folded] ?? trimmed;
}

export function isOfficialUnit(raw: string): raw is UnitCode {
  return (OFFICIAL_UNITS as readonly string[]).includes(normalizeUnitName(raw));
}

/**
 * Matriz exacta de 3 columnas × 6 filas (18 enfermedades) de la Ficha Médica Hoja 2.
 * Se utiliza el símbolo † en lugar de * para no confundirlo con campos obligatorios.
 */
export const DISEASE_ROWS: [DiseaseOption, DiseaseOption, DiseaseOption][] = [
  [
    { key: 'diabetes', label: 'Diabetes mellitus†', requiresDetail: true },
    { key: 'asma', label: 'Asma' },
    { key: 'convulsiones', label: 'Convulsiones†', requiresDetail: true },
  ],
  [
    { key: 'hipertension', label: 'Hipertensión arterial' },
    { key: 'epoc', label: 'EPOC' },
    { key: 'sanguinea', label: 'Alteraciones sanguíneas†', requiresDetail: true },
  ],
  [
    { key: 'cardiaca', label: 'Patología cardiaca†', requiresDetail: true },
    { key: 'tuberculosis', label: 'Tuberculosis' },
    { key: 'oftalmologica', label: 'Alt. oftalmológica†', requiresDetail: true },
  ],
  [
    { key: 'dolorCabeza', label: 'Dolor de cabeza†', requiresDetail: true },
    { key: 'epilepsia', label: 'Epilepsia' },
    { key: 'auditivas', label: 'Alteraciones auditivas†', requiresDetail: true },
  ],
  [
    { key: 'vertigo', label: 'Vértigo / Mareo' },
    { key: 'renal', label: 'Enf. renal†', requiresDetail: true },
    { key: 'resistenciaInsulina', label: 'Resistencia a la insulina' },
  ],
  [
    { key: 'paro', label: 'Paro cardiorespiratorio' },
    { key: 'autoinmune', label: 'Autoinmune†', requiresDetail: true },
    { key: 'tiroides', label: 'Hipo/Hipertiroidismo' },
  ],
];

export const DISEASES_REQUIRING_DETAIL: ReadonlySet<DiseaseKey> = new Set(
  DISEASE_ROWS.flat()
    .filter((item) => item.requiresDetail)
    .map((item) => item.key),
);

export function createEmptyDiseases(): Record<DiseaseKey, boolean> {
  return {
    diabetes: false,
    hipertension: false,
    cardiaca: false,
    dolorCabeza: false,
    vertigo: false,
    paro: false,
    asma: false,
    epoc: false,
    tuberculosis: false,
    epilepsia: false,
    renal: false,
    autoinmune: false,
    convulsiones: false,
    sanguinea: false,
    oftalmologica: false,
    auditivas: false,
    resistenciaInsulina: false,
    tiroides: false,
  };
}

export function createDefaultCampDetails(year: number = getCurrentYear()): CampDetails {
  const yearStr = String(year);
  return {
    tituloAutorizacion: 'Autorización Campamento de Invierno',
    nombreCampamento: `Campamento de Invierno Grupal ${yearStr}`,
    anio: yearStr,
    lugarEncuentro: 'Plaza del Cristo, Las Violetas 5912',
    lugarCampamento: 'Casona cancha de piedra, María Pinto. RM.',
    fechaInicio: `${yearStr}-08-07`,
    fechaTermino: `${yearStr}-08-09`,
    horaCitacion: '19:00 hrs',
    horaRegreso: '19:00 hrs',
    confirmado: false,
  };
}

export const DEFAULT_CAMP_DETAILS: CampDetails = createDefaultCampDetails();
