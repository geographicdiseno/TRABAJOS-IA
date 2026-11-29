/**
 * EncabezadoInstitucional.js
 * Capa VIEWMODEL — Componente Vue
 * Banda institucional compacta: escudo, título y franja cromática de las ramas del Grupo.
 */

'use strict';

const ComponenteEncabezadoInstitucional = {
  name: 'EncabezadoInstitucional',
  template: `
    <header class="encabezado-institucional-principal">
      <div class="fila-contenido-encabezado-institucional">
        <div class="contenedor-logo-institucional">
          <img src="activos/logo/LOGO_SANTA.png" alt="Escudo del Grupo Santa Isabel de Hungría" class="imagen-logo-encabezado">
        </div>

        <div class="bloque-texto-encabezado-institucional">
          <h1 class="titulo-principal-formulario-evaluacion">
            Segunda Jornada de Evaluación Trimestral
          </h1>
          <p class="subtitulo-entidad-evaluadora">
            Consejo de Grupo Santa Isabel de Hungría · Distrito Pila del Ganso
          </p>
        </div>

        <p class="linea-distrito-zona-institucional">
          Zona Santiago Oeste · AGSCh
        </p>
      </div>
      <div class="franja-cromatica-ramas" aria-hidden="true">
        <span v-for="unidad in listaUnidadesGrupo" :key="unidad.nombreUnidad" :class="unidad.claseColorFondo" :title="unidad.nombreUnidad"></span>
      </div>
    </header>
  `,
  data() {
    return {
      listaUnidadesGrupo: window.ModeloRolesEvaluadores.obtenerIconosUnidades()
    };
  }
};

window.ComponenteEncabezadoInstitucional = ComponenteEncabezadoInstitucional;
