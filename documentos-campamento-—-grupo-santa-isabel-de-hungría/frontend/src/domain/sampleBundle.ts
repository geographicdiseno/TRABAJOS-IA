import {
  GROUP_INFO,
  createDefaultCampDetails,
  createEmptyDiseases,
  getCurrentYear,
} from './constants';
import { calculateAgeFromBirthDate } from './dateCalendar';
import { SAMPLE_SIGNATURE_DATA_URL } from './signatureProcessor';
import { syncAuthorizationToMedical } from './sync';
import type { AuthorizationData, DocumentBundleV2, MedicalRecordData } from './types';

export function createEmptyBundle(year: number = getCurrentYear()): DocumentBundleV2 {
  const camp = createDefaultCampDetails(year);
  const yearStr = String(year);

  return {
    schemaVersion: 2,
    campId: null,
    submissionId: null,
    updatedAt: new Date().toISOString(),
    camp,
    authorization: {
      ciudad: 'Santiago',
      fechaTexto: '',
      nombreApoderado: '',
      rutApoderado: '',
      correoApoderado: '',
      nombreBeneficiario: '',
      rutBeneficiario: '',
      unidadBeneficiario: '',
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

      nombreGrupo: GROUP_INFO.medicalGroupName,
      unidad: '',
      zona: GROUP_INFO.zoneUpper,
      distrito: GROUP_INFO.districtUpper,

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
      apoderadoFirmaNombreRut: '',
      fechaFirmaDia: '',
      fechaFirmaMes: '',
      fechaFirmaAnio: yearStr,
      adjuntosMedicos: [],
    },
  };
}

/**
 * Crea un expediente completo de ejemplo con año dinámico, RUTs válidos en Módulo 11,
 * teléfonos chilenos de 9 dígitos y sincronización garantizada vía syncAuthorizationToMedical.
 */
export function createSampleBundle(year: number = getCurrentYear()): DocumentBundleV2 {
  const base = createEmptyBundle(year);
  const yearStr = String(year);
  const birthYear = year - 13;
  const birthDateIso = `${birthYear}-05-14`;
  const referenceDate = new Date(year, 7, 7);

  const authorization: AuthorizationData = {
    ciudad: 'Santiago',
    fechaTexto: `${yearStr}-08-02`,
    nombreApoderado: 'Carolina Andrea Fuentes Soto',
    rutApoderado: '15.432.891-2', // Válido Módulo 11
    correoApoderado: 'carolina.fuentes@ejemplo.cl',
    nombreBeneficiario: 'Matías Ignacio Rojas Fuentes',
    rutBeneficiario: '24.618.305-8', // Válido Módulo 11
    unidadBeneficiario: 'TROPA',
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
  };

  const medicalDraft: MedicalRecordData = {
    ...base.medical,
    nacionalidad: 'Chilena',
    nombreSocial: '',
    genero: 'Masculino',
    fechaNacimiento: birthDateIso,
    edad: calculateAgeFromBirthDate(birthDateIso, referenceDate),
    estatura: '1.58',
    peso: '49',
    unidad: 'TROPA',
    prevision: 'Fonasa',
    previsionNombre: 'Tramo C',
    tieneSeguroComplementario: 'Si',
    institucionConvenio: 'Clínica Indisa · Seguro Escolar',
    grupoSanguineo: 'O',
    factorRh: 'Positivo (+)',
    alergias: 'Si',
    alergiasEspecifique:
      'Alergia estacional al polen de plátano oriental; picadura de abeja (reacción local moderada).',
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
    ultimoControlDental: `${yearStr}-03-18`,
    tratamientoDentalActual: 'No',
    vacunasAlDia: 'Si',
    otraVacunaEspecifique: `Vacuna Influenza ${yearStr} administrada en abril.`,
    necesidadesEspecificas:
      'Lleva inhalador Salbutamol y aerocámara en mochila principal con receta adjunta.',
    declaracionFidelidad: true,
  };

  return {
    ...base,
    camp: {
      ...base.camp,
      confirmado: false,
    },
    authorization,
    medical: syncAuthorizationToMedical(authorization, medicalDraft, base.camp.anio),
  };
}
