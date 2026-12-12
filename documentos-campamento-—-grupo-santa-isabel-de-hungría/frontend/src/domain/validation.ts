import { DISEASES_REQUIRING_DETAIL, isOfficialUnit } from './constants';
import { isEndDateOnOrAfterStartDate, parseIsoDate } from './dateCalendar';
import { isValidChilePhone } from './phone';
import { validateRut } from './rut';
import { hasSignatureData } from './signatureProcessor';
import type {
  AuthorizationData,
  BundleProgress,
  CampDetails,
  DiseaseKey,
  DocumentBundleV2,
  MedicalRecordData,
  ValidationIssue,
  ValidationResult,
} from './types';

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

/**
 * Resume la existencia de antecedentes o necesidades médicas relevantes
 * como bandera booleana ("Alerta médica: Sí / No") para proteger detalles clínicos en la planilla.
 */
export function hasMedicalAlert(medical: MedicalRecordData): boolean {
  if (
    medical.alergias === 'Si' ||
    medical.intoleranciaAlimentaria === 'Si' ||
    medical.diagnosticoSaludMental === 'Si' ||
    medical.controlSaludMental === 'Si' ||
    medical.haEstadoHospitalizado === 'Si' ||
    medical.ventilacionMecanica === 'Si' ||
    medical.enfermedadUltimasDosSemanas === 'Si' ||
    medical.contactoInfectocontagioso === 'Si' ||
    medical.viajoExtranjero === 'Si' ||
    medical.contactoViajeroExtranjero === 'Si' ||
    medical.tratamientoDentalActual === 'Si' ||
    medical.vacunasAlDia === 'No'
  ) {
    return true;
  }

  const hasDiseaseChecked = (Object.keys(medical.enfermedades) as DiseaseKey[]).some(
    (key) => Boolean(medical.enfermedades[key]),
  );
  if (hasDiseaseChecked) return true;

  if (
    medical.tratamientosSaludMental.trim() ||
    medical.trastornosAdaptativosEspecifique.trim() ||
    medical.trastornosAdaptativosTratamientos.trim() ||
    medical.enfermedadesOtra.trim() ||
    medical.enfermedadesTratamientos.trim() ||
    medical.ultimasDosSemanasTratamientos.trim() ||
    medical.necesidadesEspecificas.trim()
  ) {
    return true;
  }

  return (medical.adjuntosMedicos?.length ?? 0) > 0;
}

/**
 * Valida la consistencia temporal y de fechas de los datos del campamento.
 */
