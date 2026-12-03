/**
 * Calcula edad exacta desde "YYYY-MM-DD", "DD/MM/YYYY" o fecha ISO de Google Sheets.
 * @param {string|Date} fechaStr
 * @returns {number}
 */
export function calcularEdad(fechaStr) {
  if (!fechaStr) return 0;

  let fechaNac = null;

  if (fechaStr instanceof Date) {
    fechaNac = fechaStr;
  } else {
    const raw = String(fechaStr).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
      const [y, m, d] = raw.slice(0, 10).split('-').map(Number);
      fechaNac = new Date(y, m - 1, d);
    } else if (raw.includes('/')) {
      const parts = raw.split('/').map(Number);
      if (parts.length === 3) {
        const [d, m, y] = parts;
        fechaNac = new Date(y, m - 1, d);
      }
    } else {
      const parsed = new Date(raw);
      if (!Number.isNaN(parsed.getTime())) fechaNac = parsed;
    }
  }

  if (!fechaNac || Number.isNaN(fechaNac.getTime())) return 0;

  const hoy = new Date();
  let edad = hoy.getFullYear() - fechaNac.getFullYear();
  const m = hoy.getMonth() - fechaNac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fechaNac.getDate())) {
    edad -= 1;
  }
  return Number.isNaN(edad) ? 0 : Math.max(0, edad);
}

/**
 * Formatea un RUT chileno (ej: "21345678k" -> "21.345.678-K").
 * @param {string} value
 * @returns {string}
 */
export function formatRut(value) {
  if (!value) return '';
  const clean = String(value).replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length <= 1) return clean;

  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const cuerpoConPuntos = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpoConPuntos}-${dv}`;
}

/**
 * Devuelve un RUT limpio sin puntos y en mayúsculas para comparaciones e IDs.
 * @param {string} value
 * @returns {string}
 */
export function cleanRut(value) {
  if (!value) return '';
  const clean = String(value).replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length <= 1) return clean;
  return `${clean.slice(0, -1)}-${clean.slice(-1)}`;
}

/**
 * Abre WhatsApp normal en Android Chromium vía intent:// (evitando que
 * WhatsApp Business intercepte wa.me, con fallback automático a wa.me si
 * com.whatsapp no está instalado) y abre wa.me en nueva pestaña para
 * Safari iOS, Firefox Android, WebViews y Desktop.
 * Si recibe un celular chileno de 9 dígitos (9XXXXXXXX), agrega prefijo 56.
 * @param {string} telefono
 * @param {string} [mensaje]
 */
export function openWhatsApp(telefono, mensaje = '') {
  if (!telefono) return;
  let num = String(telefono).replace(/\D/g, '');
  if (!num) return;
  if (num.length === 9 && num.startsWith('9')) {
    num = `56${num}`;
  }
  const encodedMsg = mensaje ? encodeURIComponent(mensaje) : '';
  const query = encodedMsg ? `?text=${encodedMsg}` : '';
  const waUrl = `https://wa.me/${num}${query}`;

  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  const isAndroidChromium =
    /Android/i.test(ua) &&
    /Chrome|EdgA|SamsungBrowser|OPR/i.test(ua) &&
    !/Firefox|\bwv\b/i.test(ua);

  if (isAndroidChromium) {
    const textParam = encodedMsg ? `&text=${encodedMsg}` : '';
    const intentUrl =
      `intent://send?phone=${num}${textParam}` +
      `#Intent;scheme=whatsapp;package=com.whatsapp;` +
      `S.browser_fallback_url=${encodeURIComponent(waUrl)};end`;
    window.location.href = intentUrl;
    return;
  }

  window.open(waUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Inicia llamada telefónica nativa con protocolo tel:.
 * @param {string} telefono
 */
export function openCall(telefono) {
  if (!telefono) return;
  const cleaned = String(telefono).trim().replace(/[^\d+]/g, '');
  if (!cleaned) return;
  window.location.href = `tel:${cleaned}`;
}

/**
 * Abre cliente de correo con protocolo mailto:.
 * @param {string} email
 * @param {string} [subject]
 */
export function openEmail(email, subject = '') {
  if (!email) return;
  const cleanEmail = String(email).trim();
  if (!cleanEmail) return;
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  window.location.href = `mailto:${cleanEmail}${query}`;
}

/**
 * Abre indicaciones en Google Maps en una nueva pestaña.
 * Acepta [lat, lng], { lat, lng }, "lat,lng" o dirección textual.
 * @param {Array<number>|{lat:number,lng:number}|string} coordsOrAddress
 */
export function openGoogleMaps(coordsOrAddress) {
  if (!coordsOrAddress) return;
  let destination = '';

  if (Array.isArray(coordsOrAddress) && coordsOrAddress.length >= 2) {
    destination = `${coordsOrAddress[0]},${coordsOrAddress[1]}`;
  } else if (
    typeof coordsOrAddress === 'object' &&
    coordsOrAddress.lat !== undefined &&
    coordsOrAddress.lng !== undefined
  ) {
    destination = `${coordsOrAddress.lat},${coordsOrAddress.lng}`;
  } else {
    destination = String(coordsOrAddress).trim();
  }

  if (!destination) return;
  const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export const OFFICIAL_COMMUNITIES = [
  'Kuyenquitral',
  'Antumawida',
  'Kayisaya',
  'Quriqala',
];

/**
 * Normaliza el nombre de comunidad evitando duplicados por espacios o mayúsculas.
 * @param {string} comunidad
 * @returns {string}
 */
export function normalizarComunidad(comunidad) {
  if (!comunidad) return 'Sin comunidad';
  const compact = String(comunidad).trim().replace(/\s+/g, ' ');
  if (!compact) return 'Sin comunidad';

  // Si viene todo en mayúsculas o todo en minúsculas, aplicamos Capitalización limpia
  const isAllUpper = compact === compact.toUpperCase();
  const isAllLower = compact === compact.toLowerCase();
  if (isAllUpper || isAllLower) {
    return compact
      .toLowerCase()
      .split(' ')
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }
  return compact;
}

/**
 * Clave canónica (sin tildes ni mayúsculas) para agrupar comunidades sin duplicar.
 * @param {string} comunidad
 * @returns {string}
 */
export function claveComunidad(comunidad) {
  return normalizarComunidad(comunidad)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Construye la lista deduplicada de comunidades disponibles (oficiales + existentes).
 * @param {string[]} extraCommunities
 * @param {string} currentComunidad
 * @returns {string[]}
 */
export function getComunidadOptions(extraCommunities = [], currentComunidad = '') {
  const seen = new Map();
  const addOption = (raw) => {
    const clean = normalizarComunidad(raw);
    if (!clean || clean === 'Sin comunidad') return;
    const key = claveComunidad(clean);
    if (!seen.has(key)) seen.set(key, clean);
  };
  OFFICIAL_COMMUNITIES.forEach(addOption);
  (extraCommunities || []).forEach(addOption);
  if (currentComunidad) addOption(currentComunidad);
  return Array.from(seen.values());
}
