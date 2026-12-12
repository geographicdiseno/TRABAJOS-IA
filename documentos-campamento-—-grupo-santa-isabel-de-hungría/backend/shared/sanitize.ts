import { OFFICIAL_UNITS, type UnitCode } from './types';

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

export function normalizeText(raw: unknown, maxLength = 300): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, maxLength);
}

/**
 * Normaliza la unidad hacia uno de los 6 identificadores oficiales de GSIH.
 */
export function normalizeUnitCode(raw: unknown): UnitCode | null {
  const clean = normalizeText(raw, 40);
  if (!clean) return null;
  const folded = clean
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const mapped = UNIT_ALIAS_MAP[clean.toUpperCase()] ?? UNIT_ALIAS_MAP[folded];
  if (mapped && (OFFICIAL_UNITS as readonly string[]).includes(mapped)) {
    return mapped;
  }
  return null;
}

/**
 * Previene inyección de fórmulas en Google Sheets (=, +, -, @, tab, retorno).
 * Útil también para conservar teléfonos "+56 9..." como texto literal en la celda.
 */
export function sanitizeSheetCell(raw: unknown, maxLength = 300): string {
  const clean = normalizeText(raw, maxLength);
  if (!clean) return '';
  if (/^[=+\-@\t\r]/.test(clean)) {
    return `'${clean}`;
  }
  return clean;
}

/**
 * Normaliza un nombre para construir el archivo PDF ASCII seguro.
 */
export function normalizeAsciiFilenameToken(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return cleaned || 'Beneficiario';
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
