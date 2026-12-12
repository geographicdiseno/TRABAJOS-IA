<script setup lang="ts">
import { computed, useId } from 'vue';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import { useDocumentStore } from '../../stores/useDocumentStore';
import CalendarDatePicker from '../controls/CalendarDatePicker.vue';
import YesNoField from '../controls/YesNoField.vue';
import FormSectionHeader from '../shared/FormSectionHeader.vue';

const store = useDocumentStore();
const uid = useId();
const medical = computed(() => store.bundle.medical);
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <!-- Sección 3.1: Contacto con enfermedades infectocontagiosas y viajes -->
    <section aria-labelledby="med-sec-3-1">
      <FormSectionHeader
        heading-id="med-sec-3-1"
        number="3.1"
        title="Contacto infectocontagioso y viajes"
      />

      <div class="d-flex flex-column gap-4">
        <!-- Bloque 1: Infectocontagioso -->
        <div class="row g-3">
          <div class="col-12">
            <YesNoField
              question="¿Tuvo algún contacto (pariente, amistades o personas del colegio) con alguna enfermedad infectocontagiosa?"
              hint="Covid-19, tuberculosis, varicela, dengue, zika, chagas, entre otras."
              :model-value="medical.contactoInfectocontagioso"
              @update:model-value="store.updateMedical('contactoInfectocontagioso', $event)"
            />
          </div>

          <div class="col-12 col-sm-6" data-field="contactoInfectocontagiosoCual">
            <label :for="`med-inf-cual-${uid}`" class="form-label">
              ¿Cuál?<span
                v-if="medical.contactoInfectocontagioso === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-inf-cual-${uid}`"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': store.hasFieldIssue('contactoInfectocontagiosoCual') }"
              :aria-invalid="
                store.hasFieldIssue('contactoInfectocontagiosoCual') ? 'true' : undefined
              "
              :value="medical.contactoInfectocontagiosoCual"
              @input="
                store.updateMedical(
                  'contactoInfectocontagiosoCual',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
            <div
              v-if="store.getFieldIssue('contactoInfectocontagiosoCual')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('contactoInfectocontagiosoCual')?.message }}
            </div>
          </div>

          <div class="col-12 col-sm-6">
            <label :for="`med-inf-donde-${uid}`" class="form-label">¿Dónde?</label>
            <input
              :id="`med-inf-donde-${uid}`"
              type="text"
              class="form-control"
              :value="medical.contactoInfectocontagiosoDonde"
              @input="
                store.updateMedical(
                  'contactoInfectocontagiosoDonde',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
          </div>
        </div>

        <!-- Bloque 2: Viaje al extranjero último año -->
        <div class="ui-hairline-top pt-3 row g-3">
          <div class="col-12">
            <YesNoField
              :question="DOCUMENT_COPY.medical.questions.viajoExtranjero"
              :model-value="medical.viajoExtranjero"
              @update:model-value="store.updateMedical('viajoExtranjero', $event)"
            />
          </div>

          <div class="col-12 col-md-6 col-lg-4" data-field="viajoExtranjeroPaisFecha">
            <label :for="`med-viaje-pais-${uid}`" class="form-label">
              País que visitó<span
                v-if="medical.viajoExtranjero === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-viaje-pais-${uid}`"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': store.hasFieldIssue('viajoExtranjeroPaisFecha') }"
              :aria-invalid="store.hasFieldIssue('viajoExtranjeroPaisFecha') ? 'true' : undefined"
              placeholder="Ej: Argentina"
              :value="medical.viajoExtranjeroPaisFecha"
              @input="
                store.updateMedical('viajoExtranjeroPaisFecha', ($event.target as HTMLInputElement).value)
              "
            />
            <div
              v-if="store.getFieldIssue('viajoExtranjeroPaisFecha')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('viajoExtranjeroPaisFecha')?.message }}
            </div>
          </div>

          <div class="col-12 col-md-6 col-lg-4">
            <CalendarDatePicker
              :id="`med-viaje-fecha-${uid}`"
              label="Fecha del viaje"
              aria-label="Fecha del viaje al extranjero"
              placeholder="Seleccionar fecha"
              :model-value="medical.viajoExtranjeroFecha"
              @update:model-value="store.updateMedical('viajoExtranjeroFecha', $event)"
            />
          </div>

          <div class="col-12 col-md-6 col-lg-4">
            <label :for="`med-viaje-vac-${uid}`" class="form-label">
              Vacuna administrada para el viaje
            </label>
            <input
              :id="`med-viaje-vac-${uid}`"
              type="text"
              class="form-control"
              :value="medical.viajoExtranjeroVacuna"
              @input="
                store.updateMedical('viajoExtranjeroVacuna', ($event.target as HTMLInputElement).value)
              "
            />
          </div>
        </div>

        <!-- Bloque 3: Contacto con viajero extranjero -->
        <div class="ui-hairline-top pt-3 row g-3 align-items-start">
          <div class="col-12 col-lg-7">
            <YesNoField
              :question="DOCUMENT_COPY.medical.questions.contactoViajeroExtranjero"
              :model-value="medical.contactoViajeroExtranjero"
              @update:model-value="store.updateMedical('contactoViajeroExtranjero', $event)"
            />
          </div>

          <div class="col-12 col-lg-5" data-field="contactoViajeroPais">
            <label :for="`med-viajero-pais-${uid}`" class="form-label">
              País del que llegó<span
                v-if="medical.contactoViajeroExtranjero === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-viajero-pais-${uid}`"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': store.hasFieldIssue('contactoViajeroPais') }"
              :aria-invalid="store.hasFieldIssue('contactoViajeroPais') ? 'true' : undefined"
              :value="medical.contactoViajeroPais"
              @input="
                store.updateMedical('contactoViajeroPais', ($event.target as HTMLInputElement).value)
              "
            />
            <div
              v-if="store.getFieldIssue('contactoViajeroPais')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('contactoViajeroPais')?.message }}
            </div>
          </div>
        </div>

        <!-- Bloque 4: Viaje antes del campamento (corregido sin col-md-4 compuesto) -->
        <div class="ui-hairline-top pt-3 row g-3">
          <div class="col-12">
            <YesNoField
              :question="DOCUMENT_COPY.medical.questions.viajaraAntesCampamento"
              :model-value="medical.viajaraAntesCampamento"
              @update:model-value="store.updateMedical('viajaraAntesCampamento', $event)"
            />
          </div>

          <div class="col-12 col-md-7" data-field="viajaraAntesEspecifique">
            <label :for="`med-antes-esp-${uid}`" class="form-label">
              Dónde y con quiénes<span
                v-if="medical.viajaraAntesCampamento === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-antes-esp-${uid}`"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': store.hasFieldIssue('viajaraAntesEspecifique') }"
              :aria-invalid="store.hasFieldIssue('viajaraAntesEspecifique') ? 'true' : undefined"
              placeholder="Destino y acompañantes"
              :value="medical.viajaraAntesEspecifique"
              @input="
                store.updateMedical('viajaraAntesEspecifique', ($event.target as HTMLInputElement).value)
              "
            />
            <div
              v-if="store.getFieldIssue('viajaraAntesEspecifique')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('viajaraAntesEspecifique')?.message }}
            </div>
          </div>

          <div class="col-12 col-md-5">
            <CalendarDatePicker
              :id="`med-antes-fecha-${uid}`"
              label="Fecha estimada del viaje"
              aria-label="Fecha de viaje antes del campamento"
              placeholder="Seleccionar fecha"
              align="right"
              :model-value="medical.viajaraAntesFecha"
              @update:model-value="store.updateMedical('viajaraAntesFecha', $event)"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 3.2: Antecedentes dentales -->
    <section aria-labelledby="med-sec-3-2">
      <FormSectionHeader
        heading-id="med-sec-3-2"
        number="3.2"
        title="Antecedentes dentales"
      />

      <div class="row g-3 align-items-start">
        <div class="col-12 col-md-5">
          <CalendarDatePicker
            :id="`med-dental-fecha-${uid}`"
            label="Fecha del último control dental"
            aria-label="Fecha del último control dental"
            placeholder="Seleccionar fecha"
            :model-value="medical.ultimoControlDental"
            @update:model-value="store.updateMedical('ultimoControlDental', $event)"
          />
        </div>

        <div class="col-12 col-md-7">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.tratamientoDentalActual"
            :model-value="medical.tratamientoDentalActual"
            @update:model-value="store.updateMedical('tratamientoDentalActual', $event)"
          />
        </div>

        <div class="col-12" data-field="tratamientoDentalEspecifique">
          <label :for="`med-dental-esp-${uid}`" class="form-label">
            Especifique tratamiento dental<span
              v-if="medical.tratamientoDentalActual === 'Si'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <input
            :id="`med-dental-esp-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('tratamientoDentalEspecifique') }"
            :aria-invalid="
              store.hasFieldIssue('tratamientoDentalEspecifique') ? 'true' : undefined
            "
            :value="medical.tratamientoDentalEspecifique"
            @input="
              store.updateMedical(
                'tratamientoDentalEspecifique',
                ($event.target as HTMLInputElement).value,
              )
            "
          />
          <div
            v-if="store.getFieldIssue('tratamientoDentalEspecifique')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('tratamientoDentalEspecifique')?.message }}
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 3.3: Antecedentes de vacunas -->
    <section aria-labelledby="med-sec-3-3">
      <FormSectionHeader
        heading-id="med-sec-3-3"
        number="3.3"
        title="Antecedentes de vacunas"
      />

      <div class="row g-3">
        <div class="col-12">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.vacunasAlDia"
            :model-value="medical.vacunasAlDia"
            @update:model-value="store.updateMedical('vacunasAlDia', $event)"
          />
        </div>

        <div class="col-12">
          <label :for="`med-otra-vacuna-${uid}`" class="form-label">
            {{ DOCUMENT_COPY.medical.questions.otraVacunaHint }}
          </label>
          <textarea
            :id="`med-otra-vacuna-${uid}`"
            rows="2"
            class="form-control"
            :value="medical.otraVacunaEspecifique"
            @input="
              store.updateMedical('otraVacunaEspecifique', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </div>
      </div>
    </section>

    <!-- Sección 3.4: Necesidades y tratamientos específicos -->
    <section aria-labelledby="med-sec-3-4">
      <FormSectionHeader
        heading-id="med-sec-3-4"
        number="3.4"
        title="Necesidades y tratamientos específicos"
      />

      <div>
        <label :for="`med-necesidades-${uid}`" class="form-label">
          Indique todas las necesidades o restricciones especiales (médicas, religiosas o
          alimentarias), incluyendo ayudas técnicas (ej: aerocámara para inhaladores).
        </label>
        <textarea
          :id="`med-necesidades-${uid}`"
          rows="3"
          class="form-control"
          :value="medical.necesidadesEspecificas"
          @input="
            store.updateMedical('necesidadesEspecificas', ($event.target as HTMLTextAreaElement).value)
          "
        />
      </div>
    </section>
  </div>
</template>
