/**
 * modelo-dimensiones-evaluacion.js
 * Capa MODELO — Estructura de Dimensiones y Preguntas de Evaluación
 * Fuente: asistente_de_evaluaci_n_ia.html (migrado a arquitectura MVVM)
 */

'use strict';

/**
 * Repositorio de dimensiones con sus preguntas evaluativas.
 * Total: 20 preguntas × 5 pts máx = 100 puntos posibles.
 */
const repositorioDimensionesEvaluacion = Object.freeze([
  {
    identificadorDimension:    0,
    tituloDimension:           'Cumplimiento de Funciones Específicas del Cargo',
    puntajeMaximoDimension:    15,
    listaPreguntas: [
      'Planifica y ejecuta las actividades administrativas o de animación correspondientes a su cargo a tiempo.',
      'Asiste regular y puntualmente a las reuniones de Unidad, Consejo de Grupo o Comité.',
      'Aplica los lineamientos del Método Scout y el Proyecto Educativo Institucional en su función.'
    ]
  },
  {
    identificadorDimension:    1,
    tituloDimension:           'Competencias Esenciales AGSCh',
    puntajeMaximoDimension:    40,
    listaPreguntas: [
      '(Adaptabilidad al Cambio) Demuestra flexibilidad y disposición positiva ante imprevistos.',
      '(Aprendizaje y Desarrollo) Participa activamente en instancias de formación y busca superarse.',
      '(Compromiso) Muestra sentido de pertenencia y lealtad hacia la Promesa, Ley y el Grupo.',
      '(Conciencia Organizacional) Conoce y respeta la estructura, reglamentos y conductos regulares.',
      '(Cuidado de las Personas) Promueve espacios seguros para NNJ y pares adultos, demostrando empatía.',
      '(Habilidades Interpersonales) Se comunica de manera respetuosa, clara y constructiva.',
      '(Planeamiento Estratégico) Anticipa escenarios y organiza recursos para lograr metas a largo plazo.',
      '(Trabajo en Equipo) Colabora genuinamente, distribuye tareas y apoya a sus compañeros.'
    ]
  },
  {
    identificadorDimension:    2,
    tituloDimension:           'Competencias Específicas del Rol',
    puntajeMaximoDimension:    15,
    listaPreguntas: [
      'Maneja adecuadamente los conocimientos técnicos necesarios para su rango de acción (animación, finanzas, gestión).',
      'Resuelve problemas operativos de su Unidad/Comité con autonomía y criterio scout.',
      'Fomenta la participación activa de los NNJ o apoderados según corresponda a su rol.'
    ]
  },
  {
    identificadorDimension:    3,
    tituloDimension:           'Contribución a los Objetivos del Grupo',
    puntajeMaximoDimension:    10,
    listaPreguntas: [
      'Apoya activamente las actividades generales de Grupo y planes de recaudación.',
      'Genera redes de apoyo o un clima de fraternidad que beneficia a toda la comunidad de Grupo.'
    ]
  },
  {
    identificadorDimension:    4,
    tituloDimension:           'Proactividad e Iniciativa',
    puntajeMaximoDimension:    10,
    listaPreguntas: [
      'Propone nuevas ideas, proyectos o mejoras para las rutinas del Grupo/Unidad.',
      'Actúa de forma preventiva frente a posibles riesgos físicos o emocionales (Gestión de Riesgos).'
    ]
  },
  {
    identificadorDimension:    5,
    tituloDimension:           'Cumplimiento del Código de Conducta e Integridad Scout',
    puntajeMaximoDimension:    10,
    listaPreguntas: [
      'Mantiene un trato intachable y ajustado a las Políticas de Protección y Código de Conducta AGSCh.',
      'Es coherente en su vida personal y comunitaria con los valores expresados en la Ley Scout.'
    ]
  }
]);

/**
 * Escala de valores conductual (1–5)
 */
