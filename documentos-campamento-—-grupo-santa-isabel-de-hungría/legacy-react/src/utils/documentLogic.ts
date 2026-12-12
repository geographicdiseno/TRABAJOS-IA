import {
  DEFAULT_CAMP_DETAILS,
  type AuthorizationData,
  type CampDetails,
  type DocumentBundle,
  type EmergencyContact,
  type MedicalRecordData,
} from '../types/documents';
import { pad2, parseIsoDate } from './dateCalendar';
import { hasSignatureData } from './signatureProcessor';

export interface ValidationIssue {
  field: string;
  label: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

/**
 * Formats a Chilean RUT cleanly as XX.XXX.XXX-K while preserving partial user input.
 */
export function formatRut(raw: string): string {
  const cleaned = raw.replace(/[^0-9kK]/g, '').toUpperCase();
  if (cleaned.length <= 1) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}

/**
 * Calculates age in completed years from an ISO YYYY-MM-DD birth date.
 */
export function calculateAgeFromBirthDate(
  birthDateIso: string,
  referenceDate: Date = new Date()
): string {
  if (!birthDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(birthDateIso)) {
    return '';
  }
  const [yStr, mStr, dStr] = birthDateIso.split('-');
  const birthYear = Number(yStr);
  const birthMonth = Number(mStr);
  const birthDay = Number(dStr);
  if (
    Number.isNaN(birthYear) ||
    Number.isNaN(birthMonth) ||
    Number.isNaN(birthDay)
  ) {
    return '';
  }

  let age = referenceDate.getFullYear() - birthYear;
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();
  if (
    currentMonth < birthMonth ||
    (currentMonth === birthMonth && currentDay < birthDay)
  ) {
    age -= 1;
  }
  if (age < 0 || age > 120) return '';
  return String(age);
}

/**
 * Formats an emergency contact as "Nombre (Parentesco)" for the Medical Record table.
 */
export function formatEmergencyContactLabel(contact: EmergencyContact): string {
  const name = contact.nombre.trim();
  const rel = contact.parentesco.trim();
  if (name && rel) return `${name} (${rel})`;
  return name || rel;
}

/**
 * Formats apoderado name + RUT for the Medical Record signature line.
 */
export function formatApoderadoSignature(nombre: string, rut: string): string {
  const cleanName = nombre.trim();
  const cleanRut = rut.trim();
  if (cleanName && cleanRut) return `${cleanName} — ${cleanRut}`;
  return cleanName || cleanRut;
}

/**
 * Mirrors shared fields from Autorización directly into Ficha Médica so the user
 * never has to fill beneficiary identity, emergency contacts, apoderado signature,
 * or date twice.
 */
export function syncAuthorizationToMedical(
  auth: AuthorizationData,
  medical: MedicalRecordData,
  campAnio = '2026'
): MedicalRecordData {
  const next: MedicalRecordData = { ...medical };

  next.nombreCompleto = auth.nombreBeneficiario.trim();
  next.rut = auth.rutBeneficiario.trim();

  next.emergencia1NombreParentesco = formatEmergencyContactLabel(auth.contactosUrgencia[0]);
  next.emergencia1Telefono = auth.contactosUrgencia[0].telefono.trim();
  next.emergencia2NombreParentesco = formatEmergencyContactLabel(auth.contactosUrgencia[1]);
  next.emergencia2Telefono = auth.contactosUrgencia[1].telefono.trim();

  next.apoderadoFirmaNombreRut = formatApoderadoSignature(
    auth.nombreApoderado,
    auth.rutApoderado
  );

  const parsedAuthDate = parseIsoDate(auth.fechaTexto);
  if (parsedAuthDate) {
    next.fechaFirmaDia = pad2(parsedAuthDate.day);
    next.fechaFirmaMes = pad2(parsedAuthDate.month);
    next.fechaFirmaAnio = String(parsedAuthDate.year);
  } else {
    next.fechaFirmaDia = '';
    next.fechaFirmaMes = '';
    next.fechaFirmaAnio = campAnio.trim() || '2026';
  }

  return next;
}

/**
 * Validates required fields on Step 1 (Autorización).
 */
export function validateAuthorization(auth: AuthorizationData): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (!auth.nombreApoderado.trim()) {
    issues.push({ field: 'nombreApoderado', label: 'Nombre completo del apoderado' });
  }
  if (!auth.rutApoderado.trim()) {
    issues.push({ field: 'rutApoderado', label: 'RUT del apoderado' });
  }
  if (!auth.nombreBeneficiario.trim()) {
    issues.push({ field: 'nombreBeneficiario', label: 'Nombre completo del beneficiario' });
  }
  if (!auth.rutBeneficiario.trim()) {
    issues.push({ field: 'rutBeneficiario', label: 'RUT del beneficiario' });
  }
  if (
    !auth.contactosUrgencia[0].nombre.trim() ||
    !hasChilePhoneDigits(auth.contactosUrgencia[0].telefono)
  ) {
    issues.push({
      field: 'contactoUrgencia1',
      label: 'Al menos un contacto de urgencia (nombre y teléfono)',
    });
  }
  if (!hasSignatureData(auth.firmaApoderadoDataUrl)) {
    issues.push({
      field: 'firmaApoderado',
      label: 'Firma del apoderado (dibujar en pantalla o subir imagen)',
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Validates fields specific to Step 2 (Ficha Médica).
 * Shared identity and emergency contact fields are owned by Step 1 (Autorización).
 */
export function validateMedicalRecord(medical: MedicalRecordData): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (!medical.unidad.trim()) {
    issues.push({ field: 'unidad', label: 'Unidad del grupo' });
  }
  if (!medical.prevision) {
    issues.push({ field: 'prevision', label: 'Previsión de salud (Fonasa, Isapre u Otro)' });
  }
  if (!medical.declaracionFidelidad) {
    issues.push({
      field: 'declaracionFidelidad',
      label: 'Casilla de declaración de fidelidad de la información (Hoja 4)',
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Builds a clean, ASCII-safe filename for the combined exported PDF.
 */
export function buildPdfFilename(beneficiario: string, camp?: CampDetails): string {
  const normalized = beneficiario
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');

  const year = camp?.anio?.replace(/[^0-9]/g, '') || '2026';
  if (!normalized) {
    return `Autorizacion_y_Ficha_Medica_GSIDH_${year}.pdf`;
  }
  return `Autorizacion_y_Ficha_Medica_${normalized}_${year}.pdf`;
}

/**
 * Computes simple completion counts for step clarity.
 */
export function getBundleProgress(bundle: DocumentBundle): {
  authReady: boolean;
  medicalReady: boolean;
  campConfirmed: boolean;
} {
  return {
    authReady: validateAuthorization(bundle.authorization).valid,
    medicalReady: validateMedicalRecord(bundle.medical).valid,
    campConfirmed: bundle.camp.confirmado,
  };
}

/**
 * Formats an ISO date string YYYY-MM-DD into DD/MM/YYYY for Spanish print views.
 */
export function formatDisplayDate(iso: string): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  return iso;
}

/**
 * Derives a clean authorization title from the camp place without duplicating prefixes.
 */
export function buildAuthorizationTitleFromPlace(lugarCampamento: string): string {
  const place = lugarCampamento.trim();
  if (!place) return 'Autorización Campamento';
  if (/^autorizaci[oó]n\b/i.test(place)) return place;
  if (/^campamento\b/i.test(place)) return `Autorización ${place}`;
  return `Autorización Campamento — ${place}`;
}

/**
 * Derives a clean authorization title from the camp name without duplicating prefixes.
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
 * Updates a CampDetails field and automatically keeps the authorization title
 * (and camp year when start date changes) synchronized unless the user entered
 * a custom manual title.
 */
export function updateCampDetailsWithSync<K extends keyof CampDetails>(
  prev: CampDetails,
  key: K,
  value: CampDetails[K]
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
 * Extracts up to 9 Chilean subscriber digits (stripping any leading +56 or 56 country code
 * and ignoring all non-numeric characters).
 */
export function extractChilePhoneDigits(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+56')) {
    return trimmed.slice(3).replace(/\D/g, '').slice(0, 9);
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('56') && digits.length > 9) {
    return digits.slice(2, 11);
  }
  return digits.slice(0, 9);
}

/**
 * Formats Chilean local digits cleanly as "9 8412 3390".
 */
export function formatChilePhoneLocal(digitsOnly: string): string {
  const d = digitsOnly.replace(/\D/g, '').slice(0, 9);
  if (!d) return '';
  if (d.length <= 1) return d;
  if (d.length <= 5) return `${d.slice(0, 1)} ${d.slice(1)}`;
  return `${d.slice(0, 1)} ${d.slice(1, 5)} ${d.slice(5)}`;
}

/**
 * Returns the full stored phone string with fixed "+56 " prefix, or "" if no subscriber digits exist.
 */
export function buildStoredChilePhone(digitsOnly: string): string {
  const formatted = formatChilePhoneLocal(digitsOnly);
  return formatted ? `+56 ${formatted}` : '';
}

/**
 * Checks whether a stored phone string has actual Chilean subscriber digits beyond "+56".
 */
export function hasChilePhoneDigits(value: string): boolean {
  return extractChilePhoneDigits(value).length > 0;
}


