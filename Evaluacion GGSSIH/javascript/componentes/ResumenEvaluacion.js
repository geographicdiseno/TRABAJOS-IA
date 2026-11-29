/**
 * ResumenEvaluacion.js
 * Capa VIEWMODEL — Componente Vue
 * Muestra el resumen de puntajes, nivel de gestión y recomendaciones institucionales.
 */

'use strict';

const ComponenteResumenEvaluacion = {
  name: 'ResumenEvaluacion',
  props: {
    puntajesPorDimension: {
      type: Array,
      required: true
    },
    puntajeTotalObtenido: {
      type: Number,
      required: true
    },
    nivelGestionCalculado: {
      type: Object,
      default: null
    },
    textoRecomendacionInstitucional: {
      type: String,
      default: ''
    }
  },
  template: `
    <section class="panel-resumen-evaluacion-completo" aria-labelledby="titulo-seccion-resumen">
      <h3 id="titulo-seccion-resumen" class="titulo-seccion-resumen-evaluacion">
        Resumen de evaluación
      </h3>

      <!-- Puntaje total -->
      <div class="tarjeta-puntaje-total-evaluacion">
        <div>
          <span class="etiqueta-puntaje-total">Puntaje total</span>
          <div class="contenedor-numero-grande">
            <span class="numero-puntaje-total-obtenido dato-numerico">{{ puntajeTotalObtenido }}</span>
            <span class="denominador-puntaje-total dato-numerico">/ 100 pts</span>
          </div>
        </div>
        <div class="porcentaje-logro-total-obtenido">
          Logro
          <span class="valor-porcentaje-logro-destacado dato-numerico">{{ puntajeTotalObtenido }}%</span>
        </div>
      </div>

      <!-- Lista de barras de progreso -->
      <ul class="lista-puntajes-dimensiones-resumen">
        <li
          v-for="(puntaje, indice) in puntajesPorDimension"
          :key="indice"
          class="item-puntaje-dimension-resumen"
        >
          <div class="fila-etiqueta-puntaje-dimension">
            <span class="nombre-dimension-resumen">{{ catalogoDimensiones[indice].tituloDimension }}</span>
            <span
              class="puntaje-obtenido-dimension-resumen dato-numerico"
              :class="obtenerClaseColorPuntaje(puntaje, catalogoDimensiones[indice].puntajeMaximoDimension, false)"
            >
              {{ puntaje }} / {{ catalogoDimensiones[indice].puntajeMaximoDimension }}
            </span>
          </div>
          <div class="barra-progreso-contenedor-dimension">
            <div
              class="barra-progreso-relleno-dimension"
              :class="obtenerClaseColorPuntaje(puntaje, catalogoDimensiones[indice].puntajeMaximoDimension, true)"
              :style="{ width: calcularPorcentaje(puntaje, catalogoDimensiones[indice].puntajeMaximoDimension) + '%' }"
            ></div>
          </div>
        </li>
      </ul>

      <!-- Nivel de Gestión -->
      <div class="panel-nivel-gestion-asertiva">
        <span class="etiqueta-nivel-gestion-superior">Nivel de gestión y acompañamiento asertivo</span>
        <div v-if="nivelGestionCalculado" :class="['texto-nivel-gestion-determinado', nivelGestionCalculado.claseColorTexto]">
          <i :class="['fa-solid', nivelGestionCalculado.iconoFontAwesome]" aria-hidden="true"></i>
          {{ nivelGestionCalculado.etiquetaNivel }}
        </div>
        <div v-else class="texto-nivel-gestion-determinado texto-nivel-color-gris">
          <i class="fa-solid fa-minus" aria-hidden="true"></i> Pendiente de evaluación
        </div>

        <p v-if="nivelGestionCalculado" class="descripcion-nivel-gestion-evaluado">
          {{ nivelGestionCalculado.descripcionNivel }}
        </p>
      </div>

      <!-- Sugerencia de Apoyo -->
      <div
        v-if="textoRecomendacionInstitucional"
        class="panel-sugerencia-apoyo-institucional"
      >
        <strong class="titulo-sugerencia-apoyo">
          <i class="fa-solid fa-lightbulb" aria-hidden="true"></i> Sugerencia de apoyo para la Unidad/Grupo
        </strong>
        <p class="texto-sugerencia-apoyo-generado">
          {{ textoRecomendacionInstitucional }}
        </p>
      </div>
    </section>
  `,
  data() {
    return {
      catalogoDimensiones: window.ModeloDimensionesEvaluacion.obtenerTodasLasDimensiones()
    };
  },
  methods: {
    calcularPorcentaje(puntaje, maximo) {
      if (!puntaje) return 0;
      return (puntaje / maximo) * 100;
    },
    obtenerClaseColorPuntaje(puntaje, maximo, esFondo) {
      const porcentaje = this.calcularPorcentaje(puntaje, maximo);
      if (porcentaje === 0) return '';
      if (porcentaje < 50) return esFondo ? 'barra-progreso-critico' : 'puntaje-dimension-critico';
      if (porcentaje >= 80) return esFondo ? 'barra-progreso-excelente' : 'puntaje-dimension-excelente';
      return esFondo ? 'barra-progreso-regular' : 'puntaje-dimension-regular';
    }
  }
};

window.ComponenteResumenEvaluacion = ComponenteResumenEvaluacion;
