<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import { getCurrentYearString, OFFICIAL_UNITS } from '../../domain/constants';
import {
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
} from '../../domain/dateCalendar';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import { buildAuthorizationTitleFromPlace } from '../../domain/sync';
import type { EmergencyContact, ValidationIssue } from '../../domain/types';
import { useDocumentStore } from '../../stores/useDocumentStore';
import CampDetailsEditor from '../camp/CampDetailsEditor.vue';
import CalendarDatePicker from '../controls/CalendarDatePicker.vue';
import ChilePhoneInput from '../controls/ChilePhoneInput.vue';
import RutInput from '../controls/RutInput.vue';
import SignatureField from '../controls/SignatureField.vue';
import DocumentFormShell from '../shared/DocumentFormShell.vue';
import FormActionBar from '../shared/FormActionBar.vue';
import FormSectionHeader from '../shared/FormSectionHeader.vue';

const emit = defineEmits<{
  saved: [];
}>();

const store = useDocumentStore();
const uid = useId();
const editingCamp = ref(false);

const camp = computed(() => store.bundle.camp);
const auth = computed(() => store.bundle.authorization);

const letterheadTitle = computed(
  () =>
    camp.value.tituloAutorizacion.trim() ||
    buildAuthorizationTitleFromPlace(camp.value.lugarCampamento),
);

const emissionYear = computed(() =>
  extractYearFromDate(auth.value.fechaTexto, camp.value.anio || getCurrentYearString()),
);

const emissionDayMonth = computed(
  () => formatDayMonthEs(auth.value.fechaTexto) || '____ de ________',
);

const contactMeta: ReadonlyArray<{
  index: 0 | 1;
  heading: string;
  required: boolean;
  nameField: string;
  phoneField: string;
  namePlaceholder: string;
}> = [
  {
    index: 0,
    heading: 'Contacto de urgencia 1 (principal)',
    required: true,
    nameField: 'contactoUrgencia1Nombre',
    phoneField: 'contactoUrgencia1Telefono',
    namePlaceholder: 'Nombre del contacto principal',
  },
  {
    index: 1,
    heading: 'Contacto de urgencia 2 (opcional)',
    required: false,
    nameField: 'contactoUrgencia2Nombre',
    phoneField: 'contactoUrgencia2Telefono',
    namePlaceholder: 'Nombre del segundo contacto',
  },
];

function updateContact(index: 0 | 1, field: keyof EmergencyContact, value: string): void {
  store.updateEmergencyContact(index, field, value);
}

function focusField(field: string): void {
  if (field === 'fechaInicio' || field === 'fechaTermino') {
    editingCamp.value = true;
  }

  void nextTick(() => {
    if (typeof document === 'undefined') return;
    const selector =
      field === 'firmaApoderado'
        ? '#firma-apoderado-section'
        : `[data-field="${field}"]`;
    const container = document.querySelector<HTMLElement>(selector);
    if (!container) return;

    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const focusable = container.matches('input, select, textarea, button')
      ? container
      : container.querySelector<HTMLElement>('input, select, textarea, button');
    focusable?.focus({ preventScroll: true });
  });
}

watch(
  () => store.focusRequestSeq,
  () => {
    if (store.step === 'authorization' && store.focusedIssueField) {
      focusField(store.focusedIssueField);
    }
  },
);

function handleSelectIssue(issue: ValidationIssue): void {
  store.jumpToIssue(issue);
}

