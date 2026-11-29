/**
 * modelo-niveles-gestion-recomendaciones.js
 * Capa MODELO — Niveles de Gestión y Lógica de Recomendaciones Automáticas
 * Fuente: asistente_de_evaluaci_n_ia.html (migrado a arquitectura MVVM)
 */

'use strict';

/**
 * Catálogo de niveles de gestión por rango de porcentaje
 */
const catalogoNivelesGestionAsertiva = Object.freeze([
  {
    identificadorNivel:       'nivel-excelencia',
    rangoInferior:            81,
    rangoSuperior:            100,
    etiquetaNivel:            'Colaboración de Excelencia / Liderazgo Inspirador',
    descripcionNivel:         'Desempeño de alto impacto institucional. Supera ampliamente las expectativas.',
    iconoFontAwesome:         'fa-medal',
    claseColorTexto:          'texto-nivel-color-verde',
    claveChecklist:           'chk-l4',
    etiquetaRangoMostrada:    '81% - 100%',
  },
  {
    identificadorNivel:       'nivel-consolidado',
    rangoInferior:            61,
    rangoSuperior:            80,
    etiquetaNivel:            'Colaboración Sólida / Gestión Consolidada',
    descripcionNivel:         'Desempeño competente y proactivo. Cumple consistentemente su función.',
    iconoFontAwesome:         'fa-circle-check',
    claseColorTexto:          'texto-nivel-color-azul',
    claveChecklist:           'chk-l3',
    etiquetaRangoMostrada:    '61% - 80%',
  },
  {
    identificadorNivel:       'nivel-potencial',
    rangoInferior:            41,
    rangoSuperior:            60,
    etiquetaNivel:            'Gestión con Potencial',
    descripcionNivel:         'Oportunidad de fortalecimiento y plan de apoyo técnico requerido.',
    iconoFontAwesome:         'fa-arrow-trend-up',
    claseColorTexto:          'texto-nivel-color-amarillo',
    claveChecklist:           'chk-l2',
    etiquetaRangoMostrada:    '41% - 60%',
  },
  {
    identificadorNivel:       'nivel-iniciacion',
    rangoInferior:            20,
    rangoSuperior:            40,
    etiquetaNivel:            'Etapa de Iniciación / Nivelación',
    descripcionNivel:         'Fase de adaptación que exige acompañamiento cercano del Consejo/Comité.',
    iconoFontAwesome:         'fa-seedling',
    claseColorTexto:          'texto-nivel-color-terracota',
    claveChecklist:           'chk-l1',
    etiquetaRangoMostrada:    '20% - 40%',
  },
]);

/**
 * Catálogo de recomendaciones por dimensión débil
 */
const catalogoRecomendacionesPorDimension = Object.freeze({
  'excelencia-general':
    '¡Excelente desempeño general! Se sugiere invitar a la Guiadora/Dirigente a compartir sus buenas prácticas con el Consejo de Grupo o asumir la tutoría de nuevos dirigentes.',
  'Funciones':
    'Apoyo en Planificación: Fomentar el uso de cronogramas y pautas de Unidad. Revisar la carga de trabajo y priorizar tareas administrativas críticas junto a su Responsable.',
  'Esenciales':
    'Habilidades Blandas: Agendar una reunión de retroalimentación enfocada en trabajo en equipo y adaptabilidad. Sugerir participación en instancias de Formación Personal de la AGSCh.',
  'Específicas':
    'Apoyo Técnico: Diseñar un plan de tutoría directa con un Dirigente experimentado. Repasar la literatura técnica y cartillas de la Rama correspondiente.',
  'Objetivos':
    'Sentido de Pertenencia: Involucrar activamente al dirigente en el próximo proyecto o campaña financiera de Grupo para fortalecer su visión comunitaria.',
  'Proactividad':
    'Fomento del Liderazgo: Delegar un proyecto específico (ej. organizar un módulo en campamento) donde pueda tomar decisiones autónomas, fomentando su seguridad y proactividad.',
  'Conducta':
    'Intervención Prioritaria: Requiere repaso inmediato de la Política de Ambientes Seguros y Código de Conducta. Acompañamiento directo y supervisión por parte de la/el Responsable de Grupo.',
  'default':
    'Mantener acompañamiento constante, fijando metas verificables para el próximo trimestre.',
});

