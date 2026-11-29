/**
 * RetroalimentacionCualitativa.js
 * Capa VIEWMODEL — Componente Vue
 * Maneja los campos de texto y la generación asistida por IA.
 */

'use strict';

const ComponenteRetroalimentacionCualitativa = {
  name: 'RetroalimentacionCualitativa',
  props: {
    datosCualitativos: {
      type: Object,
      required: true
    },
    estadoGeneracionIA: {
      type: Boolean,
      default: false
    }
  },
  template: `
    <div class="contenedor-secciones-cualitativas">
      <section class="tarjeta-seccion-formulario-evaluacion" aria-labelledby="titulo-seccion-cualitativa">
        <header class="encabezado-retroalimentacion-cualitativa">
          <h3 id="titulo-seccion-cualitativa" class="titulo-numero-seccion-formulario">Retroalimentación cualitativa</h3>

          <button
            @click="solicitarGeneracionIA"
            type="button"
            class="boton-redactar-con-ia-simulada"
            :disabled="estadoGeneracionIA"
          >
            <i :class="['fa-solid', estadoGeneracionIA ? 'fa-wand-magic-sparkles fa-beat-fade' : 'fa-wand-magic-sparkles']" aria-hidden="true"></i>
            {{ estadoGeneracionIA ? 'Generando...' : 'Sugerencias Automáticas' }}
          </button>
        </header>

        <div class="lista-campos-retroalimentacion-cualitativa">
          <div class="campo-retroalimentacion-cualitativa-individual">
            <label for="textarea-fortalezas" class="etiqueta-tipo-retroalimentacion">
              Fortalezas destacadas en el servicio
            </label>
            <textarea
              id="textarea-fortalezas"
              class="textarea-campo-retroalimentacion textarea-campo-fortalezas"
              placeholder="Describa los aspectos más positivos y los logros alcanzados..."
              v-model="datosCualitativos.fortalezasDestacadas"
            ></textarea>
          </div>

          <div class="campo-retroalimentacion-cualitativa-individual">
            <label for="textarea-oportunidades" class="etiqueta-tipo-retroalimentacion">
              Áreas de oportunidad y crecimiento personal/técnico
            </label>
            <textarea
              id="textarea-oportunidades"
              class="textarea-campo-retroalimentacion textarea-campo-oportunidades"
              placeholder="Mencione constructivamente las habilidades o procesos que requieren apoyo o mejora..."
              v-model="datosCualitativos.oportunidadesMejora"
            ></textarea>
          </div>
        </div>
      </section>

      <section class="tarjeta-seccion-formulario-evaluacion" aria-labelledby="titulo-seccion-acuerdos">
        <header class="encabezado-retroalimentacion-cualitativa">
          <h3 id="titulo-seccion-acuerdos" class="titulo-numero-seccion-formulario">Acuerdos y compromisos</h3>
        </header>

        <div class="lista-campos-retroalimentacion-cualitativa">
          <div class="campo-retroalimentacion-cualitativa-individual">
            <label for="textarea-acuerdos" class="etiqueta-tipo-retroalimentacion etiqueta-acuerdos-compromisos">
              Invita a la persona evaluada a expresar sus compromisos para el tercer trimestre y regístralos aquí
            </label>
            <textarea
              id="textarea-acuerdos"
              class="textarea-campo-retroalimentacion textarea-campo-compromisos"
              placeholder="Ej: Me comprometo a participar en el próximo curso de formación, o a mejorar la asistencia a las reuniones de equipo..."
              v-model="datosCualitativos.acuerdosCompromisos"
            ></textarea>
          </div>
        </div>
      </section>
    </div>
  `,
  methods: {
    solicitarGeneracionIA() {
      this.$emit('generar-textos-ia');
    }
  }
};

window.ComponenteRetroalimentacionCualitativa = ComponenteRetroalimentacionCualitativa;
