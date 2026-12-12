<script setup lang="ts">
import { computed } from 'vue';
import {
  DOCUMENT_COPY,
  getTotalAttachmentPages,
  hasSignatureData,
} from '../../domain';
import type { BeneficiarySummary, DocumentBundleV2, EmergencyContact } from '../../domain';
import DocumentLetterhead from '../shared/DocumentLetterhead.vue';

const props = defineProps<{
  bundle: DocumentBundleV2;
}>();

const auth = computed(() => props.bundle.authorization);
const m = computed(() => props.bundle.medical);
const camp = computed(() => props.bundle.camp);

const attachments = computed(() => m.value.adjuntosMedicos ?? []);
const totalAttachmentPages = computed(() => getTotalAttachmentPages(attachments.value));
const totalDocumentPages = computed(() => 5 + totalAttachmentPages.value);
const visibleThumbnails = computed(() => attachments.value.slice(0, 3));
const overflowAttachmentCount = computed(() =>
  Math.max(0, attachments.value.length - visibleThumbnails.value.length),
);
const annexRangeLabel = computed(() => {
  if (totalAttachmentPages.value <= 0) return '';
  if (totalAttachmentPages.value === 1) return 'Anexo adjunto (Pág. 6)';
  return `${attachments.value.length} ${attachments.value.length === 1 ? 'anexo' : 'anexos'} (Págs. 6–${totalDocumentPages.value})`;
});

const hasSignature = computed(() => hasSignatureData(auth.value.firmaApoderadoDataUrl));

const signatureDateLabel = computed(() => {
  const { fechaFirmaDia, fechaFirmaMes, fechaFirmaAnio } = m.value;
  if (fechaFirmaDia.trim() && fechaFirmaMes.trim() && fechaFirmaAnio.trim()) {
    return `${fechaFirmaDia.trim()}/${fechaFirmaMes.trim()}/${fechaFirmaAnio.trim()}`;
  }
  return fechaFirmaAnio.trim() || 'Pendiente';
});

const beneficiary = computed<BeneficiarySummary>(() => ({
  nombre: m.value.nombreCompleto.trim() || props.bundle.authorization.nombreBeneficiario.trim(),
  rut: m.value.rut.trim() || props.bundle.authorization.rutBeneficiario.trim(),
  unidad: m.value.unidad.trim() || undefined,
}));

function parseLegacyContact(label: string, phone: string): EmergencyContact {
  const trimmed = label.trim();
  const match = trimmed.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (match) {
    return { nombre: match[1].trim(), parentesco: match[2].trim(), telefono: phone.trim() };
  }
  return { nombre: trimmed, parentesco: '', telefono: phone.trim() };
}

/**
 * Contactos homologados en 3 columnas (Nombre completo | Parentesco | Teléfono)
 * idénticos a la Página 1, con respaldo automático para datos heredados.
 */
const emergencyContacts = computed<[EmergencyContact, EmergencyContact]>(() => {
  const [a1, a2] = props.bundle.authorization.contactosUrgencia;
  const c1HasAuth = Boolean(a1.nombre.trim() || a1.parentesco.trim() || a1.telefono.trim());
  const c2HasAuth = Boolean(a2.nombre.trim() || a2.parentesco.trim() || a2.telefono.trim());

  const row1 = c1HasAuth
    ? a1
    : parseLegacyContact(m.value.emergencia1NombreParentesco, m.value.emergencia1Telefono);
  const row2 = c2HasAuth
    ? a2
    : parseLegacyContact(m.value.emergencia2NombreParentesco, m.value.emergencia2Telefono);

  return [row1, row2];
});
</script>

