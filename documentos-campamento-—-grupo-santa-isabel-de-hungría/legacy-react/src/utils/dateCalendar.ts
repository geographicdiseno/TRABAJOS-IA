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

export interface CalendarDayCell {
  iso: string;
  day: number;
  inMonth: boolean;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(year: number, month1Based: number, day: number): string {
  return `${year}-${pad2(month1Based)}-${pad2(day)}`;
}

export function parseIsoDate(
  value: string
): { year: number; month: number; day: number } | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return null;
  const [y, m, d] = value.trim().split('-').map(Number);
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
  return { year: y, month: m, day: d };
}

/**
 * Formats ISO YYYY-MM-DD as "07/08/2026". Passes non-ISO legacy text through unchanged.
 */
export function formatShortDate(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return `${pad2(parsed.day)}/${pad2(parsed.month)}/${parsed.year}`;
}

/**
 * Formats ISO YYYY-MM-DD as "07 Agosto 2026" (matching Camp Authorization PDF).
 */
export function formatCampDate(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return `${pad2(parsed.day)} ${MONTH_NAMES_ES[parsed.month - 1]} ${parsed.year}`;
}

/**
 * Formats ISO YYYY-MM-DD as "02 de Agosto" (for "En Santiago, a __ del 2026.").
 */
export function formatDayMonthEs(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return `${pad2(parsed.day)} de ${MONTH_NAMES_ES[parsed.month - 1]}`;
}

/**
 * Extracts year from ISO date string, falling back to provided defaultYear.
 */
export function extractYearFromDate(value: string, fallbackYear: string): string {
  const parsed = parseIsoDate(value);
  return parsed ? String(parsed.year) : fallbackYear;
}

/**
 * Formats a location/description combined with an optional ISO date.
 */
export function combineTextAndDate(text: string, isoDate: string): string {
  const cleanText = text.trim();
  const formattedDate = formatShortDate(isoDate).trim();
  if (cleanText && formattedDate) return `${cleanText} (${formattedDate})`;
  return cleanText || formattedDate;
}

/**
 * Builds a 42-cell (6-week) Monday-first calendar grid for a given year & 1-based month.
 */
export function buildCalendarMonthGrid(
  year: number,
  month1Based: number
): CalendarDayCell[] {
  const firstDayDate = new Date(year, month1Based - 1, 1);
  // JS getDay(): 0=Sun..6=Sat -> convert to Monday-first 0=Mon..6=Sun
  const startOffset = (firstDayDate.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month1Based, 0).getDate();
  const prevMonthDays = new Date(year, month1Based - 1, 0).getDate();

  const prevMonth = month1Based === 1 ? 12 : month1Based - 1;
  const prevYear = month1Based === 1 ? year - 1 : year;
  const nextMonth = month1Based === 12 ? 1 : month1Based + 1;
  const nextYear = month1Based === 12 ? year + 1 : year;

  const cells: CalendarDayCell[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({
      iso: toIsoDate(prevYear, prevMonth, day),
      day,
      inMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      iso: toIsoDate(year, month1Based, day),
      day,
      inMonth: true,
    });
  }

  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({
      iso: toIsoDate(nextYear, nextMonth, nextDay),
      day: nextDay,
      inMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
