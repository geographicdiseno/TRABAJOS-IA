export type YesNo = '' | 'Si' | 'No';
export type PrevisionType = '' | 'Fonasa' | 'Isapre' | 'Otro';
export type AppStep = 'authorization' | 'medical' | 'preview';
export type MedicalSheetId = 1 | 2 | 3 | 4;
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'quota_error' | 'demo_mode';

export interface EmergencyContact {
  nombre: string;
  parentesco: string;
  telefono: string;
}

export interface CampDetails {
  tituloAutorizacion: string;
  nombreCampamento: string;
  anio: string;
  lugarEncuentro: string;
  lugarCampamento: string;
  fechaInicio: string;
  fechaTermino: string;
  horaCitacion: string;
  horaRegreso: string;
  confirmado: boolean;
}

export interface AuthorizationData {
  ciudad: string;
  fechaTexto: string; // ISO YYYY-MM-DD (or legacy free text)
  nombreApoderado: string;
  rutApoderado: string;
  correoApoderado: string;
  nombreBeneficiario: string;
  rutBeneficiario: string;
  unidadBeneficiario: string;
  contactosUrgencia: [EmergencyContact, EmergencyContact];
  firmaApoderadoDataUrl: string;
}

export type DiseaseKey =
  | 'diabetes'
  | 'hipertension'
  | 'cardiaca'
  | 'dolorCabeza'
  | 'vertigo'
  | 'paro'
  | 'asma'
  | 'epoc'
  | 'tuberculosis'
  | 'epilepsia'
  | 'renal'
  | 'autoinmune'
  | 'convulsiones'
  | 'sanguinea'
  | 'oftalmologica'
  | 'auditivas'
  | 'resistenciaInsulina'
  | 'tiroides';

export interface DiseaseOption {
  key: DiseaseKey;
  label: string;
  requiresDetail?: boolean;
}

export type MedicalAttachmentMimeType = 'image/jpeg' | 'image/png' | 'application/pdf';
export type MedicalAttachmentSource = 'scan' | 'upload';

export interface MedicalAttachment {
  id: string;
  name: string;
  mimeType: MedicalAttachmentMimeType;
  source: MedicalAttachmentSource;
  createdAt: string;
  pageCount: number;
  /** Miniatura pequeña referencial para 4.2, Hoja 5 y PDF pág. 5 */
  thumbnailDataUrl: string;
  /** Imágenes renderizadas por página para vista previa navegable (Pág. 6, 7...) e impresión */
  pageDataUrls: string[];
  /** PDF original en base64 (solo cuando mimeType === 'application/pdf') para fusión automática */
  pdfDataUrl?: string;
}

export interface MedicalRecordData {
  // Hoja 1: Datos Personales
  nombreCompleto: string;
  nacionalidad: string;
  nombreSocial: string;
  genero: string;
  fechaNacimiento: string;
  rut: string;
  edad: string;
  estatura: string;
  peso: string;

  // Hoja 1: Datos de Grupo
  nombreGrupo: string;
  unidad: string;
  zona: string;
  distrito: string;

  // Hoja 1: Datos Previsionales
  prevision: PrevisionType;
  previsionOtroEspecifique: string;
  previsionNombre: string;
  tieneSeguroComplementario: YesNo;
  institucionConvenio: string;

  // Hoja 1: Antecedentes Médicos
  grupoSanguineo: string;
  factorRh: string;
  alergias: YesNo;
  alergiasEspecifique: string;
  intoleranciaAlimentaria: YesNo;
  intoleranciaEspecifique: string;

  // Hoja 1: Antecedentes de Salud Mental
  diagnosticoSaludMental: YesNo;
  diagnosticoSaludMentalEspecifique: string;
  altaSaludMental: YesNo;
  altaSaludMentalAnio: string;
  controlSaludMental: YesNo;
  controlSaludMentalEspecifique: string;
  tratamientosSaludMental: string;
  contactoProfesionalSaludMental: string;

  // Hoja 1: Antecedentes Quirúrgicos
  antecedentesQuirurgicos: string;

  // Hoja 2: Historial de Hospitalizaciones
  haEstadoHospitalizado: YesNo;
  ventilacionMecanica: YesNo;
  hospitalizacionFecha: string;
  hospitalizacionCausa: string;

  // Hoja 2: Trastornos Adaptativos o de la Conducta
  trastornosAdaptativosEspecifique: string;
  trastornosAdaptativosTratamientos: string;

  // Hoja 2: Antecedentes de Enfermedades
  enfermedades: Record<DiseaseKey, boolean>;
  enfermedadesEspecifique: string;
  enfermedadesOtra: string;
  enfermedadesTratamientos: string;

  // Hoja 2: Últimas dos semanas
  enfermedadUltimasDosSemanas: YesNo;
  ultimasDosSemanasEspecifique: string;
  ultimasDosSemanasInicioSintomas: string;
  ultimasDosSemanasInicioTratamiento: string;
  ultimasDosSemanasTratamientos: string;

  // Hoja 3: Contacto Infectocontagioso y Viajes
  contactoInfectocontagioso: YesNo;
  contactoInfectocontagiosoCual: string;
  contactoInfectocontagiosoDonde: string;
  viajoExtranjero: YesNo;
  viajoExtranjeroPaisFecha: string;
  viajoExtranjeroFecha: string;
  viajoExtranjeroVacuna: string;
  contactoViajeroExtranjero: YesNo;
  contactoViajeroPais: string;
  viajaraAntesCampamento: YesNo;
  viajaraAntesEspecifique: string;
  viajaraAntesFecha: string;

  // Hoja 3: Antecedentes Dentales
  ultimoControlDental: string;
  tratamientoDentalActual: YesNo;
  tratamientoDentalEspecifique: string;

  // Hoja 3: Antecedentes de Vacunas
  vacunasAlDia: YesNo;
  otraVacunaEspecifique: string;

  // Hoja 3: Necesidades y Tratamientos Específicos
  necesidadesEspecificas: string;

  // Hoja 4: Contactos en caso de emergencia (espejados desde Autorización)
  emergencia1NombreParentesco: string;
  emergencia1Telefono: string;
  emergencia2NombreParentesco: string;
  emergencia2Telefono: string;

  // Hoja 4: Declaración de fidelidad y validación mediante firma única del apoderado
  declaracionFidelidad: boolean;
  apoderadoFirmaNombreRut: string;
  fechaFirmaDia: string;
  fechaFirmaMes: string;
  fechaFirmaAnio: string;

  // Hoja 4: Recetas médicas e indicaciones adjuntas (opcionales, se anexan al final)
  adjuntosMedicos: MedicalAttachment[];
}

export interface DocumentBundleV2 {
  schemaVersion: 2;
  campId: string | null;
  submissionId: string | null;
  updatedAt: string;
  camp: CampDetails;
  authorization: AuthorizationData;
  medical: MedicalRecordData;
}

export interface ValidationIssue {
  field: string;
  message: string;
  step: AppStep;
  sheetId?: MedicalSheetId;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export interface BundleProgress {
  authReady: boolean;
  medicalReady: boolean;
  campValid: boolean;
  campConfirmed: boolean;
  fullReady: boolean;
}

export interface BeneficiarySummary {
  nombre: string;
  rut: string;
  unidad?: string;
}

export interface NormalizedPoint {
  x: number; // 0..1
  y: number; // 0..1
}

export type NormalizedStroke = NormalizedPoint[];