<template>
  <article
    aria-label="Página 5: Ficha Médica Hoja 4"
    class="letter-sheet"
  >
    <DocumentLetterhead
      variant="sheet"
      heading-tag="h2"
      :title="DOCUMENT_COPY.letterhead.medicalTitle"
      :subtitle="camp.nombreCampamento.trim()"
      :page-code="DOCUMENT_COPY.letterhead.medicalCode(4)"
      :page-detail="`Página 5 de ${totalDocumentPages}`"
      :beneficiary-summary="beneficiary"
    />

    <div class="letter-sheet__body sheet-body-closing">
      <div class="closing-main">
        <!-- Tabla homologada de 3 columnas: Contactos de Emergencia (igual a Pág. 1) -->
        <table class="doc-table closing-contacts">
          <colgroup>
            <col style="width: 45%" />
            <col style="width: 25%" />
            <col style="width: 30%" />
          </colgroup>
          <thead>
            <tr>
              <th colspan="3" class="doc-table__section">
                {{ DOCUMENT_COPY.medical.sections.emergencyContacts }}
              </th>
            </tr>
            <tr>
              <th class="doc-table__brand-head">Nombre completo</th>
              <th class="doc-table__brand-head">Parentesco</th>
              <th class="doc-table__brand-head">Teléfono</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(contact, idx) in emergencyContacts"
              :key="idx"
              class="closing-contacts__row"
            >
              <td class="doc-table__value">{{ contact.nombre }}</td>
              <td class="doc-table__value text-center">{{ contact.parentesco }}</td>
              <td class="doc-table__value text-center tabular-nums">{{ contact.telefono }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Aviso IMPORTANTE -->
        <div class="closing-important-box">
          {{ DOCUMENT_COPY.medical.notices.importantRecipe }}
        </div>

        <!-- Instrucciones de entrega y protocolo de urgencia (+ miniaturas referenciales si hay adjuntos) -->
        <div
          class="closing-instructions-box"
          :class="{ 'closing-instructions-box--with-attachments': attachments.length > 0 }"
        >
          <p class="closing-instructions-box__text">
            {{ DOCUMENT_COPY.medical.notices.deliveryInstructions }}
          </p>

          <div
            v-if="attachments.length > 0"
            class="closing-instructions-box__attachments"
            aria-label="Documentos médicos adjuntos"
          >
            <div class="closing-attachments-thumbs">
              <div
                v-for="item in visibleThumbnails"
                :key="item.id"
                class="closing-attachments-thumb"
              >
                <img
                  v-if="item.thumbnailDataUrl"
                  :src="item.thumbnailDataUrl"
                  :alt="`Referencia de ${item.name}`"
                  class="closing-attachments-thumb__img"
                />
                <span v-else class="closing-attachments-thumb__pdf">PDF</span>
              </div>
              <div
                v-if="overflowAttachmentCount > 0"
                class="closing-attachments-thumb closing-attachments-thumb--more"
              >
                +{{ overflowAttachmentCount }}
              </div>
            </div>
            <p class="closing-attachments-caption tabular-nums">{{ annexRangeLabel }}</p>
          </div>
        </div>

        <!-- Declaración de fidelidad -->
        <div class="closing-declaration">
          <div class="closing-declaration__box" aria-hidden="true">
            {{ m.declaracionFidelidad ? 'X' : '' }}
          </div>
          <p class="closing-declaration__text">
            {{ DOCUMENT_COPY.medical.notices.fidelityDeclaration }}
          </p>
        </div>
      </div>

      <!-- Validación mediante firma única del apoderado (sin firma de Dirigente/Guiadora) -->
      <section class="closing-validation-box" aria-label="Validación mediante firma única">
        <div class="closing-validation-box__copy">
          <p class="closing-validation-box__title">
            {{ DOCUMENT_COPY.medical.notices.singleSignatureHeading }}
          </p>
          <p class="closing-validation-box__body">
            {{ DOCUMENT_COPY.medical.notices.singleSignatureBody }}
          </p>
          <div class="closing-validation-box__meta tabular-nums">
            <p v-if="m.apoderadoFirmaNombreRut.trim()" class="closing-validation-box__meta-line">
              <strong>Apoderado/a:</strong> {{ m.apoderadoFirmaNombreRut.trim() }}
            </p>
            <p class="closing-validation-box__meta-line">
              <strong>Fecha:</strong> {{ signatureDateLabel }}
            </p>
          </div>
        </div>

        <div class="closing-signature-box">
          <img
            v-if="hasSignature"
            :src="auth.firmaApoderadoDataUrl"
            alt="Firma única del apoderado"
            referrerpolicy="no-referrer"
            class="closing-signature-box__img"
          />
          <span v-else class="closing-signature-box__empty">Firma pendiente</span>
        </div>
      </section>
    </div>

    <footer class="doc-footer">
      <span class="doc-footer__org">{{ DOCUMENT_COPY.app.footerOrg }}</span>
      <span class="doc-footer__page">{{ DOCUMENT_COPY.letterhead.medicalPageFooter(4) }}</span>
    </footer>
  </article>
</template>

<style scoped>
.sheet-body-closing {
  padding: 24px 32px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
}

.closing-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.closing-contacts {
  font-size: 10.8px;
}

.closing-contacts__row td {
  height: 32px;
  padding: 6px 8px;
}

.closing-important-box {
  background-color: var(--doc-table-head);
  border: 1px solid var(--doc-table-border);
  padding: 16px 22px;
  text-align: center;
  font-weight: 700;
  font-size: 11px;
  line-height: 1.5;
  color: var(--doc-ink);
}

.closing-instructions-box {
  background-color: var(--doc-surface);
  border: 1px solid var(--doc-table-border);
  padding: 18px 22px;
  text-align: center;
  font-weight: 600;
  font-size: 11px;
  line-height: 1.58;
  color: var(--doc-ink);
}

.closing-instructions-box__text {
  margin: 0;
}

.closing-instructions-box--with-attachments {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  text-align: left;
  padding: 14px 18px;
}

.closing-instructions-box--with-attachments .closing-instructions-box__text {
  flex: 1 1 auto;
  min-width: 0;
}

.closing-instructions-box__attachments {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding-left: 14px;
  border-left: 1px solid var(--doc-border);
}

.closing-attachments-thumbs {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.closing-attachments-thumb {
  width: 48px;
  height: 62px;
  border: 1px solid var(--doc-border);
  border-radius: 4px;
  background-color: #F4F6F9;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.closing-attachments-thumb__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.closing-attachments-thumb__pdf {
  font-family: var(--font-display);
  font-size: 10px;
  font-weight: 700;
  color: var(--doc-brand);
}

.closing-attachments-thumb--more {
  background-color: #EEF1F5;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 700;
  color: var(--doc-ink);
}

.closing-attachments-caption {
  margin: 0;
  font-size: 9px;
  font-weight: 700;
  color: var(--doc-muted);
  text-align: center;
  white-space: nowrap;
}

.closing-declaration {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-top: 6px;
}

.closing-declaration__box {
  width: 58px;
  height: 28px;
  border: 1px solid var(--doc-table-border);
  background-color: var(--doc-surface);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 13px;
  color: var(--doc-ink);
  flex-shrink: 0;
}

.closing-declaration__text {
  margin: 0;
  font-weight: 700;
  font-size: 11px;
  line-height: 1.45;
  color: var(--doc-ink);
}

.closing-validation-box {
  border: 1px solid var(--doc-border);
  border-radius: var(--radius-md);
  background-color: #EEF1F5;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.closing-validation-box__copy {
  flex: 1 1 auto;
  min-width: 0;
}

.closing-validation-box__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--doc-ink);
}

.closing-validation-box__body {
  margin: 5px 0 0;
  font-size: 10.5px;
  line-height: 1.48;
  color: var(--doc-muted);
}

.closing-validation-box__meta {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.closing-validation-box__meta-line {
  margin: 0;
  font-size: 10.6px;
  line-height: 1.4;
  color: var(--doc-ink);
}

.closing-signature-box {
  width: 174px;
  height: 68px;
  flex-shrink: 0;
  border: 1px solid var(--doc-border);
  border-radius: var(--radius-sm);
  background-color: var(--doc-surface);
  padding: 6px 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.closing-signature-box__img {
  max-width: 100%;
  max-height: 54px;
  object-fit: contain;
  display: block;
}

.closing-signature-box__empty {
  font-size: 10px;
  color: var(--doc-muted);
}
</style>
