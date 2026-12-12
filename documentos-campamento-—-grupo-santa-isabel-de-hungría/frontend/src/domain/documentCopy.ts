import { GROUP_INFO } from './constants';

/**
 * Fuente única de verdad para textos legales, cláusulas, avisos médicos,
 * encabezados y microcopy compartidos entre formularios, hojas imprimibles y PDF.
 *
 * Convenciones garantizadas:
 * - Nombre institucional siempre en plural: "Grupo Guías y Scouts Santa Isabel de Hungría".
 * - Trato uniforme de usted en toda la documentación.
 * - Cero em-dashes ("—") en copy de interfaz y documentos generados.
 * - Símbolo † exclusivo para enfermedades que requieren especificación (sin colisión con * obligatorio).
 */
export const DOCUMENT_COPY = {
  app: {
    title: 'Documentos de Campamento',
    pageTitle: `Documentos de Campamento · ${GROUP_INFO.fullName}`,
    footerOrg: GROUP_INFO.identityLine,
    autosaveActive: 'Borrador guardado automáticamente en este navegador.',
    autosaveDemo: 'Modo demostración activo: los cambios no sobrescriben su borrador guardado.',
    autosaveQuotaError:
      'El almacenamiento local del navegador está lleno. Envíe o respalde el PDF para no perder su información.',
  },

  letterhead: {
    authorizationCode: 'AUTORIZACIÓN · PÁG. 1/5',
    medicalTitle: 'Ficha Médica Oficial',
    medicalCode: (sheet: 1 | 2 | 3 | 4) => `FICHA MÉDICA · HOJA ${sheet}/4`,
    authorizationPageFooter: 'Autorización · Página 1 de 5',
    medicalPageFooter: (sheet: 1 | 2 | 3 | 4) =>
      `Ficha Médica (Hoja ${sheet}/4) · Página ${sheet + 1} de 5`,
  },

  camp: {
    referentialNotice:
      'Datos del lugar y horarios de campamento con carácter referencial, sujetos a confirmación definitiva.',
    confirmedNotice: 'Datos del campamento confirmados por la dirección de grupo.',
    pendingLabel: 'Por confirmar',
  },

  authorization: {
    groupMembershipPhrase: `${GROUP_INFO.fullName}, ${GROUP_INFO.district}, ${GROUP_INFO.zone}`,
    emergencyClausePrefix:
      'Autorizo además a quien es el responsable de la actividad para que en caso de urgencia y bajo recomendación de un profesional médico, disponga el tratamiento o intervenciones quirúrgicas que fueran necesarias realizar,',
    emergencyClauseBold:
      'tomando como referencia los antecedentes, alergias y tratamientos declarados en la Ficha Médica adjunta, cuya veracidad certifico y valido íntegramente mediante mi firma en la presente autorización.',
    ceremoniesClausePrefix: 'Por otra parte, también se da',
    ceremoniesClauseBold: 'autorización',
    ceremoniesClauseSuffix:
      `a mi hijo/a a participar en Ceremonias (tales como Tradiciones de Grupo, Unidad, entrega de Etapas, Promesas, Fogones, entre otras) que forman parte del ${GROUP_INFO.fullName}, las cuales no atentan de ninguna manera contra la integridad y bienestar del menor en cuestión. Determinación tomada en base a la información entregada por el ${GROUP_INFO.fullName}, además de confirmar mi puesta en conocimiento de que el Grupo cuenta con Tradiciones, las cuales consiento y apoyo.`,
    emergencyContactsLead: 'En caso de urgencia comunicarse con:',
    signatureLabel: 'FIRMA APODERADO',
    signatureScopeNote: 'Válida para la Autorización y la Ficha Médica adjunta',
  },

  medical: {
    sheetTitles: {
      1: 'Datos personales, previsión y salud mental',
      2: 'Hospitalizaciones, enfermedades y últimas 2 semanas',
      3: 'Viajes, antecedentes dentales, vacunas y necesidades',
      4: 'Contactos de emergencia, avisos y declaración',
    } as const,

    sections: {
      personal: 'DATOS PERSONALES',
      group: 'DATOS DE GRUPO',
      prevision: 'DATOS PREVISIONALES',
      medicalHistory: 'ANTECEDENTES MÉDICOS',
      mentalHealth: 'ANTECEDENTES DE SALUD MENTAL',
      surgical: 'ANTECEDENTES QUIRÚRGICOS',
      hospitalizations: 'HISTORIAL DE HOSPITALIZACIONES',
      adaptiveDisorders:
        'TRASTORNOS ADAPTATIVOS O DE LA CONDUCTA (Ej: trastorno del espectro autista, entre otros)',
      diseases: 'ANTECEDENTES DE ENFERMEDADES (Marque con una X las opciones)',
      lastTwoWeeks:
        '¿HA CURSADO ALGUNA ENFERMEDAD O CONDICIÓN DE ALTERACIÓN DE LA SALUD EN LAS ÚLTIMAS DOS SEMANAS? (cefaleas, dolor abdominal, diarrea, etc.)',
      infectiousAndTravel:
        '¿TUVO ALGÚN CONTACTO (pariente, amistades o personas del colegio) CON ALGUNA ENFERMEDAD INFECTOCONTAGIOSA? (Covid-19, tuberculosis, varicela, dengue, zika, chagas, etc.)',
      dental: 'ANTECEDENTES DENTALES',
      vaccines: 'ANTECEDENTES DE VACUNAS',
      specificNeeds:
        'NECESIDADES Y TRATAMIENTOS ESPECÍFICOS: Indique todas las necesidades o restricciones especiales, sean estas por razones médicas, religiosas o alimentarias. Incluyendo ayudas técnicas. Ej: aerocámara para inhaladores.',
      emergencyContacts: 'CONTACTOS EN CASO DE EMERGENCIA',
    },

    questions: {
      seguroComplementario:
        '¿Tiene algún seguro complementario de salud o escolar? (Adjuntar documentación)',
      alergias: '¿Presenta alergias?',
      alergiasHint:
        'Especifique si marcó SÍ (medicamentos, plantas, animales, picaduras, alimentarias, látex, yodo, anestésicos, etc.)',
      intoleranciaAlimentaria: '¿Presenta intolerancia alimentaria?',
      diagnosticoSaludMental: '¿Ha tenido algún diagnóstico de salud mental?',
      altaSaludMental: '¿Fue dado de alta?',
      controlSaludMental: 'Actualmente, ¿está en control por salud mental?',
      tratamientosLabel: 'Tratamientos (Medicamentos, Dosis y Horarios)',
      contactoProfesionalSaludMental: 'N° contacto profesional de salud mental',
      quirurgicosHint:
        'Causa / Fecha (Ej: Displasia de cadera, fracturas, apendicectomía, entre otras.)',
      haEstadoHospitalizado: '¿Ha estado hospitalizado?',
      ventilacionMecanica: '¿Alguna vez ha estado en ventilación mecánica?',
      enfermedadesLegend:
        '† Si marca alguna enfermedad señalada con †, especifique el detalle clínico en el campo "Especifique†".',
      viajoExtranjero: '¿Ha viajado al extranjero el último año?',
      contactoViajeroExtranjero:
        '¿Ha estado en contacto con alguien que haya viajado al extranjero el último año?',
      viajaraAntesCampamento: '¿Viajará antes del campamento?',
      viajaraAntesEspecifique: 'Especifique (dónde, fecha y con quiénes)',
      tratamientoDentalActual: '¿Cursa actualmente algún tratamiento dental?',
      vacunasAlDia: '¿Tiene al día las vacunas del Plan Nacional de Inmunización?',
      otraVacunaHint:
        '¿Ha recibido otra vacuna? (Ej: Fiebre amarilla, refuerzo antitetánica, antirábica, influenza, etc.)',
    },

    notices: {
      importantRecipe:
        'IMPORTANTE: Debe adjuntar receta médica por tratamientos indicados en ficha. Llevar medicamentos, inhaladores, aerocámara, entre otros.',
      deliveryInstructions:
        'Entregue esta ficha a la persona Responsable de la Unidad y hágale saber cualquier precaución o necesidad específica. Recuerde que la ficha es importante desde el momento de iniciar el viaje hasta su regreso. En caso de enfermedad o accidente grave nos pondremos en contacto de inmediato con Usted. Si la situación lo requiere, la persona afectada será trasladada al servicio de urgencia más cercano.',
      fidelityDeclaration:
        'Doy fe que la información contenida corresponde a la realidad de la persona que se individualiza.',
      singleSignatureHeading: 'Validación mediante firma única',
      singleSignatureBody:
        'Esta Ficha Médica es parte integrante de la Autorización de Campamento y se encuentra validada por la firma única del apoderado registrada en la Página 1.',
      singleSignatureFormNote:
        'Esta ficha médica forma un solo expediente junto a la Autorización y queda validada únicamente con la firma del apoderado registrada en la primera página.',
    },
  },
} as const;
