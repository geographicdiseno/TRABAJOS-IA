const MAX_RUT_CHARS = 9; // Hasta 8 dígitos de cuerpo + 1 dígito verificador
const MIN_RUT_BODY_DIGITS = 6; // RUTs históricos desde 6 dígitos hasta 8 dígitos

/**
 * Limpia un RUT chileno dejando solo dígitos y K mayúscula,
 * limitado al largo máximo estándar de 9 caracteres (8 cuerpo + 1 DV).
 */
export function cleanRut(raw: string): string {
  return raw
    .replace(/[^0-9kK]/g, '')
    .toUpperCase()
    .slice(0, MAX_RUT_CHARS);
}

/**
 * Formatea un RUT chileno como XX.XXX.XXX-K preservando entradas parciales.
 */
export function formatRut(raw: string): string {
  const cleaned = cleanRut(raw);
  if (cleaned.length <= 1) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}

/**
 * Calcula el dígito verificador chileno oficial mediante Módulo 11.
 */
export function computeRutVerifierDigit(bodyDigits: string): string {
  let sum = 0;
  let factor = 2;

  for (let i = bodyDigits.length - 1; i >= 0; i -= 1) {
    sum += Number(bodyDigits[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }

  const remainder = 11 - (sum % 11);
  if (remainder === 11) return '0';
  if (remainder === 10) return 'K';
  return String(remainder);
}

/**
 * Valida un RUT chileno con formato libre o formateado usando algoritmo real Módulo 11.
 * Rechaza RUTs vacíos, demasiado cortos/largos, con caracteres inválidos en el cuerpo,
 * todos ceros o con dígito verificador incorrecto.
 */
export function validateRut(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;

  // Rechazar si tiene letras distintas de K/k o demasiados caracteres alfanuméricos
  const rawAlnum = trimmed.replace(/[.\-\s]/g, '').toUpperCase();
  if (!/^[0-9]+[0-9K]$/.test(rawAlnum)) return false;
  if (rawAlnum.length > MAX_RUT_CHARS) return false;

  const body = rawAlnum.slice(0, -1);
  const dv = rawAlnum.slice(-1);

  if (body.length < MIN_RUT_BODY_DIGITS || body.length > 8) return false;
  if (!/^\d+$/.test(body)) return false;
  if (/^0+$/.test(body)) return false;

  return computeRutVerifierDigit(body) === dv;
}