export function validateCampDetails(camp: CampDetails): ValidationResult {
  const issues: ValidationIssue[] = [];

  const startRaw = camp.fechaInicio.trim();
  const endRaw = camp.fechaTermino.trim();

  if (startRaw && !parseIsoDate(startRaw)) {
    issues.push({
      field: 'fechaInicio',
      message: 'La fecha de inicio del campamento no es una fecha válida.',
      step: 'authorization',
    });
  }

  if (endRaw && !parseIsoDate(endRaw)) {
    issues.push({
      field: 'fechaTermino',
      message: 'La fecha de término del campamento no es una fecha válida.',
      step: 'authorization',
    });
  }

  if (
    startRaw &&
    endRaw &&
    parseIsoDate(startRaw) &&
    parseIsoDate(endRaw) &&
    !isEndDateOnOrAfterStartDate(startRaw, endRaw)
  ) {
    issues.push({
      field: 'fechaTermino',
      message: 'La fecha de término debe ser igual o posterior a la fecha de inicio.',
      step: 'authorization',
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Valida el Paso 1 (Autorización):
 * - Apoderado y beneficiario con RUT chileno real (Módulo 11)
 * - Contacto de urgencia 1 obligatorio con teléfono chileno estricto de 9 dígitos
 * - Contacto de urgencia 2 opcional; si se llena parcialmente exige nombre y teléfono de 9 dígitos
 * - Firma única del apoderado válida (data:image/... o URL https futura)
 */
export function validateAuthorization(auth: AuthorizationData): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (!auth.nombreApoderado.trim()) {
    issues.push({
      field: 'nombreApoderado',
      message: 'Ingrese el nombre completo del apoderado.',
      step: 'authorization',
    });
  }

  if (!auth.rutApoderado.trim()) {
    issues.push({
      field: 'rutApoderado',
      message: 'Ingrese el RUT del apoderado.',
      step: 'authorization',
    });
  } else if (!validateRut(auth.rutApoderado)) {
    issues.push({
      field: 'rutApoderado',
      message: 'El RUT del apoderado no es válido (verifique dígitos y dígito verificador).',
      step: 'authorization',
    });
  }

  if (!auth.correoApoderado.trim()) {
    issues.push({
      field: 'correoApoderado',
      message: 'Ingrese el correo electrónico del apoderado.',
      step: 'authorization',
    });
  } else if (!isValidEmail(auth.correoApoderado)) {
    issues.push({
      field: 'correoApoderado',
      message: 'El correo electrónico del apoderado no es válido (ej: nombre@correo.cl).',
      step: 'authorization',
    });
  }

  if (!auth.nombreBeneficiario.trim()) {
    issues.push({
      field: 'nombreBeneficiario',
      message: 'Ingrese el nombre completo del beneficiario.',
      step: 'authorization',
    });
  }

  if (!auth.rutBeneficiario.trim()) {
    issues.push({
      field: 'rutBeneficiario',
      message: 'Ingrese el RUT del beneficiario.',
      step: 'authorization',
    });
  } else if (!validateRut(auth.rutBeneficiario)) {
    issues.push({
      field: 'rutBeneficiario',
      message: 'El RUT del beneficiario no es válido (verifique dígitos y dígito verificador).',
      step: 'authorization',
    });
  }

  if (!auth.unidadBeneficiario.trim()) {
    issues.push({
      field: 'unidadBeneficiario',
      message: 'Seleccione la unidad del beneficiario.',
      step: 'authorization',
    });
  } else if (!isOfficialUnit(auth.unidadBeneficiario)) {
    issues.push({
      field: 'unidadBeneficiario',
      message: 'Seleccione una de las unidades oficiales del grupo.',
      step: 'authorization',
    });
  }

  const [c1, c2] = auth.contactosUrgencia;
  if (!c1.nombre.trim()) {
    issues.push({
      field: 'contactoUrgencia1Nombre',
      message: 'Ingrese el nombre del primer contacto de urgencia.',
      step: 'authorization',
    });
  }

  if (!c1.telefono.trim()) {
    issues.push({
      field: 'contactoUrgencia1Telefono',
      message: 'Ingrese el teléfono del primer contacto de urgencia (9 dígitos).',
      step: 'authorization',
    });
  } else if (!isValidChilePhone(c1.telefono)) {
    issues.push({
      field: 'contactoUrgencia1Telefono',
      message: 'El teléfono del contacto 1 debe tener exactamente 9 dígitos chilenos (+56 9 XXXX XXXX).',
      step: 'authorization',
    });
  }

  // Contacto 2 es opcional, pero si fue completado parcialmente se advierte/exige coherencia
  const c2HasAnyValue =
    Boolean(c2.nombre.trim()) || Boolean(c2.parentesco.trim()) || Boolean(c2.telefono.trim());
  if (c2HasAnyValue) {
    if (!c2.nombre.trim()) {
      issues.push({
        field: 'contactoUrgencia2Nombre',
        message: 'Complete el nombre del segundo contacto de urgencia o deje la fila vacía.',
        step: 'authorization',
      });
    }
    if (!c2.telefono.trim() || !isValidChilePhone(c2.telefono)) {
      issues.push({
        field: 'contactoUrgencia2Telefono',
        message: 'El teléfono del segundo contacto debe tener 9 dígitos chilenos completos.',
        step: 'authorization',
      });
    }
  }

  if (!hasSignatureData(auth.firmaApoderadoDataUrl)) {
    issues.push({
      field: 'firmaApoderado',
      message: 'Registre la firma única del apoderado (dibujar en pantalla o subir imagen).',
      step: 'authorization',
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Valida el Paso 2 (Ficha Médica) incluyendo campos obligatorios y condicionales,
 * etiquetando cada problema con su hoja exacta (`sheetId: 1 | 2 | 3 | 4`).
 */
export function validateMedicalRecord(medical: MedicalRecordData): ValidationResult {
  const issues: ValidationIssue[] = [];

  // ==================== HOJA 1 ====================
  if (!medical.prevision) {
    issues.push({
      field: 'prevision',
      message: 'Seleccione la previsión de salud: Fonasa, Isapre u Otro (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  } else if (medical.prevision === 'Otro' && !medical.previsionOtroEspecifique.trim()) {
    issues.push({
      field: 'previsionOtroEspecifique',
      message: 'Especifique el sistema previsional seleccionado como "Otro" (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (medical.tieneSeguroComplementario === 'Si' && !medical.institucionConvenio.trim()) {
    issues.push({
      field: 'institucionConvenio',
      message: 'Indique la institución o convenio del seguro complementario (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (medical.alergias === 'Si' && !medical.alergiasEspecifique.trim()) {
    issues.push({
      field: 'alergiasEspecifique',
      message: 'Especifique las alergias declaradas (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (medical.intoleranciaAlimentaria === 'Si' && !medical.intoleranciaEspecifique.trim()) {
    issues.push({
      field: 'intoleranciaEspecifique',
      message: 'Especifique la intolerancia alimentaria declarada (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (medical.diagnosticoSaludMental === 'Si' && !medical.diagnosticoSaludMentalEspecifique.trim()) {
    issues.push({
      field: 'diagnosticoSaludMentalEspecifique',
      message: 'Especifique el diagnóstico de salud mental declarado (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (medical.altaSaludMental === 'Si' && !medical.altaSaludMentalAnio.trim()) {
    issues.push({
      field: 'altaSaludMentalAnio',
      message: 'Indique el año del alta de salud mental (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (medical.controlSaludMental === 'Si' && !medical.controlSaludMentalEspecifique.trim()) {
    issues.push({
      field: 'controlSaludMentalEspecifique',
      message: 'Especifique el control actual de salud mental (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  if (
    medical.contactoProfesionalSaludMental.trim() &&
    !isValidChilePhone(medical.contactoProfesionalSaludMental)
  ) {
    issues.push({
      field: 'contactoProfesionalSaludMental',
      message: 'El teléfono del profesional de salud mental debe tener 9 dígitos chilenos (Hoja 1).',
      step: 'medical',
      sheetId: 1,
    });
  }

  // ==================== HOJA 2 ====================
  if (medical.haEstadoHospitalizado === 'Si' && !medical.hospitalizacionCausa.trim()) {
    issues.push({
      field: 'hospitalizacionCausa',
      message: 'Indique la causa o motivo de la hospitalización (Hoja 2).',
      step: 'medical',
      sheetId: 2,
    });
  }

  const hasMarkedDetailDisease = (Object.keys(medical.enfermedades) as DiseaseKey[]).some(
    (key) => medical.enfermedades[key] && DISEASES_REQUIRING_DETAIL.has(key),
  );
  if (hasMarkedDetailDisease && !medical.enfermedadesEspecifique.trim()) {
    issues.push({
      field: 'enfermedadesEspecifique',
      message: 'Especifique las enfermedades marcadas con † (Hoja 2).',
      step: 'medical',
      sheetId: 2,
    });
  }

  if (
    medical.enfermedadUltimasDosSemanas === 'Si' &&
    !medical.ultimasDosSemanasEspecifique.trim()
  ) {
    issues.push({
      field: 'ultimasDosSemanasEspecifique',
      message: 'Especifique la enfermedad o alteración cursada en las últimas 2 semanas (Hoja 2).',
      step: 'medical',
      sheetId: 2,
    });
  }

  // ==================== HOJA 3 ====================
  if (
    medical.contactoInfectocontagioso === 'Si' &&
    !medical.contactoInfectocontagiosoCual.trim()
  ) {
    issues.push({
      field: 'contactoInfectocontagiosoCual',
      message: 'Indique cuál fue la enfermedad infectocontagiosa (Hoja 3).',
      step: 'medical',
      sheetId: 3,
    });
  }

  if (medical.viajoExtranjero === 'Si' && !medical.viajoExtranjeroPaisFecha.trim()) {
    issues.push({
      field: 'viajoExtranjeroPaisFecha',
      message: 'Indique el país visitado en el extranjero durante el último año (Hoja 3).',
      step: 'medical',
      sheetId: 3,
    });
  }

  if (medical.contactoViajeroExtranjero === 'Si' && !medical.contactoViajeroPais.trim()) {
    issues.push({
      field: 'contactoViajeroPais',
      message: 'Indique el país de origen de la persona que viajó al extranjero (Hoja 3).',
      step: 'medical',
      sheetId: 3,
    });
  }

  if (medical.viajaraAntesCampamento === 'Si' && !medical.viajaraAntesEspecifique.trim()) {
    issues.push({
      field: 'viajaraAntesEspecifique',
      message: 'Especifique dónde y con quiénes viajará antes del campamento (Hoja 3).',
      step: 'medical',
      sheetId: 3,
    });
  }

  if (medical.tratamientoDentalActual === 'Si' && !medical.tratamientoDentalEspecifique.trim()) {
    issues.push({
      field: 'tratamientoDentalEspecifique',
      message: 'Especifique el tratamiento dental actual (Hoja 3).',
      step: 'medical',
      sheetId: 3,
    });
  }

  // ==================== HOJA 4 ====================
  if (!medical.declaracionFidelidad) {
    issues.push({
      field: 'declaracionFidelidad',
      message: 'Debe marcar la casilla de declaración de fidelidad de la información (Hoja 4).',
      step: 'medical',
      sheetId: 4,
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Gate integral previo a generar y enviar el PDF del expediente.
 */
export function validateFullBundle(bundle: DocumentBundleV2): ValidationResult {
  const campResult = validateCampDetails(bundle.camp);
  const authResult = validateAuthorization(bundle.authorization);
  const medicalResult = validateMedicalRecord(bundle.medical);

  const issues = [...campResult.issues, ...authResult.issues, ...medicalResult.issues];
  return { valid: issues.length === 0, issues };
}

/**
 * Calcula indicadores de avance en vivo para el stepper y la barra de estado.
 */
export function getBundleProgress(bundle: DocumentBundleV2): BundleProgress {
  const campValid = validateCampDetails(bundle.camp).valid;
  const authReady = validateAuthorization(bundle.authorization).valid && campValid;
  const medicalReady = validateMedicalRecord(bundle.medical).valid;

  return {
    authReady,
    medicalReady,
    campValid,
    campConfirmed: bundle.camp.confirmado,
    fullReady: authReady && medicalReady,
  };
}
