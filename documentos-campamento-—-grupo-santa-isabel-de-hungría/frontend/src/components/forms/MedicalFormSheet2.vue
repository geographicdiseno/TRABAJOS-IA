<script setup lang="ts">
import { computed, useId } from 'vue';
import {
  DISEASE_ROWS,
  DISEASES_REQUIRING_DETAIL,
  getCurrentYear,
} from '../../domain/constants';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import type { DiseaseKey } from '../../domain/types';
import { useDocumentStore } from '../../stores/useDocumentStore';
import CalendarDatePicker from '../controls/CalendarDatePicker.vue';
import YesNoField from '../controls/YesNoField.vue';
import FormSectionHeader from '../shared/FormSectionHeader.vue';

const store = useDocumentStore();
const uid = useId();
const currentYear = getCurrentYear();

const medical = computed(() => store.bundle.medical);
const allDiseases = DISEASE_ROWS.flat();

const requiresDiseaseDetail = computed(() =>
  (Object.keys(medical.value.enfermedades) as DiseaseKey[]).some(
    (key) => medical.value.enfermedades[key] && DISEASES_REQUIRING_DETAIL.has(key),
  ),
);
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <!-- Sección 2.1: Historial de hospitalizaciones -->
    <section aria-labelledby="med-sec-2-1">
      <FormSectionHeader
        heading-id="med-sec-2-1"
        number="2.1"
        title="Historial de hospitalizaciones"
      />

      <div class="row g-3">
        <div class="col-12 col-lg-6">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.haEstadoHospitalizado"
            :model-value="medical.haEstadoHospitalizado"
            @update:model-value="store.updateMedical('haEstadoHospitalizado', $event)"
          />
        </div>

        <div class="col-12 col-lg-6">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.ventilacionMecanica"
            :model-value="medical.ventilacionMecanica"
            @update:model-value="store.updateMedical('ventilacionMecanica', $event)"
          />
        </div>

        <div class="col-12 col-md-5">
          <CalendarDatePicker
            :id="`med-hosp-fecha-${uid}`"
            label="Fecha aproximada de hospitalizaciones"
            aria-label="Fecha aproximada de hospitalizaciones"
            placeholder="Seleccionar fecha"
            :min-year="currentYear - 45"
            :max-year="currentYear"
            :model-value="medical.hospitalizacionFecha"
            @update:model-value="store.updateMedical('hospitalizacionFecha', $event)"
          />
        </div>

        <div class="col-12 col-md-7" data-field="hospitalizacionCausa">
          <label :for="`med-hosp-causa-${uid}`" class="form-label">
            Causa o motivo<span
              v-if="medical.haEstadoHospitalizado === 'Si'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <input
            :id="`med-hosp-causa-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('hospitalizacionCausa') }"
            :aria-invalid="store.hasFieldIssue('hospitalizacionCausa') ? 'true' : undefined"
            :value="medical.hospitalizacionCausa"
            @input="store.updateMedical('hospitalizacionCausa', ($event.target as HTMLInputElement).value)"
          />
          <div
            v-if="store.getFieldIssue('hospitalizacionCausa')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('hospitalizacionCausa')?.message }}
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 2.2: Trastornos adaptativos o de la conducta -->
    <section aria-labelledby="med-sec-2-2">
      <FormSectionHeader
        heading-id="med-sec-2-2"
        number="2.2"
        title="Trastornos adaptativos o de la conducta"
        description="Por ejemplo: trastorno del espectro autista, déficit atencional, entre otros."
      />

      <div class="row g-3">
        <div class="col-12 col-md-6">
          <label :for="`med-adapt-esp-${uid}`" class="form-label">Especifique</label>
          <textarea
            :id="`med-adapt-esp-${uid}`"
            rows="2"
            class="form-control"
            :value="medical.trastornosAdaptativosEspecifique"
            @input="
              store.updateMedical(
                'trastornosAdaptativosEspecifique',
                ($event.target as HTMLTextAreaElement).value,
              )
            "
          />
        </div>

        <div class="col-12 col-md-6">
          <label :for="`med-adapt-trat-${uid}`" class="form-label">
            {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
          </label>
          <textarea
            :id="`med-adapt-trat-${uid}`"
            rows="2"
            class="form-control"
            :value="medical.trastornosAdaptativosTratamientos"
            @input="
              store.updateMedical(
                'trastornosAdaptativosTratamientos',
                ($event.target as HTMLTextAreaElement).value,
              )
            "
          />
        </div>
      </div>
    </section>

    <!-- Sección 2.3: Antecedentes de enfermedades (matriz 18 enfermedades) -->
    <section aria-labelledby="med-sec-2-3">
      <FormSectionHeader
        heading-id="med-sec-2-3"
        number="2.3"
        title="Antecedentes de enfermedades"
        description="Marque todas las opciones que correspondan."
      />

      <div class="row g-2">
        <div
          v-for="disease in allDiseases"
          :key="disease.key"
          class="col-12 col-sm-6 col-lg-4"
        >
          <label
            class="sheet2__disease-item"
            :class="{ 'is-checked': medical.enfermedades[disease.key] }"
          >
            <input
              type="checkbox"
              class="form-check-input mt-0 flex-shrink-0"
              :checked="medical.enfermedades[disease.key]"
              @change="store.toggleDisease(disease.key)"
            />
            <span class="sheet2__disease-label">{{ disease.label }}</span>
          </label>
        </div>
      </div>

      <p class="sheet2__legend mb-0 mt-2">
        {{ DOCUMENT_COPY.medical.questions.enfermedadesLegend }}
      </p>

      <div class="row g-3 mt-1">
        <div class="col-12 col-md-6" data-field="enfermedadesEspecifique">
          <label :for="`med-enf-esp-${uid}`" class="form-label">
            Especifique†<span
              v-if="requiresDiseaseDetail"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <input
            :id="`med-enf-esp-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('enfermedadesEspecifique') }"
            :aria-invalid="store.hasFieldIssue('enfermedadesEspecifique') ? 'true' : undefined"
            placeholder="Detalle de enfermedades marcadas con †"
            :value="medical.enfermedadesEspecifique"
            @input="
              store.updateMedical('enfermedadesEspecifique', ($event.target as HTMLInputElement).value)
            "
          />
          <div
            v-if="store.getFieldIssue('enfermedadesEspecifique')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('enfermedadesEspecifique')?.message }}
          </div>
        </div>

        <div class="col-12 col-md-6">
          <label :for="`med-enf-otra-${uid}`" class="form-label">Otra (mencionar)</label>
          <input
            :id="`med-enf-otra-${uid}`"
            type="text"
            class="form-control"
            :value="medical.enfermedadesOtra"
            @input="store.updateMedical('enfermedadesOtra', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12">
          <label :for="`med-enf-trat-${uid}`" class="form-label">
            {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
          </label>
          <textarea
            :id="`med-enf-trat-${uid}`"
            rows="2"
            class="form-control"
            :value="medical.enfermedadesTratamientos"
            @input="
              store.updateMedical('enfermedadesTratamientos', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </div>
      </div>
    </section>

    <!-- Sección 2.4: Últimas dos semanas -->
    <section aria-labelledby="med-sec-2-4">
      <FormSectionHeader
        heading-id="med-sec-2-4"
        number="2.4"
        title="Enfermedades en las últimas dos semanas"
      />

      <div class="row g-3">
        <div class="col-12">
          <YesNoField
            question="¿Ha cursado alguna enfermedad o alteración de la salud en las últimas dos semanas?"
            hint="Cefaleas, dolor abdominal, diarrea, fiebre u otra condición reciente."
            :model-value="medical.enfermedadUltimasDosSemanas"
            @update:model-value="store.updateMedical('enfermedadUltimasDosSemanas', $event)"
          />
        </div>

        <div class="col-12" data-field="ultimasDosSemanasEspecifique">
          <label :for="`med-u2s-esp-${uid}`" class="form-label">
            Especifique<span
              v-if="medical.enfermedadUltimasDosSemanas === 'Si'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <input
            :id="`med-u2s-esp-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('ultimasDosSemanasEspecifique') }"
            :aria-invalid="store.hasFieldIssue('ultimasDosSemanasEspecifique') ? 'true' : undefined"
            :value="medical.ultimasDosSemanasEspecifique"
            @input="
              store.updateMedical(
                'ultimasDosSemanasEspecifique',
                ($event.target as HTMLInputElement).value,
              )
            "
          />
          <div
            v-if="store.getFieldIssue('ultimasDosSemanasEspecifique')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('ultimasDosSemanasEspecifique')?.message }}
          </div>
        </div>

        <div class="col-12 col-md-6">
          <CalendarDatePicker
            :id="`med-u2s-sintomas-${uid}`"
            label="¿Cuándo inició con los síntomas?"
            aria-label="Fecha de inicio de síntomas"
            placeholder="Seleccionar fecha"
            :model-value="medical.ultimasDosSemanasInicioSintomas"
            @update:model-value="store.updateMedical('ultimasDosSemanasInicioSintomas', $event)"
          />
        </div>

        <div class="col-12 col-md-6">
          <CalendarDatePicker
            :id="`med-u2s-trat-ini-${uid}`"
            label="Fecha de inicio del tratamiento"
            aria-label="Fecha de inicio del tratamiento"
            placeholder="Seleccionar fecha"
            :model-value="medical.ultimasDosSemanasInicioTratamiento"
            @update:model-value="store.updateMedical('ultimasDosSemanasInicioTratamiento', $event)"
          />
        </div>

        <div class="col-12">
          <label :for="`med-u2s-trat-${uid}`" class="form-label">
            {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
          </label>
          <textarea
            :id="`med-u2s-trat-${uid}`"
            rows="2"
            class="form-control"
            :value="medical.ultimasDosSemanasTratamientos"
            @input="
              store.updateMedical(
                'ultimasDosSemanasTratamientos',
                ($event.target as HTMLTextAreaElement).value,
              )
            "
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sheet2__disease-item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-ui),
    border-color var(--duration-fast) var(--ease-ui);
}

.sheet2__disease-item:hover {
  background-color: var(--bg-subtle);
}

.sheet2__disease-item.is-checked {
  background-color: var(--brand-primary-soft);
  border-color: var(--brand-primary);
}

.sheet2__disease-label {
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.35;
}

.sheet2__legend {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}
</style>
