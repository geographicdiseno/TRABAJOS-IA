/**
 * modelo-roles-evaluadores.js
 * Capa MODELO — Catálogo de Cargos y sus Evaluadores
 * Fuente: asistente_de_evaluaci_n_ia.html (migrado a arquitectura MVVM)
 */

'use strict';

/**
 * Catálogo de cargos disponibles para evaluar
 */
const catalogoCargosEvaluables = Object.freeze([
  { valorCargo: '',                                      etiquetaCargo: 'Seleccione un cargo...' },
  { valorCargo: 'Responsable de Grupo',                  etiquetaCargo: 'Responsable de Grupo' },
  { valorCargo: 'Asistente de Grupo',                    etiquetaCargo: 'Asistente de Grupo' },
  { valorCargo: 'Responsable de Unidad',                 etiquetaCargo: 'Responsable de Unidad' },
  { valorCargo: 'Asistente de Unidad',                   etiquetaCargo: 'Asistente de Unidad' },
  { valorCargo: 'Presidente del Comité de Grupo',        etiquetaCargo: 'Presidente del Comité de Grupo' },
  { valorCargo: 'Secretaria/o de Comité',                etiquetaCargo: 'Secretaria/o de Comité' },
  { valorCargo: 'Tesorera/o de Comité',                  etiquetaCargo: 'Tesorera/o de Comité' },
  { valorCargo: 'Apoderado Representante de Rama',       etiquetaCargo: 'Apoderado Representante de Rama' },
  { valorCargo: 'Representante de la Institución Patrocinante', etiquetaCargo: 'Representante de la Institución Patrocinante' },
]);

/**
 * Diccionario: Cargo → Descripción de quién evalúa (según reglamento AGSCh)
 */
const diccionarioRolesEvaluadores = Object.freeze({
  'Responsable de Grupo':                    'Evaluado/a por cada Responsable de Unidad en conjunto.',
  'Asistente de Grupo':                      'Evaluado/a por la/el Responsable de Grupo.',
  'Responsable de Unidad':                   'Evaluado/a por sus Asistentes de Unidad.',
  'Asistente de Unidad':                     'Evaluado/a por la/el Responsable de Unidad.',
  'Presidente del Comité de Grupo':          'Evaluado/a por el Comité + Responsable de Grupo.',
  'Secretaria/o de Comité':                  'Evaluados/as por la/el Presidente del Comité.',
  'Tesorera/o de Comité':                    'Evaluados/as por la/el Presidente del Comité.',
  'Apoderado Representante de Rama':         'Evaluado/a por la/el Presidente de Comité y Responsable de Unidad.',
  'Representante de la Institución Patrocinante': 'Evaluado/a por Presidente de Comité y Responsable de Grupo.',
});

/**
 * Catálogo de meses del año escolar
 */
const catalogoMesesEvaluacion = Object.freeze([
  { valorMes: 'Marzo',      etiquetaMes: 'Marzo',      seleccionadoPorDefecto: false },
  { valorMes: 'Abril',      etiquetaMes: 'Abril',      seleccionadoPorDefecto: false },
  { valorMes: 'Mayo',       etiquetaMes: 'Mayo',       seleccionadoPorDefecto: false },
  { valorMes: 'Junio',      etiquetaMes: 'Junio',      seleccionadoPorDefecto: false },
  { valorMes: 'Julio',      etiquetaMes: 'Julio',      seleccionadoPorDefecto: false },
  { valorMes: 'Agosto',     etiquetaMes: 'Agosto',     seleccionadoPorDefecto: false },
  { valorMes: 'Septiembre', etiquetaMes: 'Septiembre', seleccionadoPorDefecto: false },
  { valorMes: 'Octubre',    etiquetaMes: 'Octubre',    seleccionadoPorDefecto: true  },
  { valorMes: 'Noviembre',  etiquetaMes: 'Noviembre',  seleccionadoPorDefecto: false },
  { valorMes: 'Diciembre',  etiquetaMes: 'Diciembre',  seleccionadoPorDefecto: false },
]);

/**
 * Iconos decorativos de las unidades del grupo
 */
const catalogoIconosUnidadesGrupo = Object.freeze([
  { nombreUnidad: 'Bandada Antilén',          prefijoIcono: 'fa-solid',  iconoFontAwesome: 'fa-dove',        claseColorFondo: 'icono-unidad-bandada'   },
  { nombreUnidad: 'Manada Gñencura',          prefijoIcono: 'fa-solid',  iconoFontAwesome: 'fa-paw',         claseColorFondo: 'icono-unidad-manada'    },
  { nombreUnidad: 'Compañía Millantú',        prefijoIcono: 'fa-solid',  iconoFontAwesome: 'fa-fire',        claseColorFondo: 'icono-unidad-compania'  },
  { nombreUnidad: 'Tropa Antumalal',          prefijoIcono: 'fa-brands', iconoFontAwesome: 'fa-keybase',     claseColorFondo: 'icono-unidad-tropa'     },
  { nombreUnidad: 'Avanzada Alegre Juventud', prefijoIcono: 'fa-solid',  iconoFontAwesome: 'fa-mountain-sun',claseColorFondo: 'icono-unidad-avanzada'  },
  { nombreUnidad: 'Clan Pumanque',            prefijoIcono: 'fa-solid',  iconoFontAwesome: 'fa-route',       claseColorFondo: 'icono-unidad-clan'      },
]);

const ModeloRolesEvaluadores = {
  obtenerCatalogoCargos() {
    return [...catalogoCargosEvaluables];
  },

  obtenerContextoEvaluadorParaCargo(valorCargo) {
    return diccionarioRolesEvaluadores[valorCargo] || null;
  },

  obtenerMesesDisponibles() {
    return [...catalogoMesesEvaluacion];
  },

  obtenerIconosUnidades() {
    return [...catalogoIconosUnidadesGrupo];
  },

  obtenerAnioActual() {
    return new Date().getFullYear();
  },
};

window.ModeloRolesEvaluadores = ModeloRolesEvaluadores;
