import { SAMPLE_SIGNATURE_DATA_URL } from '../utils/signatureProcessor';

export const LOGO_URL = '/assets/aistudio/LOGO_SANTA_6136502e.png';

export type YesNo = '' | 'Si' | 'No';
export type PrevisionType = '' | 'Fonasa' | 'Isapre' | 'Otro';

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
  fechaTexto: string; // e.g., "03 de Agosto"
  nombreApoderado: string;
  rutApoderado: string;
  nombreBeneficiario: string;
  rutBeneficiario: string;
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
}

// Exact 3-column x 6-row layout from Ficha Médica PDF page 2
export const DISEASE_ROWS: [DiseaseOption, DiseaseOption, DiseaseOption][] = [
  [
    { key: 'diabetes', label: 'Diabetes mellitus*' },
    { key: 'asma', label: 'Asma' },
    { key: 'convulsiones', label: 'Convulsiones*' },
  ],
  [
    { key: 'hipertension', label: 'Hipertensión arterial' },
    { key: 'epoc', label: 'EPOC' },
    { key: 'sanguinea', label: 'Alteraciones sanguíneas*' },
  ],
  [
    { key: 'cardiaca', label: 'Patología cardiaca*' },
    { key: 'tuberculosis', label: 'Tuberculosis' },
    { key: 'oftalmologica', label: 'Alt. oftalmológica*' },
  ],
  [
    { key: 'dolorCabeza', label: 'Dolor de cabeza*' },
    { key: 'epilepsia', label: 'Epilepsia' },
    { key: 'auditivas', label: 'Alteraciones auditivas*' },
  ],
  [
    { key: 'vertigo', label: 'Vértigo / Mareo' },
    { key: 'renal', label: 'Enf. renal*' },
    { key: 'resistenciaInsulina', label: 'Resistencia a la insulina' },
  ],
  [
    { key: 'paro', label: 'Paro cardiorespiratorio' },
    { key: 'autoinmune', label: 'Autoinmune*' },
    { key: 'tiroides', label: 'Hipo/Hipertiroidismo' },
  ],
];

export const UNIDADES_SUGERIDAS = [
  'Bandada',
  'Manada',
  'Compañía',
  'Tropa',
  'Avanzada',
  'Clan',
];

export interface MedicalRecordData {
  // Page 1: Datos Personales
  nombreCompleto: string;
  nacionalidad: string;
  nombreSocial: string;
  genero: string;
  fechaNacimiento: string;
  rut: string;
  edad: string;
  estatura: string;
  peso: string;

  // Page 1: Datos de Grupo
  nombreGrupo: string;
  unidad: string;
  zona: string;
  distrito: string;

  // Page 1: Datos Previsionales
  prevision: PrevisionType;
  previsionOtroEspecifique: string;
  previsionNombre: string;
  tieneSeguroComplementario: YesNo;
  institucionConvenio: string;

  // Page 1: Antecedentes Médicos
  grupoSanguineo: string;
  factorRh: string;
  alergias: YesNo;
  alergiasEspecifique: string;
  intoleranciaAlimentaria: YesNo;
  intoleranciaEspecifique: string;

  // Page 1: Antecedentes de Salud Mental
  diagnosticoSaludMental: YesNo;
  diagnosticoSaludMentalEspecifique: string;
  altaSaludMental: YesNo;
  altaSaludMentalAnio: string;
  controlSaludMental: YesNo;
  controlSaludMentalEspecifique: string;
  tratamientosSaludMental: string;
  contactoProfesionalSaludMental: string;

  // Page 1: Antecedentes Quirúrgicos
  antecedentesQuirurgicos: string;

  // Page 2: Historial de Hospitalizaciones
  haEstadoHospitalizado: YesNo;
  ventilacionMecanica: YesNo;
  hospitalizacionFecha: string;
  hospitalizacionCausa: string;

  // Page 2: Trastornos Adaptativos o de la Conducta
  trastornosAdaptativosEspecifique: string;
  trastornosAdaptativosTratamientos: string;

  // Page 2: Antecedentes de Enfermedades
  enfermedades: Record<DiseaseKey, boolean>;
  enfermedadesEspecifique: string;
  enfermedadesOtra: string;
  enfermedadesTratamientos: string;

  // Page 2: Últimas dos semanas
  enfermedadUltimasDosSemanas: YesNo;
  ultimasDosSemanasEspecifique: string;
  ultimasDosSemanasInicioSintomas: string;
  ultimasDosSemanasInicioTratamiento: string;
  ultimasDosSemanasTratamientos: string;

  // Page 3: Contacto Infectocontagioso y Viajes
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

  // Page 3: Antecedentes Dentales
  ultimoControlDental: string;
  tratamientoDentalActual: YesNo;
  tratamientoDentalEspecifique: string;