const ModeloNivelesGestionRecomendaciones = {

  /**
   * Determina el nivel de gestión según el puntaje total
   * @param {number} puntajeTotalObtenido
   * @returns {Object|null}
   */
  determinarNivelGestion(puntajeTotalObtenido) {
    if (puntajeTotalObtenido === 0) return null;
    return catalogoNivelesGestionAsertiva.find(
      nivel => puntajeTotalObtenido >= nivel.rangoInferior && puntajeTotalObtenido <= nivel.rangoSuperior
    ) || catalogoNivelesGestionAsertiva[catalogoNivelesGestionAsertiva.length - 1];
  },

  obtenerTodosLosNiveles() {
    return [...catalogoNivelesGestionAsertiva];
  },

  /**
   * Genera el texto de recomendación institucional
   * @param {number} puntajeTotalObtenido
   * @param {string|null} tituloDimensionMasDebil
   * @param {number} porcentajeMinimoObservado
   * @returns {string}
   */
  generarTextoRecomendacionInstitucional(puntajeTotalObtenido, tituloDimensionMasDebil, porcentajeMinimoObservado) {
    if (puntajeTotalObtenido === 0 || !tituloDimensionMasDebil) return '';

    if (porcentajeMinimoObservado >= 80 && puntajeTotalObtenido >= 80) {
      return catalogoRecomendacionesPorDimension['excelencia-general'];
    }

    const clavesRecomendacion = Object.keys(catalogoRecomendacionesPorDimension);
    const claveEncontrada = clavesRecomendacion.find(clave =>
      clave !== 'excelencia-general' && clave !== 'default' &&
      tituloDimensionMasDebil.includes(clave)
    );

    return catalogoRecomendacionesPorDimension[claveEncontrada || 'default'];
  },

  /**
   * Genera los textos de retroalimentación automática con IA local
   * @param {string} nombreEvaluado
   * @param {string} cargoEvaluado
   * @param {string[]} listaItemsFuertes - Ítems con valor >= 4
   * @param {string[]} listaItemsDebiles - Ítems con valor <= 2
   * @returns {{ fortalezas: string, oportunidades: string, compromisos: string }}
   */
  generarRetroalimentacionSimuladaIA(nombreEvaluado, cargoEvaluado, listaItemsFuertes, listaItemsDebiles) {
    let textoFortalezas = '';
    let textoOportunidades = '';
    let textoCompromisos = '';

    if (listaItemsFuertes.length > 0) {
      textoFortalezas = `Durante el período evaluado, ${nombreEvaluado} ha demostrado un sólido desempeño. Destaca especialmente en áreas clave como ${listaItemsFuertes.slice(0, 3).join(', ')}, evidenciando un compromiso real con el Proyecto Educativo y la aplicación del Método Scout en el cargo de ${cargoEvaluado}. Su actitud proactiva fortalece el trabajo en equipo del Grupo.`;
    } else {
      textoFortalezas = `${nombreEvaluado} cumple con las responsabilidades asociadas al cargo de ${cargoEvaluado}, manteniendo una participación estable en las actividades.`;
    }

    if (listaItemsDebiles.length > 0) {
      textoOportunidades = `Como oportunidad de crecimiento asertivo, se sugiere focalizar esfuerzos institucionales en ${listaItemsDebiles.slice(0, 2).join(' y ')}. Fortalecer estos aspectos permitirá una gestión más integral y un mayor impacto positivo en el desarrollo de los NNJ.`;
    } else {
      textoOportunidades = 'No se observan áreas críticas de mejora en este período. Se recomienda continuar consolidando su liderazgo y compartir sus buenas prácticas metodológicas.';
    }

    return { textoFortalezas, textoOportunidades };
  },
};

window.ModeloNivelesGestionRecomendaciones = ModeloNivelesGestionRecomendaciones;
window.catalogoNivelesGestionAsertiva = catalogoNivelesGestionAsertiva;
