<script setup lang="ts">
import { computed, useId } from 'vue';
import {
  getCurrentYear,
  GROUP_INFO,
} from '../../domain/constants';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import type { PrevisionType } from '../../domain/types';
import { useDocumentStore } from '../../stores/useDocumentStore';
import CalendarDatePicker from '../controls/CalendarDatePicker.vue';
import ChilePhoneInput from '../controls/ChilePhoneInput.vue';
import YesNoField from '../controls/YesNoField.vue';
import FormSectionHeader from '../shared/FormSectionHeader.vue';

const store = useDocumentStore();
const uid = useId();
const currentYear = getCurrentYear();

const medical = computed(() => store.bundle.medical);
const auth = computed(() => store.bundle.authorization);

const previsionOptions: ReadonlyArray<PrevisionType> = ['Fonasa', 'Isapre', 'Otro'];
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <!-- Resumen sincronizado read-only (Beneficiario, RUT y Datos de Grupo) -->
    <div class="ui-subtle-block">
      <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 ui-hairline-bottom pb-2 mb-2">
        <span class="sheet1__sync-title">Datos sincronizados desde la Autorización y el Grupo</span>
        <button
          type="button"
          class="sheet1__sync-link"
          @click="store.setStep('authorization')"
        >
          Editar en Autorización
        </button>
      </div>

      <div class="row g-2 sheet1__sync-grid">
        <div class="col-12 col-sm-6 col-md-4">
          <span class="sheet1__sync-label">Beneficiario</span>
          <span class="sheet1__sync-val">
            {{ auth.nombreBeneficiario.trim() || 'Pendiente en Autorización' }}
          </span>
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <span class="sheet1__sync-label">RUT</span>
          <span class="sheet1__sync-val tabular-nums">
            {{ auth.rutBeneficiario.trim() || 'Pendiente' }}
          </span>
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <span class="sheet1__sync-label">Unidad</span>
          <span class="sheet1__sync-val">
            {{ medical.unidad.trim() || auth.unidadBeneficiario.trim() || 'Pendiente' }}
          </span>
        </div>
        <div class="col-12 col-md-4">
          <span class="sheet1__sync-label">Grupo · Distrito · Zona</span>
          <span class="sheet1__sync-val">
            {{ GROUP_INFO.shortName }} · {{ GROUP_INFO.district }} · {{ GROUP_INFO.zone }}
          </span>
        </div>
      </div>
    </div>

    <!-- Sección 1.1: Datos personales complementarios -->
    <section aria-labelledby="med-sec-1-1">
      <FormSectionHeader
        heading-id="med-sec-1-1"
        number="1.1"
        title="Datos personales"
      />

      <div class="row g-3">
        <div class="col-12 col-md-6">
          <label :for="`med-nacionalidad-${uid}`" class="form-label">Nacionalidad</label>
          <input
            :id="`med-nacionalidad-${uid}`"
            type="text"
            class="form-control"
            placeholder="Chilena"
            :value="medical.nacionalidad"
            @input="store.updateMedical('nacionalidad', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-md-6">
          <label :for="`med-genero-${uid}`" class="form-label">Género</label>
          <input
            :id="`med-genero-${uid}`"
            type="text"
            class="form-control"
            placeholder="Ej: Femenino / Masculino / Otro"
            :value="medical.genero"
            @input="store.updateMedical('genero', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-md-7 col-lg-8">
          <label :for="`med-nombre-social-${uid}`" class="form-label">
            Nombre social (opcional)
          </label>
          <input
            :id="`med-nombre-social-${uid}`"
            type="text"
            class="form-control"
            :value="medical.nombreSocial"
            @input="store.updateMedical('nombreSocial', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-md-5 col-lg-4">
          <CalendarDatePicker
            :id="`med-fecha-nac-${uid}`"
            label="Fecha de nacimiento"
            aria-label="Fecha de nacimiento"
            placeholder="Seleccionar fecha"
            :min-year="currentYear - 90"
            :max-year="currentYear"
            :model-value="medical.fechaNacimiento"
            @update:model-value="store.updateMedical('fechaNacimiento', $event)"
          />
        </div>

        <div class="col-12 col-sm-4">
          <label :for="`med-edad-${uid}`" class="form-label">Edad</label>
          <input
            :id="`med-edad-${uid}`"
            type="text"
            inputmode="numeric"
            class="form-control tabular-nums"
            placeholder="Ej: 13"
            :value="medical.edad"
            @input="store.updateMedical('edad', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-sm-4">
          <label :for="`med-estatura-${uid}`" class="form-label">Estatura (m)</label>
          <input
            :id="`med-estatura-${uid}`"
            type="text"
            class="form-control tabular-nums"
            placeholder="Ej: 1.58"
            :value="medical.estatura"
            @input="store.updateMedical('estatura', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-sm-4">
          <label :for="`med-peso-${uid}`" class="form-label">Peso (kg)</label>
          <input
            :id="`med-peso-${uid}`"
            type="text"
            class="form-control tabular-nums"
            placeholder="Ej: 49"
            :value="medical.peso"
            @input="store.updateMedical('peso', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>
    </section>

    <!-- Sección 1.2: Datos previsionales -->
    <section aria-labelledby="med-sec-1-2">
      <FormSectionHeader
        heading-id="med-sec-1-2"
        number="1.2"
        title="Datos previsionales"
      />

      <div class="row g-3 align-items-start">
        <div class="col-12 col-lg-4" data-field="prevision">
          <span class="form-label d-block">
            Previsión<span class="required-mark" aria-hidden="true">*</span>
          </span>
          <div
            role="radiogroup"
            aria-label="Previsión de salud"
            class="btn-group ui-segmented-group w-100"
            :class="{ 'sheet1__group--invalid': store.hasFieldIssue('prevision') }"
          >
            <button
              v-for="opt in previsionOptions"
              :key="opt"
              type="button"
              role="radio"
              class="btn"
              :class="{ 'is-selected': medical.prevision === opt }"
              :aria-checked="medical.prevision === opt"
              @click="store.updateMedical('prevision', opt)"
            >
              {{ opt }}
            </button>
          </div>
          <div v-if="store.getFieldIssue('prevision')" class="invalid-feedback d-block" role="alert">
            {{ store.getFieldIssue('prevision')?.message }}
          </div>
        </div>

        <div class="col-12 col-md-6 col-lg-4">
          <label :for="`med-prev-nombre-${uid}`" class="form-label">
            Nombre (Isapre o tramo Fonasa)
          </label>
          <input
            :id="`med-prev-nombre-${uid}`"
            type="text"
            class="form-control"
            placeholder="Ej: Tramo C / Colmena"
            :value="medical.previsionNombre"
            @input="store.updateMedical('previsionNombre', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-md-6 col-lg-4" data-field="previsionOtroEspecifique">
          <label :for="`med-prev-otro-${uid}`" class="form-label">
            Especifique (si marcó Otro)<span
              v-if="medical.prevision === 'Otro'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <input
            :id="`med-prev-otro-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('previsionOtroEspecifique') }"
            :aria-invalid="store.hasFieldIssue('previsionOtroEspecifique') ? 'true' : undefined"
            placeholder="Ej: Dipreca / Capredena"
            :value="medical.previsionOtroEspecifique"
            @input="
              store.updateMedical('previsionOtroEspecifique', ($event.target as HTMLInputElement).value)
            "
          />
          <div
            v-if="store.getFieldIssue('previsionOtroEspecifique')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('previsionOtroEspecifique')?.message }}
          </div>
        </div>

        <div class="col-12 col-lg-6">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.seguroComplementario"
            :model-value="medical.tieneSeguroComplementario"
            @update:model-value="store.updateMedical('tieneSeguroComplementario', $event)"
          />
        </div>

        <div class="col-12 col-lg-6" data-field="institucionConvenio">
          <label :for="`med-convenio-${uid}`" class="form-label">
            Institución con convenio<span
              v-if="medical.tieneSeguroComplementario === 'Si'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <input
            :id="`med-convenio-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('institucionConvenio') }"
            :aria-invalid="store.hasFieldIssue('institucionConvenio') ? 'true' : undefined"
            placeholder="Ej: Clínica Indisa / Clínica Alemana"
            :value="medical.institucionConvenio"
            @input="store.updateMedical('institucionConvenio', ($event.target as HTMLInputElement).value)"
          />
          <div
            v-if="store.getFieldIssue('institucionConvenio')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('institucionConvenio')?.message }}
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 1.3: Antecedentes médicos -->
    <section aria-labelledby="med-sec-1-3">
      <FormSectionHeader
        heading-id="med-sec-1-3"
        number="1.3"
        title="Antecedentes médicos"
      />

      <div class="row g-3">
        <div class="col-12 col-sm-6">
          <label :for="`med-sangre-${uid}`" class="form-label">Grupo sanguíneo</label>
          <input
            :id="`med-sangre-${uid}`"
            type="text"
            class="form-control"
            placeholder="Ej: O, A, B, AB"
            :value="medical.grupoSanguineo"
            @input="store.updateMedical('grupoSanguineo', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-sm-6">
          <label :for="`med-rh-${uid}`" class="form-label">Factor Rh</label>
          <input
            :id="`med-rh-${uid}`"
            type="text"
            class="form-control"
            placeholder="Ej: Positivo (+) / Negativo (-)"
            :value="medical.factorRh"
            @input="store.updateMedical('factorRh', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.alergias"
            :model-value="medical.alergias"
            @update:model-value="store.updateMedical('alergias', $event)"
          />
        </div>

        <div class="col-12" data-field="alergiasEspecifique">
          <label :for="`med-alergias-det-${uid}`" class="form-label">
            {{ DOCUMENT_COPY.medical.questions.alergiasHint }}<span
              v-if="medical.alergias === 'Si'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <textarea
            :id="`med-alergias-det-${uid}`"
            rows="2"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('alergiasEspecifique') }"
            :aria-invalid="store.hasFieldIssue('alergiasEspecifique') ? 'true' : undefined"
            :value="medical.alergiasEspecifique"
            @input="store.updateMedical('alergiasEspecifique', ($event.target as HTMLTextAreaElement).value)"
          />
          <div
            v-if="store.getFieldIssue('alergiasEspecifique')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('alergiasEspecifique')?.message }}
          </div>
        </div>

        <div class="col-12">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.intoleranciaAlimentaria"
            :model-value="medical.intoleranciaAlimentaria"
            @update:model-value="store.updateMedical('intoleranciaAlimentaria', $event)"
          />
        </div>

        <div class="col-12" data-field="intoleranciaEspecifique">
          <label :for="`med-intolerancia-det-${uid}`" class="form-label">
            Especifique intolerancia alimentaria<span
              v-if="medical.intoleranciaAlimentaria === 'Si'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <textarea
            :id="`med-intolerancia-det-${uid}`"
            rows="2"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('intoleranciaEspecifique') }"
            :aria-invalid="store.hasFieldIssue('intoleranciaEspecifique') ? 'true' : undefined"
            :value="medical.intoleranciaEspecifique"
            @input="
              store.updateMedical('intoleranciaEspecifique', ($event.target as HTMLTextAreaElement).value)
            "
          />
          <div
            v-if="store.getFieldIssue('intoleranciaEspecifique')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('intoleranciaEspecifique')?.message }}
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 1.4: Antecedentes de salud mental -->
    <section aria-labelledby="med-sec-1-4">
      <FormSectionHeader
        heading-id="med-sec-1-4"
        number="1.4"
        title="Antecedentes de salud mental"
      />

      <div class="row g-3">
        <div class="col-12 col-lg-6 d-flex flex-column gap-2">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.diagnosticoSaludMental"
            :model-value="medical.diagnosticoSaludMental"
            @update:model-value="store.updateMedical('diagnosticoSaludMental', $event)"
          />
          <div data-field="diagnosticoSaludMentalEspecifique">
            <label :for="`med-sm-diag-${uid}`" class="form-label">
              Especifique diagnóstico<span
                v-if="medical.diagnosticoSaludMental === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-sm-diag-${uid}`"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': store.hasFieldIssue('diagnosticoSaludMentalEspecifique') }"
              :aria-invalid="
                store.hasFieldIssue('diagnosticoSaludMentalEspecifique') ? 'true' : undefined
              "
              placeholder="Ej: Trastorno de ansiedad"
              :value="medical.diagnosticoSaludMentalEspecifique"
              @input="
                store.updateMedical(
                  'diagnosticoSaludMentalEspecifique',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
            <div
              v-if="store.getFieldIssue('diagnosticoSaludMentalEspecifique')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('diagnosticoSaludMentalEspecifique')?.message }}
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-6 d-flex flex-column gap-2">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.altaSaludMental"
            :model-value="medical.altaSaludMental"
            @update:model-value="store.updateMedical('altaSaludMental', $event)"
          />
          <div data-field="altaSaludMentalAnio">
            <label :for="`med-sm-alta-${uid}`" class="form-label">
              Año de alta<span
                v-if="medical.altaSaludMental === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-sm-alta-${uid}`"
              type="text"
              inputmode="numeric"
              maxlength="4"
              class="form-control tabular-nums"
              :class="{ 'is-invalid': store.hasFieldIssue('altaSaludMentalAnio') }"
              :aria-invalid="store.hasFieldIssue('altaSaludMentalAnio') ? 'true' : undefined"
              placeholder="Ej: 2024"
              :value="medical.altaSaludMentalAnio"
              @input="
                store.updateMedical('altaSaludMentalAnio', ($event.target as HTMLInputElement).value)
              "
            />
            <div
              v-if="store.getFieldIssue('altaSaludMentalAnio')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('altaSaludMentalAnio')?.message }}
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-6 d-flex flex-column gap-2">
          <YesNoField
            :question="DOCUMENT_COPY.medical.questions.controlSaludMental"
            :model-value="medical.controlSaludMental"
            @update:model-value="store.updateMedical('controlSaludMental', $event)"
          />
          <div data-field="controlSaludMentalEspecifique">
            <label :for="`med-sm-ctrl-${uid}`" class="form-label">
              Especifique control actual<span
                v-if="medical.controlSaludMental === 'Si'"
                class="required-mark"
                aria-hidden="true"
              >*</span>
            </label>
            <input
              :id="`med-sm-ctrl-${uid}`"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': store.hasFieldIssue('controlSaludMentalEspecifique') }"
              :aria-invalid="
                store.hasFieldIssue('controlSaludMentalEspecifique') ? 'true' : undefined
              "
              placeholder="Frecuencia y especialidad"
              :value="medical.controlSaludMentalEspecifique"
              @input="
                store.updateMedical(
                  'controlSaludMentalEspecifique',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
            <div
              v-if="store.getFieldIssue('controlSaludMentalEspecifique')"
              class="invalid-feedback d-block"
              role="alert"
            >
              {{ store.getFieldIssue('controlSaludMentalEspecifique')?.message }}
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-6 d-flex flex-column justify-content-end">
          <ChilePhoneInput
            :id="`med-sm-tel-${uid}`"
            :label="DOCUMENT_COPY.medical.questions.contactoProfesionalSaludMental"
            aria-label="Teléfono de contacto del profesional de salud mental"
            hint="Opcional · 9 dígitos chilenos (+56)"
            field-name="contactoProfesionalSaludMental"
            :model-value="medical.contactoProfesionalSaludMental"
            :error-message="store.getFieldIssue('contactoProfesionalSaludMental')?.message"
            @update:model-value="store.updateMedical('contactoProfesionalSaludMental', $event)"
          />
        </div>

        <div class="col-12">
          <label :for="`med-sm-trat-${uid}`" class="form-label">
            {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
          </label>
          <textarea
            :id="`med-sm-trat-${uid}`"
            rows="2"
            class="form-control"
            :value="medical.tratamientosSaludMental"
            @input="
              store.updateMedical('tratamientosSaludMental', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </div>
      </div>
    </section>

    <!-- Sección 1.5: Antecedentes quirúrgicos -->
    <section aria-labelledby="med-sec-1-5">
      <FormSectionHeader
        heading-id="med-sec-1-5"
        number="1.5"
        title="Antecedentes quirúrgicos"
      />

      <div>
        <label :for="`med-quirurgicos-${uid}`" class="form-label">
          {{ DOCUMENT_COPY.medical.questions.quirurgicosHint }}
        </label>
        <textarea
          :id="`med-quirurgicos-${uid}`"
          rows="2"
          class="form-control"
          :value="medical.antecedentesQuirurgicos"
          @input="
            store.updateMedical('antecedentesQuirurgicos', ($event.target as HTMLTextAreaElement).value)
          "
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.sheet1__sync-title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
}

.sheet1__sync-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brand-primary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.sheet1__sync-link:hover {
  color: var(--brand-primary-hover);
  text-decoration: underline;
}

.sheet1__sync-grid {
  font-size: var(--text-sm);
}

.sheet1__sync-label {
  display: block;
  color: var(--text-muted);
  font-weight: 500;
}

.sheet1__sync-val {
  display: block;
  color: var(--text-primary);
  font-weight: 600;
}

.sheet1__group--invalid .btn {
  border-color: var(--state-danger);
}
</style>