function handleSubmit(): void {
  const result = store.validateStep('authorization');
  if (!result.valid) {
    if (result.issues[0]) {
      store.jumpToIssue(result.issues[0]);
    }
    return;
  }

  store.setStep('medical');
  emit('saved');
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
</script>

<template>
  <DocumentFormShell
    title="Autorización de campamento"
    description="Complete los datos del apoderado, beneficiario y contactos de urgencia. La información se sincroniza automáticamente con la Ficha Médica."
    :letterhead-title="letterheadTitle"
    :letterhead-page-code="DOCUMENT_COPY.letterhead.authorizationCode"
    :letterhead-page-detail="camp.nombreCampamento"
    :issues="store.authIssues"
    issues-heading="Complete los campos obligatorios de la Autorización antes de continuar:"
    @submit="handleSubmit"
    @select-issue="handleSelectIssue"
  >
    <template #header-actions>
      <button
        type="button"
        class="btn btn-outline-secondary w-100 w-md-auto"
        :aria-expanded="editingCamp"
        @click="editingCamp = !editingCamp"
      >
        <i class="fa-regular fa-pen-to-square fa-fw" aria-hidden="true" />
        <span>
          {{ editingCamp ? 'Ocultar datos del campamento' : 'Editar o confirmar lugar y fechas' }}
        </span>
      </button>
    </template>

    <template #before-card>
      <CampDetailsEditor
        v-if="editingCamp"
        :camp="camp"
        :start-date-error="store.getFieldIssue('fechaInicio')?.message"
        :end-date-error="store.getFieldIssue('fechaTermino')?.message"
        @update:camp="store.replaceCamp($event)"
        @close="editingCamp = false"
      />
    </template>

    <!-- Sección 1: Emisión y campamento -->
    <section aria-labelledby="auth-sec-1">
      <FormSectionHeader
        heading-id="auth-sec-1"
        number="1."
        title="Emisión y campamento"
        description="Fecha de emisión de la autorización y resumen logístico del campamento."
      />

      <div class="row g-3">
        <div class="col-12 col-sm-5 col-md-4">
          <label :for="`auth-ciudad-${uid}`" class="form-label">Ciudad</label>
          <input
            :id="`auth-ciudad-${uid}`"
            type="text"
            class="form-control"
            placeholder="Santiago"
            :value="auth.ciudad"
            @input="store.updateAuthorization('ciudad', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-12 col-sm-7 col-md-5">
          <CalendarDatePicker
            :id="`auth-fecha-${uid}`"
            label="Fecha de emisión"
            aria-label="Fecha de emisión de la autorización"
            placeholder="Seleccionar fecha"
            display-format="dayMonth"
            :model-value="auth.fechaTexto"
            @update:model-value="store.updateAuthorization('fechaTexto', $event)"
          />
        </div>

        <div class="col-12 col-md-3">
          <label :for="`auth-anio-${uid}`" class="form-label">Año</label>
          <input
            :id="`auth-anio-${uid}`"
            type="text"
            class="form-control tabular-nums auth-form__readonly"
            readonly
            :value="emissionYear"
            aria-label="Año de emisión derivado"
          />
        </div>
      </div>

      <!-- Bloque logístico del campamento (tinte sutil, cero tarjetas anidadas, 4 iconos fa-solid) -->
      <div class="ui-subtle-block mt-3">
        <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 ui-hairline-bottom pb-2 mb-3">
          <div class="auth-form__camp-status">
            <template v-if="camp.confirmado">
              <i class="fa-solid fa-check fa-fw auth-form__ok" aria-hidden="true" />
              <span class="auth-form__ok">{{ DOCUMENT_COPY.camp.confirmedNotice }}</span>
            </template>
            <span v-else>{{ DOCUMENT_COPY.camp.referentialNotice }}</span>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-3 flex-shrink-0">
            <button
              type="button"
              class="auth-form__inline-link auth-form__inline-link--primary"
              @click="store.updateCamp('confirmado', !camp.confirmado)"
            >
              {{ camp.confirmado ? 'Marcar como referencial' : 'Marcar como confirmados' }}
            </button>
            <button
              type="button"
              class="auth-form__inline-link"
              @click="editingCamp = true"
            >
              Modificar datos
            </button>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-12 col-sm-6">
            <div class="auth-form__logistics-item">
              <i class="fa-solid fa-location-dot fa-fw auth-form__logistics-icon" aria-hidden="true" />
              <div>
                <p class="auth-form__logistics-label mb-0">Lugar de encuentro</p>
                <p class="auth-form__logistics-val mb-0">
                  {{ camp.lugarEncuentro || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
              </div>
            </div>
          </div>

          <div class="col-12 col-sm-6">
            <div class="auth-form__logistics-item">
              <i class="fa-solid fa-calendar-days fa-fw auth-form__logistics-icon" aria-hidden="true" />
              <div class="tabular-nums">
                <p class="auth-form__logistics-label mb-0">
                  Inicio:
                  <span class="auth-form__logistics-val fw-normal">
                    {{ formatCampDate(camp.fechaInicio) || DOCUMENT_COPY.camp.pendingLabel }}
                  </span>
                </p>
                <p class="auth-form__logistics-label mb-0">
                  Término:
                  <span class="auth-form__logistics-val fw-normal">
                    {{ formatCampDate(camp.fechaTermino) || DOCUMENT_COPY.camp.pendingLabel }}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div class="col-12 col-sm-6">
            <div class="auth-form__logistics-item">
              <i class="fa-solid fa-tent fa-fw auth-form__logistics-icon" aria-hidden="true" />
              <div>
                <p class="auth-form__logistics-label mb-0">Lugar de campamento</p>
                <p class="auth-form__logistics-val mb-0">
                  {{ camp.lugarCampamento || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
              </div>
            </div>
          </div>

          <div class="col-12 col-sm-6">
            <div class="auth-form__logistics-item">
              <i class="fa-solid fa-clock fa-fw auth-form__logistics-icon" aria-hidden="true" />
              <div class="tabular-nums">
                <p class="auth-form__logistics-label mb-0">
                  Citación:
                  <span class="auth-form__logistics-val fw-normal">
                    {{ camp.horaCitacion || DOCUMENT_COPY.camp.pendingLabel }}
                  </span>
                </p>
                <p class="auth-form__logistics-label mb-0">
                  Regreso:
                  <span class="auth-form__logistics-val fw-normal">
                    {{ camp.horaRegreso || DOCUMENT_COPY.camp.pendingLabel }}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 2: Apoderado y beneficiario -->
    <section aria-labelledby="auth-sec-2">
      <FormSectionHeader
        heading-id="auth-sec-2"
        number="2."
        title="Apoderado y beneficiario"
        description="Identificación oficial verificada con RUT chileno (Módulo 11)."
      />

      <div class="row g-3">
        <div class="col-12 col-md-8" data-field="nombreApoderado">
          <label :for="`auth-apoderado-nombre-${uid}`" class="form-label">
            Nombre completo del apoderado<span class="required-mark" aria-hidden="true">*</span>
          </label>
          <input
            :id="`auth-apoderado-nombre-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('nombreApoderado') }"
            :aria-invalid="store.hasFieldIssue('nombreApoderado') ? 'true' : undefined"
            placeholder="Ej: Carolina Paz Morales Contreras"
            :value="auth.nombreApoderado"
            @input="store.updateAuthorization('nombreApoderado', ($event.target as HTMLInputElement).value)"
          />
          <div
            v-if="store.getFieldIssue('nombreApoderado')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('nombreApoderado')?.message }}
          </div>
        </div>

        <div class="col-12 col-md-4">
          <RutInput
            :id="`auth-apoderado-rut-${uid}`"
            label="RUT del apoderado"
            placeholder="15.432.891-2"
            field-name="rutApoderado"
            required
            :model-value="auth.rutApoderado"
            :error-message="store.getFieldIssue('rutApoderado')?.message"
            @update:model-value="store.updateAuthorization('rutApoderado', $event)"
          />
        </div>

        <div class="col-12 col-md-8" data-field="correoApoderado">
          <label :for="`auth-apoderado-correo-${uid}`" class="form-label">
            Correo electrónico del apoderado<span class="required-mark" aria-hidden="true">*</span>
          </label>
          <input
            :id="`auth-apoderado-correo-${uid}`"
            type="email"
            inputmode="email"
            autocomplete="email"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('correoApoderado') }"
            :aria-invalid="store.hasFieldIssue('correoApoderado') ? 'true' : undefined"
            placeholder="nombre@correo.cl"
            :value="auth.correoApoderado"
            @input="store.updateAuthorization('correoApoderado', ($event.target as HTMLInputElement).value)"
          />
          <div class="form-text">
            Al enviar el PDF, recibirá confirmación y copia del documento en este correo.
          </div>
          <div
            v-if="store.getFieldIssue('correoApoderado')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('correoApoderado')?.message }}
          </div>
        </div>

        <div class="col-12 col-md-5" data-field="nombreBeneficiario">
          <label :for="`auth-benef-nombre-${uid}`" class="form-label">
            Nombre completo del beneficiario<span class="required-mark" aria-hidden="true">*</span>
          </label>
          <input
            :id="`auth-benef-nombre-${uid}`"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': store.hasFieldIssue('nombreBeneficiario') }"
            :aria-invalid="store.hasFieldIssue('nombreBeneficiario') ? 'true' : undefined"
            placeholder="Ej: Sofía Antonia Riquelme Morales"
            :value="auth.nombreBeneficiario"
            @input="store.updateAuthorization('nombreBeneficiario', ($event.target as HTMLInputElement).value)"
          />
          <div
            v-if="store.getFieldIssue('nombreBeneficiario')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('nombreBeneficiario')?.message }}
          </div>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <RutInput
            :id="`auth-benef-rut-${uid}`"
            label="RUT del beneficiario"
            placeholder="24.618.305-8"
            field-name="rutBeneficiario"
            required
            :model-value="auth.rutBeneficiario"
            :error-message="store.getFieldIssue('rutBeneficiario')?.message"
            @update:model-value="store.updateAuthorization('rutBeneficiario', $event)"
          />
        </div>

        <div class="col-12 col-sm-6 col-md-4" data-field="unidadBeneficiario">
          <label :for="`auth-benef-unidad-${uid}`" class="form-label">
            Unidad<span class="required-mark" aria-hidden="true">*</span>
          </label>
          <select
            :id="`auth-benef-unidad-${uid}`"
            class="form-select"
            :class="{ 'is-invalid': store.hasFieldIssue('unidadBeneficiario') }"
            :aria-invalid="store.hasFieldIssue('unidadBeneficiario') ? 'true' : undefined"
            :value="auth.unidadBeneficiario"
            @change="store.updateAuthorization('unidadBeneficiario', ($event.target as HTMLSelectElement).value)"
          >
            <option value="">Seleccionar unidad...</option>
            <option v-for="unit in OFFICIAL_UNITS" :key="unit" :value="unit">
              {{ unit }}
            </option>
          </select>
          <div
            v-if="store.getFieldIssue('unidadBeneficiario')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('unidadBeneficiario')?.message }}
          </div>
        </div>
      </div>

      <!-- Lectura legal interpolada en vivo -->
      <div class="ui-subtle-block mt-3">
        <p class="auth-form__legal-label mb-1">Lectura previa de la autorización</p>
        <p class="auth-form__legal-preview prose-measure mb-0">
          En <strong>{{ auth.ciudad.trim() || 'Santiago' }}</strong>, a
          <strong class="tabular-nums">{{ emissionDayMonth }}</strong> del
          <strong class="tabular-nums">{{ emissionYear }}</strong>. Yo
          <strong>{{ auth.nombreApoderado.trim() || '________________________' }}</strong>, RUT
          <strong class="tabular-nums">{{ auth.rutApoderado.trim() || '____________' }}</strong>,
          correo electrónico
          <strong>{{ auth.correoApoderado.trim() || '________________________' }}</strong>,
          apoderado del beneficiario
          <strong>{{ auth.nombreBeneficiario.trim() || '________________________' }}</strong>, RUT
          <strong class="tabular-nums">{{ auth.rutBeneficiario.trim() || '____________' }}</strong>,
          de la unidad <strong>{{ auth.unidadBeneficiario.trim() || '____________' }}</strong>
          del {{ DOCUMENT_COPY.authorization.groupMembershipPhrase }}; <strong>autorizo</strong>
          para que participe del
          <strong>{{ camp.nombreCampamento.trim() || 'Campamento Grupal' }}</strong>.
        </p>
      </div>
    </section>

    <!-- Sección 3: Cláusulas y contactos de urgencia -->
    <section aria-labelledby="auth-sec-3">
      <FormSectionHeader
        heading-id="auth-sec-3"
        number="3."
        title="Cláusulas y contactos de urgencia"
      />

      <div class="auth-form__clauses prose-measure mb-4">
        <p class="mb-3">
          {{ DOCUMENT_COPY.authorization.emergencyClausePrefix }}
          <strong>{{ DOCUMENT_COPY.authorization.emergencyClauseBold }}</strong>
        </p>
        <p class="mb-0">
          {{ DOCUMENT_COPY.authorization.ceremoniesClausePrefix }}
          <strong>{{ DOCUMENT_COPY.authorization.ceremoniesClauseBold }}</strong>
          {{ DOCUMENT_COPY.authorization.ceremoniesClauseSuffix }}
        </p>
      </div>

      <p class="fw-semibold mb-3">
        {{ DOCUMENT_COPY.authorization.emergencyContactsLead }}
      </p>

      <div class="d-flex flex-column gap-3">
        <div
          v-for="meta in contactMeta"
          :key="meta.index"
          class="ui-subtle-block"
        >
          <p class="auth-form__contact-title mb-2">
            {{ meta.heading }}<span v-if="meta.required" class="required-mark" aria-hidden="true">*</span>
          </p>

          <div class="row g-2 g-md-3">
            <div class="col-12 col-md-5" :data-field="meta.nameField">
              <label :for="`contact-name-${meta.index}-${uid}`" class="form-label">
                Nombre completo<span v-if="meta.required" class="required-mark" aria-hidden="true">*</span>
              </label>
              <input
                :id="`contact-name-${meta.index}-${uid}`"
                type="text"
                class="form-control"
                :class="{ 'is-invalid': store.hasFieldIssue(meta.nameField) }"
                :aria-invalid="store.hasFieldIssue(meta.nameField) ? 'true' : undefined"
                :placeholder="meta.namePlaceholder"
                :value="auth.contactosUrgencia[meta.index].nombre"
                @input="updateContact(meta.index, 'nombre', ($event.target as HTMLInputElement).value)"
              />
              <div
                v-if="store.getFieldIssue(meta.nameField)"
                class="invalid-feedback d-block"
                role="alert"
              >
                {{ store.getFieldIssue(meta.nameField)?.message }}
              </div>
            </div>

            <div class="col-12 col-sm-6 col-md-3">
              <label :for="`contact-rel-${meta.index}-${uid}`" class="form-label">
                Parentesco
              </label>
              <input
                :id="`contact-rel-${meta.index}-${uid}`"
                type="text"
                class="form-control"
                placeholder="Ej: Madre / Padre"
                :value="auth.contactosUrgencia[meta.index].parentesco"
                @input="updateContact(meta.index, 'parentesco', ($event.target as HTMLInputElement).value)"
              />
            </div>

            <div class="col-12 col-sm-6 col-md-4">
              <ChilePhoneInput
                :id="`contact-phone-${meta.index}-${uid}`"
                label="N° telefónico"
                :aria-label="`Teléfono del contacto de urgencia ${meta.index + 1}`"
                :required="meta.required"
                :field-name="meta.phoneField"
                :model-value="auth.contactosUrgencia[meta.index].telefono"
                :error-message="store.getFieldIssue(meta.phoneField)?.message"
                @update:model-value="updateContact(meta.index, 'telefono', $event)"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 4: Firma única del apoderado -->
    <section aria-labelledby="auth-sec-4">
      <FormSectionHeader
        heading-id="auth-sec-4"
        number="4."
        title="Firma única del apoderado"
      />

      <SignatureField
        :model-value="auth.firmaApoderadoDataUrl"
        :apoderado-nombre="auth.nombreApoderado"
        :apoderado-rut="auth.rutApoderado"
        :error-message="store.getFieldIssue('firmaApoderado')?.message"
        @update:model-value="store.updateAuthorization('firmaApoderadoDataUrl', $event)"
      />
    </section>

    <template #footer>
      <FormActionBar
        primary-label="Guardar y seguir con Ficha Médica"
        primary-icon="fa-solid fa-arrow-right fa-fw"
        :save-status="store.saveStatus"
      />
    </template>
  </DocumentFormShell>
</template>

<style scoped>
.auth-form__readonly {
  background-color: var(--bg-subtle);
  color: var(--text-secondary);
}

.auth-form__camp-status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.auth-form__ok {
  color: var(--state-success);
  font-weight: 600;
}

.auth-form__inline-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--duration-fast) var(--ease-ui);
}

.auth-form__inline-link:hover {
  color: var(--text-primary);
  text-decoration: underline;
}

.auth-form__inline-link--primary {
  color: var(--brand-primary);
  font-weight: 600;
}

.auth-form__inline-link--primary:hover {
  color: var(--brand-primary-hover);
}

.auth-form__logistics-item {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
}

.auth-form__logistics-icon {
  margin-top: 0.25rem;
  color: var(--brand-primary);
  font-size: 1rem;
  flex-shrink: 0;
}

.auth-form__logistics-label {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
}

.auth-form__logistics-val {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  line-height: 1.45;
}

.auth-form__legal-label {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
}

.auth-form__legal-preview {
  font-size: var(--text-body);
  color: var(--text-primary);
  line-height: 1.6;
}

.auth-form__clauses {
  font-size: var(--text-body);
  color: var(--text-secondary);
  line-height: 1.6;
}

.auth-form__clauses strong {
  color: var(--text-primary);
}

.auth-form__contact-title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
}
</style>
