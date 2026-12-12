<script setup lang="ts">
import { computed, useId } from 'vue';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import { hasSignatureData } from '../../domain/signatureProcessor';
import { useDocumentStore } from '../../stores/useDocumentStore';
import MedicalAttachmentsField from '../controls/MedicalAttachmentsField.vue';
import FormSectionHeader from '../shared/FormSectionHeader.vue';

const store = useDocumentStore();
const uid = useId();

const auth = computed(() => store.bundle.authorization);
const medical = computed(() => store.bundle.medical);

const hasSignature = computed(() =>
  hasSignatureData(auth.value.firmaApoderadoDataUrl),
);

const signatureDateLabel = computed(() => {
  const { fechaFirmaDia, fechaFirmaMes, fechaFirmaAnio } = medical.value;
  if (fechaFirmaDia && fechaFirmaMes && fechaFirmaAnio) {
    return `${fechaFirmaDia}/${fechaFirmaMes}/${fechaFirmaAnio}`;
  }
  return fechaFirmaAnio || 'Pendiente';
});

const syncedContacts = computed(() => [
  {
    label: 'Contacto principal',
    nameRel: medical.value.emergencia1NombreParentesco.trim(),
    phone: medical.value.emergencia1Telefono.trim(),
  },
  {
    label: 'Segundo contacto',
    nameRel: medical.value.emergencia2NombreParentesco.trim(),
    phone: medical.value.emergencia2Telefono.trim(),
  },
]);
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <!-- Sección 4.1: Contactos de emergencia sincronizados -->
    <section aria-labelledby="med-sec-4-1">
      <FormSectionHeader
        heading-id="med-sec-4-1"
        number="4.1"
        title="Contactos de emergencia sincronizados"
        description="Se copian automáticamente desde la Autorización y aparecerán en la Hoja 4 de la Ficha Médica."
      >
        <template #meta>
          <button
            type="button"
            class="sheet4__inline-link"
            @click="store.setStep('authorization')"
          >
            <i class="fa-regular fa-pen-to-square fa-fw" aria-hidden="true" />
            <span>Editar en Autorización</span>
          </button>
        </template>
      </FormSectionHeader>

      <div class="ui-subtle-block">
        <div class="row g-3">
          <div
            v-for="contact in syncedContacts"
            :key="contact.label"
            class="col-12 col-md-6"
          >
            <p class="sheet4__contact-label mb-1">{{ contact.label }}</p>
            <p class="sheet4__contact-name mb-0">
              {{ contact.nameRel || 'Sin completar en Autorización' }}
            </p>
            <p class="sheet4__contact-phone tabular-nums mb-0">
              {{ contact.phone || 'Teléfono pendiente' }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 4.2: Avisos y recomendaciones médicas -->
    <section aria-labelledby="med-sec-4-2">
      <FormSectionHeader
        heading-id="med-sec-4-2"
        number="4.2"
        title="Avisos y recomendaciones médicas"
      />

      <div class="d-flex flex-column gap-3">
        <div class="ui-alert-warning p-3 d-flex align-items-start gap-2">
          <i class="fa-solid fa-circle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
          <p class="mb-0 fw-semibold text-ui-body">
            {{ DOCUMENT_COPY.medical.notices.importantRecipe }}
          </p>
        </div>

        <div class="ui-subtle-block">
          <div class="row g-3 align-items-start">
            <div class="col-12 col-lg-7">
              <p class="sheet4__delivery mb-0">
                {{ DOCUMENT_COPY.medical.notices.deliveryInstructions }}
              </p>
            </div>
            <div class="col-12 col-lg-5 sheet4__attachments-col">
              <MedicalAttachmentsField
                :attachments="medical.adjuntosMedicos"
                @confirm="store.addMedicalAttachments"
                @remove="store.removeMedicalAttachment"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Sección 4.3: Declaración de fidelidad y validación mediante firma única -->
    <section aria-labelledby="med-sec-4-3">
      <FormSectionHeader
        heading-id="med-sec-4-3"
        number="4.3"
        title="Declaración de fidelidad y firma única"
      />

      <div class="d-flex flex-column gap-3">
        <!-- Casilla obligatoria de declaración -->
        <div data-field="declaracionFidelidad">
          <label
            :for="`med-declaracion-${uid}`"
            class="sheet4__declaration"
            :class="{
              'is-invalid': store.hasFieldIssue('declaracionFidelidad'),
              'is-checked': medical.declaracionFidelidad,
            }"
          >
            <input
              :id="`med-declaracion-${uid}`"
              type="checkbox"
              class="form-check-input mt-1 flex-shrink-0"
              :checked="medical.declaracionFidelidad"
              :aria-invalid="store.hasFieldIssue('declaracionFidelidad') ? 'true' : undefined"
              @change="
                store.updateMedical(
                  'declaracionFidelidad',
                  ($event.target as HTMLInputElement).checked,
                )
              "
            />
            <span class="sheet4__declaration-text">
              {{ DOCUMENT_COPY.medical.notices.fidelityDeclaration
              }}<span class="required-mark" aria-hidden="true">*</span>
            </span>
          </label>

          <div
            v-if="store.getFieldIssue('declaracionFidelidad')"
            class="invalid-feedback d-block"
            role="alert"
          >
            {{ store.getFieldIssue('declaracionFidelidad')?.message }}
          </div>
        </div>

        <!-- Estado de la Firma Única del Apoderado (sin firma de Dirigente/Guiadora) -->
        <div
          v-if="hasSignature"
          class="ui-alert-success p-3"
        >
          <div class="row g-3 align-items-center">
            <div class="col-12 col-md-8">
              <p class="fw-semibold mb-1 d-flex align-items-center gap-2">
                <i class="fa-solid fa-check fa-fw" aria-hidden="true" />
                <span>Firma única del apoderado registrada</span>
              </p>
              <p class="text-ui-sm mb-1 tabular-nums">
                <strong>Apoderado:</strong>
                {{ medical.apoderadoFirmaNombreRut || 'Pendiente de identificación' }}
              </p>
              <p class="text-ui-sm mb-0 tabular-nums">
                <strong>Fecha sincronizada:</strong> {{ signatureDateLabel }}
              </p>
            </div>
            <div class="col-12 col-md-4 text-md-end">
              <div class="sheet4__sig-thumb">
                <img
                  :src="auth.firmaApoderadoDataUrl"
                  alt="Miniatura de la firma única del apoderado"
                  class="sheet4__sig-img"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          v-else
          class="ui-alert-warning p-3"
        >
          <div class="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
            <div class="d-flex align-items-start gap-2">
              <i class="fa-solid fa-circle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
              <div>
                <p class="fw-semibold mb-1">Firma única del apoderado pendiente</p>
                <p class="text-ui-sm mb-0">
                  Debe registrar la firma del apoderado en la Autorización para poder exportar el
                  expediente completo en PDF.
                </p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-primary btn-sm flex-shrink-0"
              @click="store.signalSignatureBlocked()"
            >
              <i class="fa-solid fa-signature fa-fw" aria-hidden="true" />
              <span>Ir a firmar</span>
            </button>
          </div>
        </div>

        <p class="sheet4__note prose-measure mb-0">
          {{ DOCUMENT_COPY.medical.notices.singleSignatureFormNote }}
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sheet4__inline-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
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

.sheet4__inline-link:hover {
  color: var(--brand-primary-hover);
  text-decoration: underline;
}

.sheet4__contact-label {
  font-size: var(--text-sm);
  color: var(--text-muted);
  font-weight: 500;
}

.sheet4__contact-name {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-primary);
}

.sheet4__contact-phone {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.sheet4__delivery {
  font-size: var(--text-body);
  color: var(--text-secondary);
  line-height: 1.6;
}

@media (min-width: 992px) {
  .sheet4__attachments-col {
    border-left: 1px solid var(--border-subtle);
    padding-left: 1.25rem;
  }
}

.sheet4__declaration {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1rem 1.125rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-ui),
    background-color var(--duration-fast) var(--ease-ui);
}

.sheet4__declaration:hover {
  background-color: var(--bg-subtle);
}

.sheet4__declaration.is-checked {
  border-color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
}

.sheet4__declaration.is-invalid {
  border-color: var(--state-danger);
  background-color: var(--state-danger-bg);
}

.sheet4__declaration-text {
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.5;
}

.sheet4__sig-thumb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.75rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.sheet4__sig-img {
  max-height: 52px;
  max-width: 160px;
  object-fit: contain;
}

.sheet4__note {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  line-height: 1.5;
}
</style>