const catalogoEscalaValoracionConductual = Object.freeze([
  { valor: 1, etiqueta: '1', descripcionBreve: 'Nunca' },
  { valor: 2, etiqueta: '2', descripcionBreve: 'Casi Nunca' },
  { valor: 3, etiqueta: '3', descripcionBreve: 'A veces' },
  { valor: 4, etiqueta: '4', descripcionBreve: 'Casi Siempre' },
  { valor: 5, etiqueta: '5', descripcionBreve: 'Siempre' },
]);

/**
 * Modelo de acceso a las dimensiones
 */
const ModeloDimensionesEvaluacion = {
  obtenerTodasLasDimensiones() {
    return [...repositorioDimensionesEvaluacion];
  },

  obtenerEscalaValoracion() {
    return [...catalogoEscalaValoracionConductual];
  },

  /**
   * Genera la estructura inicial de respuestas vacías (null = sin responder)
   * @returns {Object} mapa: { 'q_dimIdx_pregIdx': null }
   */
  generarEstructuraRespuestasVacias() {
    const mapaRespuestasVacias = {};
    repositorioDimensionesEvaluacion.forEach((dimension, indiceDimension) => {
      dimension.listaPreguntas.forEach((_, indicePregunta) => {
        const claveRespuesta = `q_${indiceDimension}_${indicePregunta}`;
        mapaRespuestasVacias[claveRespuesta] = null;
      });
    });
    return mapaRespuestasVacias;
  },

  /**
   * Calcula los puntajes por dimensión a partir del mapa de respuestas
   * @param {Object} mapaRespuestasActuales
   * @returns {{ puntajesPorDimension: number[], puntajeTotalObtenido: number, listaItemsBajos: string[], indiceDimensionMasDebil: number|null, porcentajeMinimoObservado: number }}
   */
  calcularPuntajesDesdeRespuestas(mapaRespuestasActuales) {
    const puntajesPorDimension = new Array(repositorioDimensionesEvaluacion.length).fill(0);
    let puntajeTotalObtenido = 0;
    const listaItemsBajos = [];
    let porcentajeMinimoObservado = 100;
    let indiceDimensionMasDebil = null;

    repositorioDimensionesEvaluacion.forEach((dimension, indiceDimension) => {
      dimension.listaPreguntas.forEach((textoPregunta, indicePregunta) => {
        const claveRespuesta = `q_${indiceDimension}_${indicePregunta}`;
        const valorRespuesta = mapaRespuestasActuales[claveRespuesta];

        if (valorRespuesta !== null && valorRespuesta !== undefined) {
          const valorNumerico = parseInt(valorRespuesta, 10);
          puntajesPorDimension[indiceDimension] += valorNumerico;
          puntajeTotalObtenido += valorNumerico;

          // Detectar ítems con nota baja (1 o 2)
          if (valorNumerico <= 2) {
            const coincidenciaParentesis = textoPregunta.match(/\((.*?)\)/);
            const nombreItem = coincidenciaParentesis
              ? coincidenciaParentesis[1]
              : `Funciones / ${dimension.tituloDimension}`;
            listaItemsBajos.push(nombreItem);
          }
        }
      });

      // Identificar dimensión más débil
      if (puntajeTotalObtenido > 0) {
        const porcentajeDimension = (puntajesPorDimension[indiceDimension] / dimension.puntajeMaximoDimension) * 100;
        if (porcentajeDimension < porcentajeMinimoObservado) {
          porcentajeMinimoObservado = porcentajeDimension;
          indiceDimensionMasDebil = indiceDimension;
        }
      }
    });

    return {
      puntajesPorDimension,
      puntajeTotalObtenido,
      listaItemsBajos,
      indiceDimensionMasDebil,
      porcentajeMinimoObservado,
    };
  },
};

window.ModeloDimensionesEvaluacion = ModeloDimensionesEvaluacion;
window.repositorioDimensionesEvaluacion = repositorioDimensionesEvaluacion;
