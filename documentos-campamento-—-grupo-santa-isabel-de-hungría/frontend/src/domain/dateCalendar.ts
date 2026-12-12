import { getCurrentYear } from './constants';

export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export const WEEKDAY_SHORT_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'] as const;

export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
}

export interface CalendarDayCell {
  iso: string;
  day: number;
  inMonth: boolean;
  disabled: boolean;
}

export interface CalendarYearBounds {
  minYear: number;
  maxYear: number;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(year: number, month1Based: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month1Based)}-${pad2(day)}`;
}

/**
 * Parsea y valida estrictamente una fecha ISO YYYY-MM-DD real en el calendario gregoriano.
 * Rechaza fechas imposibles como 2026-02-31, 2025-02-29 o 2026-04-31 y acepta bisiestos reales.
 */
export function parseIsoDate(value: string): ParsedIsoDate | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;

  const [y, m, d] = trimmed.split('-').map(Number);
  if (
    Number.isNaN(y) ||
    Number.isNaN(m) ||
    Number.isNaN(d) ||
    m < 1 ||
    m > 12 ||
    d < 1 ||
    d > 31
  ) {
    return null;
  }

  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return null;
  }

  return { year: y, month: m, day: d };
}

/**
 * Calcula edad en años cumplidos desde una fecha de nacimiento ISO válida.
 * Retorna '' si la fecha se borra, es inválida o queda fuera del rango [0, 120].
 */
export function calculateAgeFromBirthDate(
  birthDateIso: string,
  referenceDate: Date = new Date(),
): string {
  const parsed = parseIsoDate(birthDateIso);
  if (!parsed) return '';

  let age = referenceDate.getFullYear() - parsed.year;
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();

  if (
    currentMonth < parsed.month ||
    (currentMonth === parsed.month && currentDay < parsed.day)
  ) {
    age -= 1;
  }

  if (age < 0 || age > 120) return '';
  return String(age);
}

/**
 * Verifica que la fecha de término sea igual o posterior a la fecha de inicio.
 * Si alguna fecha está vacía o no es ISO, retorna true (las validaciones de presencia/formato van aparte).
 */
export function isEndDateOnOrAfterStartDate(startIso: string, endIso: string): boolean {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return true;
  return toIsoDate(end.year, end.month, end.day) >= toIsoDate(start.year, start.month, start.day);
}

/**
 * Formatea ISO YYYY-MM-DD como "07/08/2026". Preserva texto libre heredado sin alterar.
 */
export function formatShortDate(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return `${pad2(parsed.day)}/${pad2(parsed.month)}/${parsed.year}`;
}

/**
 * Alias semántico de formatShortDate para compatibilidad con vistas de impresión.
 */
export function formatDisplayDate(iso: string): string {
  return formatShortDate(iso);
}

/**
 * Formatea ISO YYYY-MM-DD como "07 Agosto 2026".
 */
export function formatCampDate(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return `${pad2(parsed.day)} ${MONTH_NAMES_ES[parsed.month - 1]} ${parsed.year}`;
}

/**
 * Formatea ISO YYYY-MM-DD como "02 de Agosto" (para "En Santiago, a __ del AAAA.").
 */
export function formatDayMonthEs(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return `${pad2(parsed.day)} de ${MONTH_NAMES_ES[parsed.month - 1]}`;
}

/**
 * Extrae el año de una fecha ISO válida o recurre al fallback provisto.
 */
export function extractYearFromDate(value: string, fallbackYear: string): string {
  const parsed = parseIsoDate(value);
  return parsed ? String(parsed.year) : fallbackYear;
}

/**
 * Une texto libre y fecha ISO formateada como "Argentina (15/01/2026)".
 */
export function combineTextAndDate(text: string, isoDate: string): string {
  const cleanText = text.trim();
  const formattedDate = formatShortDate(isoDate).trim();
  if (cleanText && formattedDate) return `${cleanText} (${formattedDate})`;
  return cleanText || formattedDate;
}

export function getTodayIso(referenceDate: Date = new Date()): string {
  return toIsoDate(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    referenceDate.getDate(),
  );
}

/**
 * Límites dinámicos de año para el calendario (nunca hardcodeados a 2026).
 */
export function getDefaultCalendarYearBounds(
  referenceDate: Date = new Date(),
): CalendarYearBounds {
  const currentYear = getCurrentYear(referenceDate);
  return {
    minYear: currentYear - 100,
    maxYear: currentYear + 5,
  };
}

/**
 * Ajusta cualquier (year, month) al rango cerrado [minYear/1 .. maxYear/12] sin hacer wrap.
 */
export function clampCalendarMonth(
  year: number,
  month1Based: number,
  minYear: number,
  maxYear: number,
): { year: number; month: number } {
  const safeMin = Math.min(minYear, maxYear);
  const safeMax = Math.max(minYear, maxYear);
  const normalizedMonth = Math.max(1, Math.min(12, Math.trunc(month1Based)));

  if (year < safeMin) return { year: safeMin, month: 1 };
  if (year > safeMax) return { year: safeMax, month: 12 };
  return { year: Math.trunc(year), month: normalizedMonth };
}

/**
 * Avanza o retrocede meses con clamp estricto en [minYear/1 .. maxYear/12].
 * Impide el bug de saltar de Enero(minYear) a Diciembre(minYear).
 */
export function stepCalendarMonth(
  year: number,
  month1Based: number,
  deltaMonths: number,
  minYear: number,
  maxYear: number,
): { year: number; month: number } {
  const safeMin = Math.min(minYear, maxYear);
  const safeMax = Math.max(minYear, maxYear);

  const totalCurrent = year * 12 + (month1Based - 1);
  const minTotal = safeMin * 12;
  const maxTotal = safeMax * 12 + 11;
  const nextTotal = Math.max(minTotal, Math.min(maxTotal, totalCurrent + deltaMonths));

  return {
    year: Math.floor(nextTotal / 12),
    month: (nextTotal % 12) + 1,
  };
}

export function isIsoDateWithinYearBounds(
  iso: string,
  minYear: number,
  maxYear: number,
): boolean {
  const parsed = parseIsoDate(iso);
  if (!parsed) return false;
  const safeMin = Math.min(minYear, maxYear);
  const safeMax = Math.max(minYear, maxYear);
  return parsed.year >= safeMin && parsed.year <= safeMax;
}

/**
 * Construye una grilla calendario de 42 celdas (6 semanas, inicio Lunes)
 * respetando límites dinámicos [minYear, maxYear].
 */
export function buildCalendarMonthGrid(
  year: number,
  month1Based: number,
  bounds?: Partial<CalendarYearBounds>,
): CalendarDayCell[] {
  const defaults = getDefaultCalendarYearBounds();
  const minYear = bounds?.minYear ?? defaults.minYear;
  const maxYear = bounds?.maxYear ?? defaults.maxYear;
  const clamped = clampCalendarMonth(year, month1Based, minYear, maxYear);

  const firstDayDate = new Date(clamped.year, clamped.month - 1, 1);
  // JS getDay(): 0=Dom..6=Sáb -> Lunes=0..Domingo=6
  const startOffset = (firstDayDate.getDay() + 6) % 7;
  const daysInMonth = new Date(clamped.year, clamped.month, 0).getDate();
  const prevMonthDays = new Date(clamped.year, clamped.month - 1, 0).getDate();

  const prevMonth = clamped.month === 1 ? 12 : clamped.month - 1;
  const prevYear = clamped.month === 1 ? clamped.year - 1 : clamped.year;
  const nextMonth = clamped.month === 12 ? 1 : clamped.month + 1;
  const nextYear = clamped.month === 12 ? clamped.year + 1 : clamped.year;

  const cells: CalendarDayCell[] = [];

  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const day = prevMonthDays - i;
    const iso = toIsoDate(prevYear, prevMonth, day);
    cells.push({
      iso,
      day,
      inMonth: false,
      disabled: !isIsoDateWithinYearBounds(iso, minYear, maxYear),
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = toIsoDate(clamped.year, clamped.month, day);
    cells.push({
      iso,
      day,
      inMonth: true,
      disabled: !isIsoDateWithinYearBounds(iso, minYear, maxYear),
    });
  }

  let nextDay = 1;
  while (cells.length < 42) {
    const iso = toIsoDate(nextYear, nextMonth, nextDay);
    cells.push({
      iso,
      day: nextDay,
      inMonth: false,
      disabled: !isIsoDateWithinYearBounds(iso, minYear, maxYear),
    });
    nextDay += 1;
  }

  return cells;
}
