export const CHILE_PHONE_DIGITS_LENGTH = 9;

/**
 * Extrae hasta 9 dígitos de suscriptor chileno, removiendo cualquier prefijo +56 o 56
 * e ignorando caracteres no numéricos.
 */
export function extractChilePhoneDigits(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+56')) {
    return trimmed.slice(3).replace(/\D/g, '').slice(0, CHILE_PHONE_DIGITS_LENGTH);
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('56') && digits.length > CHILE_PHONE_DIGITS_LENGTH) {
    return digits.slice(2, 2 + CHILE_PHONE_DIGITS_LENGTH);
  }
  return digits.slice(0, CHILE_PHONE_DIGITS_LENGTH);
}

/**
 * Formatea dígitos locales chilenos como "9 8412 3390".
 */
export function formatChilePhoneLocal(digitsOnly: string): string {
  const d = digitsOnly.replace(/\D/g, '').slice(0, CHILE_PHONE_DIGITS_LENGTH);
  if (!d) return '';
  if (d.length <= 1) return d;
  if (d.length <= 5) return `${d.slice(0, 1)} ${d.slice(1)}`;
  return `${d.slice(0, 1)} ${d.slice(1, 5)} ${d.slice(5)}`;
}

/**
 * Construye el teléfono almacenado con prefijo fijo "+56 ", o "" si no hay dígitos.
 */
export function buildStoredChilePhone(digitsOnly: string): string {
  const formatted = formatChilePhoneLocal(digitsOnly);
  return formatted ? `+56 ${formatted}` : '';
}

/**
 * Indica si existe al menos un dígito de suscriptor después de "+56".
 */
export function hasChilePhoneDigits(value: string): boolean {
  return extractChilePhoneDigits(value).length > 0;
}

/**
 * Valida estrictamente un teléfono chileno de 9 dígitos (móvil o fijo nacional).
 */
export function isValidChilePhone(value: string): boolean {
  const digits = extractChilePhoneDigits(value);
  if (digits.length !== CHILE_PHONE_DIGITS_LENGTH) return false;
  if (/^0+$/.test(digits)) return false;
  return true;
}