  // Page 3: Antecedentes de Vacunas
  vacunasAlDia: YesNo;
  otraVacunaEspecifique: string;

  // Page 3: Necesidades y Tratamientos Específicos
  necesidadesEspecificas: string;

  // Page 4: Contactos en caso de emergencia
  emergencia1NombreParentesco: string;
  emergencia1Telefono: string;
  emergencia2NombreParentesco: string;
  emergencia2Telefono: string;

  // Page 4: Declaración y firmas
  declaracionFidelidad: boolean;
  dirigenteResponsable: string;
  apoderadoFirmaNombreRut: string;
  fechaFirmaDia: string;
  fechaFirmaMes: string;
  fechaFirmaAnio: string;
}

export interface DocumentBundle {
  camp: CampDetails;
  authorization: AuthorizationData;
  medical: MedicalRecordData;
  authorizationSaved: boolean;
  medicalSaved: boolean;
}

export const DEFAULT_CAMP_DETAILS: CampDetails = {
  tituloAutorizacion: 'Autorización Campamento de Invierno',
  nombreCampamento: 'Campamento de Invierno Grupal 2026',
  anio: '2026',
  lugarEncuentro: 'Plaza del Cristo, Las Violetas 5912',
  lugarCampamento: 'Casona cancha de piedra, María Pinto. RM.',
  fechaInicio: '2026-08-07',
  fechaTermino: '2026-08-09',
  horaCitacion: '19:00 hrs',
  horaRegreso: '19:00 hrs',
  confirmado: false,
};

export function createEmptyDiseases(): Record<DiseaseKey, boolean> {
  return {
    diabetes: false,
    hipertension: false,
    cardiaca: false,
    dolorCabeza: false,
    vertigo: false,
    paro: false,
    asma: false,
    epoc: false,
    tuberculosis: false,
    epilepsia: false,
    renal: false,
    autoinmune: false,
    convulsiones: false,
    sanguinea: false,
    oftalmologica: false,
    auditivas: false,
    resistenciaInsulina: false,
    tiroides: false,
  };
}

export function createEmptyBundle(): DocumentBundle {
  return {
    camp: { ...DEFAULT_CAMP_DETAILS },
    authorization: {
      ciudad: 'Santiago',
      fechaTexto: '',
      nombreApoderado: '',
      rutApoderado: '',
      nombreBeneficiario: '',
      rutBeneficiario: '',
      contactosUrgencia: [
        { nombre: '', parentesco: '', telefono: '' },
        { nombre: '', parentesco: '', telefono: '' },
      ],
      firmaApoderadoDataUrl: '',
    },
    medical: {
      nombreCompleto: '',
      nacionalidad: 'Chilena',
      nombreSocial: '',
      genero: '',
      fechaNacimiento: '',
      rut: '',
      edad: '',
      estatura: '',
      peso: '',

      nombreGrupo: 'SANTA ISABEL DE HUNGRÍA',
      unidad: '',
      zona: 'SANTIAGO OESTE',
      distrito: 'PILA DEL GANSO',

      prevision: '',
      previsionOtroEspecifique: '',
      previsionNombre: '',
      tieneSeguroComplementario: '',
      institucionConvenio: '',

      grupoSanguineo: '',
      factorRh: '',
      alergias: '',
      alergiasEspecifique: '',
      intoleranciaAlimentaria: '',
      intoleranciaEspecifique: '',

      diagnosticoSaludMental: '',
      diagnosticoSaludMentalEspecifique: '',
      altaSaludMental: '',
      altaSaludMentalAnio: '',
      controlSaludMental: '',
      controlSaludMentalEspecifique: '',
      tratamientosSaludMental: '',
      contactoProfesionalSaludMental: '',

      antecedentesQuirurgicos: '',

      haEstadoHospitalizado: '',
      ventilacionMecanica: '',
      hospitalizacionFecha: '',
      hospitalizacionCausa: '',

      trastornosAdaptativosEspecifique: '',
      trastornosAdaptativosTratamientos: '',

      enfermedades: createEmptyDiseases(),
      enfermedadesEspecifique: '',
      enfermedadesOtra: '',
      enfermedadesTratamientos: '',

      enfermedadUltimasDosSemanas: '',
      ultimasDosSemanasEspecifique: '',
      ultimasDosSemanasInicioSintomas: '',
      ultimasDosSemanasInicioTratamiento: '',
      ultimasDosSemanasTratamientos: '',

      contactoInfectocontagioso: '',
      contactoInfectocontagiosoCual: '',
      contactoInfectocontagiosoDonde: '',
      viajoExtranjero: '',
      viajoExtranjeroPaisFecha: '',
      viajoExtranjeroFecha: '',
      viajoExtranjeroVacuna: '',
      contactoViajeroExtranjero: '',
      contactoViajeroPais: '',
      viajaraAntesCampamento: '',
      viajaraAntesEspecifique: '',
      viajaraAntesFecha: '',

      ultimoControlDental: '',
      tratamientoDentalActual: '',
      tratamientoDentalEspecifique: '',

      vacunasAlDia: '',
      otraVacunaEspecifique: '',

      necesidadesEspecificas: '',

      emergencia1NombreParentesco: '',
      emergencia1Telefono: '',
      emergencia2NombreParentesco: '',
      emergencia2Telefono: '',

      declaracionFidelidad: false,
      dirigenteResponsable: '',
      apoderadoFirmaNombreRut: '',
      fechaFirmaDia: '',
      fechaFirmaMes: '',
      fechaFirmaAnio: '2026',
    },
    authorizationSaved: false,
    medicalSaved: false,
  };
}

