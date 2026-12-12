import { DEFAULT_CAMP_DETAILS, getCurrentYearString, normalizeUnitName } from './constants';
import { pad2, parseIsoDate } from './dateCalendar';
import type {
  AuthorizationData,
  CampDetails,
  EmergencyContact,
  MedicalRecordData,
} from './types';

/**
 * Formatea un contacto de urgencia como "Nombre (Parentesco)" para la Ficha Médica.
 */
export function formatEmergencyContactLabel(contact: EmergencyContact): string {
  const name = contact.nombre.trim();
  const rel = contact.parentesco.trim();
  if (name && rel) return `${name} (${rel})`;
  return name || rel;
}

/**
 * Formatea nombre y RUT del apoderado para la línea de validación en Hoja 4.
 * Usa separador institucional "·" (sin em-dash).
 */
export function formatApoderadoSignature(nombre: string, rut: string): string {
  const cleanName = nombre.trim();
  const cleanRut = rut.trim();
  if (cleanName && cleanRut) return `${cleanName} · ${cleanRut}`;
  return cleanName || cleanRut;
}

/**
 * Sincroniza unidireccionalmente los campos compartidos desde Autorización hacia Ficha Médica:
 * identidad del beneficiario, contactos de emergencia, identificación del apoderado y fecha de firma.
 */
export function syncAuthorizationToMedical(
  auth: AuthorizationData,
  medical: MedicalRecordData,
  campAnio: string = getCurrentYearString(),
): MedicalRecordData {
  const next: MedicalRecordData = { ...medical };

  next.nombreCompleto = auth.nombreBeneficiario.trim();
  next.rut = auth.rutBeneficiario.trim();
  next.unidad = normalizeUnitName(auth.unidadBeneficiario);

  next.emergencia1NombreParentesco = formatEmergencyContactLabel(auth.contactosUrgencia[0]);
  next.emergencia1Telefono = auth.contactosUrgencia[0].telefono.trim();
  next.emergencia2NombreParentesco = formatEmergencyContactLabel(auth.contactosUrgencia[1]);
  next.emergencia2Telefono = auth.contactosUrgencia[1].telefono.trim();

  next.apoderadoFirmaNombreRut = formatApoderadoSignature(
    auth.nombreApoderado,
    auth.rutApoderado,
  );

  const parsedAuthDate = parseIsoDate(auth.fechaTexto);
  if (parsedAuthDate) {
    next.fechaFirmaDia = pad2(parsedAuthDate.day);
    next.fechaFirmaMes = pad2(parsedAuthDate.month);
    next.fechaFirmaAnio = String(parsedAuthDate.year);
  } else {
    next.fechaFirmaDia = '';
    next.fechaFirmaMes = '';
    next.fechaFirmaAnio = campAnio.trim() || getCurrentYearString();
  }

  return next;
}

/**
 * Deriva un título limpio de autorización desde el lugar de campamento sin duplicar prefijos.
 */
export function buildAuthorizationTitleFromPlace(lugarCampamento: string): string {
  const place = lugarCampamento.trim();
  if (!place) return 'Autorización Campamento';
  if (/^autorizaci[oó]n\b/i.test(place)) return place;
  if (/^campamento\b/i.test(place)) return `Autorización ${place}`;
  return `Autorización Campamento · ${place}`;
}

/**
 * Deriva un título limpio de autorización desde el nombre del campamento sin duplicar prefijos.
 */
export function buildAuthorizationTitleFromCampName(nombreCampamento: string): string {
  const name = nombreCampamento.trim();
  if (!name) return 'Autorización Campamento';
  if (/^autorizaci[oó]n\b/i.test(name)) return name;
  return `Autorización ${name}`;
}

function isAutoManagedTitle(title: string, camp: CampDetails): boolean {
  const trimmed = title.trim();
  if (!trimmed) return true;
  if (trimmed === DEFAULT_CAMP_DETAILS.tituloAutorizacion) return true;
  if (trimmed === 'Autorización Campamento') return true;
  if (trimmed === buildAuthorizationTitleFromPlace(camp.lugarCampamento)) return true;
  if (trimmed === buildAuthorizationTitleFromCampName(camp.nombreCampamento)) return true;
  return false;
}

/**
 * Actualiza un campo de CampDetails manteniendo sincronizados automáticamente
 * el título de autorización (si no fue editado manualmente) y el año del campamento
 * al cambiar la fecha de inicio.
 */
export function updateCampDetailsWithSync<K extends keyof CampDetails>(
  prev: CampDetails,
  key: K,
  value: CampDetails[K],
): CampDetails {
  const next: CampDetails = { ...prev, [key]: value };

  if (key === 'lugarCampamento') {
    if (isAutoManagedTitle(prev.tituloAutorizacion, prev)) {
      next.tituloAutorizacion = buildAuthorizationTitleFromPlace(String(value));
    }
  } else if (key === 'nombreCampamento') {
    if (isAutoManagedTitle(prev.tituloAutorizacion, prev)) {
      next.tituloAutorizacion = buildAuthorizationTitleFromCampName(String(value));
    }
  } else if (key === 'fechaInicio') {
    const nextParsed = parseIsoDate(String(value));
    const prevParsed = parseIsoDate(prev.fechaInicio);
    if (
      nextParsed &&
      (!prev.anio.trim() ||
        prev.anio === DEFAULT_CAMP_DETAILS.anio ||
        (prevParsed && prev.anio === String(prevParsed.year)))
    ) {
      next.anio = String(nextParsed.year);
    }
  }

  return next;
}

/**
 * Genera el mensaje oficial para el apoderado tras recibir sus documentos
 * (sin mencionar la palabra "folio" ni números correlativos internos).
 */
export function buildGuardianConfirmationMessage(beneficiario: string): string {
  const cleanName = beneficiario.trim().replace(/\s+/g, ' ');
  return cleanName
    ? `Recibidos los documentos GSIH-${cleanName}`
    : 'Recibidos los documentos GSIH';
}

/**
 * Genera un nombre de archivo ASCII seguro siguiendo el estándar GSIH:
 * - Con código asignado por backend (ej: "GSIH-0001"): "GSIH-0001_Nombre_Apellido.pdf"
 * - Local previo al envío: "GSIH_Nombre_Apellido.pdf"
 */
export function buildPdfFilename(
  beneficiario: string,
  assignedCodeOrLegacy?: string | Pick<CampDetails, 'anio'>,
): string {
  const normalized = beneficiario
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');

  const assignedCode =
    typeof assignedCodeOrLegacy === 'string' && assignedCodeOrLegacy.trim()
      ? assignedCodeOrLegacy.trim()
      : '';
  const prefix = assignedCode || 'GSIH';

  if (!normalized) {
    return `${prefix}_Beneficiario.pdf`;
  }
  return `${prefix}_${normalized}.pdf`;
}
