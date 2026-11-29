/**
 * PautaEvaluacionConductual.js
 * Capa VIEWMODEL — Componente Vue
 * Renderiza las dimensiones como acordeón con estado en vivo y control segmentado 1–5.
 * Al completar una dimensión se compacta y se abre la siguiente pendiente.
 */

'use strict';

const ComponentePautaEvaluacionConductual = {
  name: 'PautaEvaluacionConductual',
  props: {
    mapaRespuestasEvaluacion: {
      type: Object,
      required: true
    },
    intentoExportar: {
      type: Boolean,
      default: false
    },
    preguntasRespondidas: {
      type: Number,
      default: 0
    }
  },
  template: `
    <section class="tarjeta-seccion-formulario-evaluacion seccion-pauta-evaluacion-completa" aria-labelledby="titulo-seccion-evaluacion">
      <header class="encabezado-seccion-formulario">
        <h3 id="titulo-seccion-evaluacion" class="titulo-numero-seccion-formulario">Evaluación por competencias</h3>
        <button type="button" class="boton-texto-acordeon" @click="alternarTodas">
          {{ hayDimensionesCerradas ? 'Expandir todas' : 'Compactar completadas' }}
        </button>
      </header>

      <div class="indicador-progreso-pauta" aria-live="polite">
        <div class="fila-progreso-pauta">
          <span>Progreso de evaluación</span>
          <span class="dato-numerico">{{ preguntasRespondidas }} / {{ totalPreguntas }} completadas</span>
        </div>
        <div class="pista-progreso-pauta">
          <div
            class="relleno-progreso-pauta"
            :class="{ 'progreso-completo': preguntasRespondidas === totalPreguntas }"
            :style="{ width: (preguntasRespondidas / totalPreguntas * 100) + '%' }"
          ></div>
        </div>
      </div>

      <div class="lista-tarjetas-dimensiones-evaluacion">
        <article
          v-for="(dimension, indiceDimension) in catalogoDimensiones"
          :key="dimension.identificadorDimension"
          :id="'dimension_' + indiceDimension"
          class="bloque-dimension-evaluacion"
          :class="{
            'dimension-abierta': estaAbierta(indiceDimension),
            'dimension-completa': respondidasEn(indiceDimension) === dimension.listaPreguntas.length
          }"
        >
          <h4 class="titulo-dimension-acordeon">
            <button
              type="button"
              class="cabecera-dimension-acordeon"
              :aria-expanded="estaAbierta(indiceDimension) ? 'true' : 'false'"
              :aria-controls="'panel_dimension_' + indiceDimension"
              @click="alternarDimension(indiceDimension)"
            >
              <span class="acento-dimension" aria-hidden="true"></span>
              <span class="nombre-dimension-acordeon">{{ dimension.tituloDimension }}</span>
              <span class="datos-dimension-acordeon">
                <span class="puntaje-vivo-dimension dato-numerico" :class="{ 'puntaje-vivo-bajo': esPuntajeBajo(indiceDimension) }">
                  {{ puntajeEn(indiceDimension) }} / {{ dimension.puntajeMaximoDimension }}
                </span>
                <span class="estado-dimension-acordeon dato-numerico" :class="{ 'estado-dimension-lista': respondidasEn(indiceDimension) === dimension.listaPreguntas.length }">
                  {{ respondidasEn(indiceDimension) }}/{{ dimension.listaPreguntas.length }}<i v-if="respondidasEn(indiceDimension) === dimension.listaPreguntas.length" class="fa-solid fa-check" aria-hidden="true"></i>
                </span>
                <i class="fa-solid fa-chevron-down indicador-chevron-acordeon" aria-hidden="true"></i>
              </span>
            </button>
          </h4>

          <div
            v-show="estaAbierta(indiceDimension)"
            :id="'panel_dimension_' + indiceDimension"
            class="panel-dimension-acordeon"
          >
            <div class="leyenda-escala-dimension" aria-hidden="true">
              <span v-for="opcion in catalogoEscala" :key="opcion.valor">{{ opcion.valor }} · {{ opcion.descripcionBreve }}</span>
            </div>

            <ul class="lista-preguntas-dimension-evaluacion">
              <li
                v-for="(textoPregunta, indicePregunta) in dimension.listaPreguntas"
                :key="indicePregunta"
                class="item-pregunta-evaluacion-individual"
                :class="{ 'item-pregunta-incompleta': intentoExportar && mapaRespuestasEvaluacion['q_' + indiceDimension + '_' + indicePregunta] === null }"
              >
                <p class="texto-enunciado-pregunta-evaluacion">
                  <template v-if="partirPregunta(textoPregunta).competencia">
                    <strong class="competencia-destacada">{{ partirPregunta(textoPregunta).competencia }}</strong>
                    <span class="separador-competencia" aria-hidden="true">·</span>{{ partirPregunta(textoPregunta).descripcion }}
                  </template>
                  <template v-else>{{ textoPregunta }}</template>
                </p>

                <div class="grupo-radio-valoracion-conductual" role="radiogroup" :aria-label="'Valoración: ' + textoPregunta">
                  <div
                    v-for="opcionValor in catalogoEscala"
                    :key="opcionValor.valor"
                    class="opcion-radio-valoracion-conductual"
                  >
                    <input
                      type="radio"
                      :id="'radio_' + indiceDimension + '_' + indicePregunta + '_' + opcionValor.valor"
                      :name="'grupo_' + indiceDimension + '_' + indicePregunta"
                      :value="opcionValor.valor"
                      class="input-radio-valoracion-oculto"
                      :aria-label="'Opción ' + opcionValor.etiqueta + ': ' + opcionValor.descripcionBreve + ' para ' + textoPregunta"
                      v-model="mapaRespuestasEvaluacion['q_' + indiceDimension + '_' + indicePregunta]"
                      @change="notificarCambioRespuesta(indiceDimension)"
                    >
                    <label
                      :for="'radio_' + indiceDimension + '_' + indicePregunta + '_' + opcionValor.valor"
                      class="label-boton-valoracion-conductual"
                      :title="opcionValor.descripcionBreve"
                    >
                      <span class="numero-valor-boton-valoracion">{{ opcionValor.etiqueta }}</span>
                    </label>
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </article>
      </div>
    </section>
  `,
  data() {
    return {
      catalogoDimensiones: window.ModeloDimensionesEvaluacion.obtenerTodasLasDimensiones(),
      catalogoEscala: window.ModeloDimensionesEvaluacion.obtenerEscalaValoracion(),
      // null = aún sin decisión del usuario (se abre solo la primera pendiente)
      estadoApertura: {},
      temporizadorCompactar: null
    };
  },
  computed: {
    totalPreguntas() {
      return this.catalogoDimensiones.reduce((acc, d) => acc + d.listaPreguntas.length, 0);
    },
    hayDimensionesCerradas() {
      return this.catalogoDimensiones.some((_, i) => !this.estaAbierta(i));
    }
  },
  created() {
    this.abrirSoloPrimeraPendiente();
  },
  mounted() {
    window.addEventListener('abrir-dimension-pauta', this.alAbrirDimensionSolicitada);
  },
  beforeUnmount() {
    window.removeEventListener('abrir-dimension-pauta', this.alAbrirDimensionSolicitada);
    if (this.temporizadorCompactar) clearTimeout(this.temporizadorCompactar);
  },
  watch: {
    intentoExportar(valor) {
      // Al intentar enviar incompleto, abrir todas las dimensiones con preguntas pendientes
      if (!valor) return;
      this.catalogoDimensiones.forEach((d, i) => {
        if (this.respondidasEn(i) < d.listaPreguntas.length) this.estadoApertura[i] = true;
      });
    },
    preguntasRespondidas(nuevo) {
      // Reinicio del formulario: volver al estado inicial del acordeón
      if (nuevo === 0) this.abrirSoloPrimeraPendiente();
    }
  },
  methods: {
    claveRespuesta(indiceDimension, indicePregunta) {
      return `q_${indiceDimension}_${indicePregunta}`;
    },
    respondidasEn(indiceDimension) {
      const dim = this.catalogoDimensiones[indiceDimension];
      let hechas = 0;
      for (let p = 0; p < dim.listaPreguntas.length; p++) {
        if (this.mapaRespuestasEvaluacion[this.claveRespuesta(indiceDimension, p)] !== null) hechas++;
      }
      return hechas;
    },
    puntajeEn(indiceDimension) {
      const dim = this.catalogoDimensiones[indiceDimension];
      let suma = 0;
      for (let p = 0; p < dim.listaPreguntas.length; p++) {
        const v = this.mapaRespuestasEvaluacion[this.claveRespuesta(indiceDimension, p)];
        if (v !== null && v !== undefined) suma += parseInt(v, 10);
      }
      return suma;
    },
    esPuntajeBajo(indiceDimension) {
      const dim = this.catalogoDimensiones[indiceDimension];
      if (this.respondidasEn(indiceDimension) < dim.listaPreguntas.length) return false;
      return (this.puntajeEn(indiceDimension) / dim.puntajeMaximoDimension) < 0.5;
    },
    indicePrimeraPendiente() {
      for (let i = 0; i < this.catalogoDimensiones.length; i++) {
        if (this.respondidasEn(i) < this.catalogoDimensiones[i].listaPreguntas.length) return i;
      }
      return -1;
    },
    abrirSoloPrimeraPendiente() {
      const abierto = {};
      const pendiente = this.indicePrimeraPendiente();
      this.catalogoDimensiones.forEach((_, i) => { abierto[i] = (i === pendiente); });
      this.estadoApertura = abierto;
    },
    estaAbierta(indiceDimension) {
      return Boolean(this.estadoApertura[indiceDimension]);
    },
    alternarDimension(indiceDimension) {
      this.estadoApertura[indiceDimension] = !this.estadoApertura[indiceDimension];
    },
    alternarTodas() {
      if (this.hayDimensionesCerradas) {
        this.catalogoDimensiones.forEach((_, i) => { this.estadoApertura[i] = true; });
      } else {
        this.catalogoDimensiones.forEach((d, i) => {
          this.estadoApertura[i] = this.respondidasEn(i) < d.listaPreguntas.length;
        });
      }
    },
    alAbrirDimensionSolicitada(evento) {
      const indice = evento && evento.detail ? evento.detail.indice : null;
      if (typeof indice === 'number' && this.catalogoDimensiones[indice]) {
        this.estadoApertura[indice] = true;
      }
    },
    partirPregunta(texto) {
      const coincidencia = String(texto || '').match(/^\(([^)]+)\)\s*(.*)$/);
      return coincidencia
        ? { competencia: coincidencia[1], descripcion: coincidencia[2] }
        : { competencia: '', descripcion: texto };
    },
    notificarCambioRespuesta(indiceDimension) {
      // Emitimos evento para que el padre recalcule puntajes
      this.$emit('respuestas-actualizadas');

      // Al completar la dimensión: compactarla y abrir la siguiente pendiente
      const dim = this.catalogoDimensiones[indiceDimension];
      if (this.respondidasEn(indiceDimension) !== dim.listaPreguntas.length) return;

      if (this.temporizadorCompactar) clearTimeout(this.temporizadorCompactar);
      this.temporizadorCompactar = setTimeout(() => {
        this.estadoApertura[indiceDimension] = false;
        const siguiente = this.indicePrimeraPendiente();
        if (siguiente !== -1) {
          this.estadoApertura[siguiente] = true;
          this.$nextTick(() => {
            const el = document.getElementById('dimension_' + siguiente);
            if (el && typeof el.scrollIntoView === 'function') {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          });
        }
      }, 600);
    }
  }
};

window.ComponentePautaEvaluacionConductual = ComponentePautaEvaluacionConductual;