export function createSampleBundle(): DocumentBundle {
  const base = createEmptyBundle();
  return {
    camp: {
      ...DEFAULT_CAMP_DETAILS,
      confirmado: false,
    },
    authorization: {
      ciudad: 'Santiago',
      fechaTexto: '2026-08-02',
      nombreApoderado: 'Carolina Andrea Fuentes Soto',
      rutApoderado: '15.432.891-4',
      nombreBeneficiario: 'Matías Ignacio Rojas Fuentes',
      rutBeneficiario: '24.618.305-2',
      contactosUrgencia: [
        {
          nombre: 'Carolina Fuentes Soto',
          parentesco: 'Madre',
          telefono: '+56 9 8412 3390',
        },
        {
          nombre: 'Rodrigo Rojas Méndez',
          parentesco: 'Padre',
          telefono: '+56 9 7205 1184',
        },
      ],
      firmaApoderadoDataUrl: SAMPLE_SIGNATURE_DATA_URL,
    },
    medical: {
      ...base.medical,
      nombreCompleto: 'Matías Ignacio Rojas Fuentes',
      nacionalidad: 'Chilena',
      nombreSocial: '',
      genero: 'Masculino',
      fechaNacimiento: '2013-05-14',
      rut: '24.618.305-2',
      edad: '13',
      estatura: '1.58',
      peso: '49',
      nombreGrupo: 'SANTA ISABEL DE HUNGRÍA',
      unidad: 'Tropa',
      zona: 'SANTIAGO OESTE',
      distrito: 'PILA DEL GANSO',
      prevision: 'Fonasa',
      previsionNombre: 'Tramo C',
      tieneSeguroComplementario: 'Si',
      institucionConvenio: 'Clínica Indisa — Seguro Escolar',
      grupoSanguineo: 'O',
      factorRh: 'Positivo (+)',
      alergias: 'Si',
      alergiasEspecifique: 'Alergia estacional al polen de plátano oriental; picadura de abeja (reacción local moderada).',
      intoleranciaAlimentaria: 'No',
      intoleranciaEspecifique: '',
      diagnosticoSaludMental: 'No',
      altaSaludMental: 'No',
      controlSaludMental: 'No',
      antecedentesQuirurgicos: 'Sin antecedentes quirúrgicos.',
      haEstadoHospitalizado: 'No',
      ventilacionMecanica: 'No',
      enfermedades: {
        ...createEmptyDiseases(),
        asma: true,
      },
      enfermedadesEspecifique: 'Asma leve inducida por ejercicio en invierno.',
      enfermedadesTratamientos: 'Salbutamol inhalador 2 puff SOS con aerocámara.',
      enfermedadUltimasDosSemanas: 'No',
      contactoInfectocontagioso: 'No',
      viajoExtranjero: 'No',
      contactoViajeroExtranjero: 'No',
      viajaraAntesCampamento: 'No',
      ultimoControlDental: '2026-03-18',
      tratamientoDentalActual: 'No',
      vacunasAlDia: 'Si',
      otraVacunaEspecifique: 'Vacuna Influenza 2026 administrada en abril.',
      necesidadesEspecificas: 'Lleva inhalador Salbutamol y aerocámara en mochila principal con receta adjunta.',
      emergencia1NombreParentesco: 'Carolina Fuentes Soto (Madre)',
      emergencia1Telefono: '+56 9 8412 3390',
      emergencia2NombreParentesco: 'Rodrigo Rojas Méndez (Padre)',
      emergencia2Telefono: '+56 9 7205 1184',
      declaracionFidelidad: true,
      dirigenteResponsable: '',
      apoderadoFirmaNombreRut: 'Carolina Andrea Fuentes Soto — 15.432.891-4',
      fechaFirmaDia: '02',
      fechaFirmaMes: '08',
      fechaFirmaAnio: '2026',
    },
    authorizationSaved: true,
    medicalSaved: true,
  };
}
