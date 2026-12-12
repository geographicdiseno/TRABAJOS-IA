<script setup lang="ts">
import { computed } from 'vue';
import {
  DOCUMENT_COPY,
  buildAuthorizationTitleFromPlace,
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
  getCurrentYearString,
  hasSignatureData,
} from '../../domain';
import type { DocumentBundleV2 } from '../../domain';
import DocumentLetterhead from '../shared/DocumentLetterhead.vue';

const props = defineProps<{
  bundle: DocumentBundleV2;
}>();

const camp = computed(() => props.bundle.camp);
const auth = computed(() => props.bundle.authorization);

const headerTitle = computed(
  () =>
    camp.value.tituloAutorizacion.trim() ||
    buildAuthorizationTitleFromPlace(camp.value.lugarCampamento),
);

const headerSubtitle = computed(() => {
  const name = camp.value.nombreCampamento.trim();
  if (!name || name.toLowerCase() === headerTitle.value.toLowerCase()) return '';
  return name;
});

const emissionDayMonth = computed(() => formatDayMonthEs(auth.value.fechaTexto).trim());
const emissionYear = computed(() =>
  extractYearFromDate(auth.value.fechaTexto, camp.value.anio.trim() || getCurrentYearString()),
);

const campNameDisplay = computed(
  () => camp.value.nombreCampamento.trim() || `Campamento de Invierno Grupal ${emissionYear.value}`,
);

const hasSignature = computed(() => hasSignatureData(auth.value.firmaApoderadoDataUrl));
</script>

<template>
  <article
    aria-label="Página 1: Autorización de Campamento"
    class="letter-sheet"
  >
    <DocumentLetterhead
      variant="sheet"
      heading-tag="h2"
      :title="headerTitle"
      :subtitle="headerSubtitle"
      :page-code="DOCUMENT_COPY.letterhead.authorizationCode"
      page-detail="Página 1 de 5"
    />

    <div class="letter-sheet__body letter-sheet__body--auth">
      <div class="auth-flow">
        <!-- Fecha y lugar de emisión -->
        <p class="auth-paragraph">
          En
          <strong>{{ auth.ciudad.trim() || 'Santiago' }}</strong>,
          a
          <span v-if="emissionDayMonth" class="auth-inline-value">{{ emissionDayMonth }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(28) }}</span>
          del
          <span class="tabular-nums">{{ emissionYear }}</span>.
        </p>

        <!-- Párrafo principal de autorización -->
        <p class="auth-paragraph auth-paragraph--justify">
          Yo
          <span v-if="auth.nombreApoderado.trim()" class="auth-inline-value">{{
            auth.nombreApoderado.trim()
          }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(38) }}</span>,
          RUT:
          <span v-if="auth.rutApoderado.trim()" class="auth-inline-value tabular-nums">{{
            auth.rutApoderado.trim()
          }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(18) }}</span>,
          correo electrónico:
          <span v-if="auth.correoApoderado.trim()" class="auth-inline-value">{{
            auth.correoApoderado.trim()
          }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(28) }}</span>,
          Apoderado del Beneficiario
          <span v-if="auth.nombreBeneficiario.trim()" class="auth-inline-value">{{
            auth.nombreBeneficiario.trim()
          }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(36) }}</span>,
          RUT:
          <span v-if="auth.rutBeneficiario.trim()" class="auth-inline-value tabular-nums">{{
            auth.rutBeneficiario.trim()
          }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(18) }}</span>,
          de la unidad
          <span v-if="auth.unidadBeneficiario.trim()" class="auth-inline-value">{{
            auth.unidadBeneficiario.trim()
          }}</span>
          <span v-else class="auth-inline-blank" aria-hidden="true">{{ '.'.repeat(14) }}</span>
          del {{ DOCUMENT_COPY.authorization.groupMembershipPhrase }};
          <strong>autorizo</strong> para que participe del
          <strong>{{ campNameDisplay }}</strong>.
        </p>

        <!-- Bloque logístico 2x2 del campamento -->
        <section class="auth-camp-box" aria-label="Datos logísticos del campamento">
          <div class="auth-camp-grid">
            <div class="auth-camp-item">
              <i class="fa-solid fa-location-dot fa-fw auth-camp-icon" aria-hidden="true" />
              <div>
                <p class="auth-camp-label">Lugar de encuentro</p>
                <p class="auth-camp-value">
                  {{ camp.lugarEncuentro.trim() || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
              </div>
            </div>

            <div class="auth-camp-item">
              <i class="fa-solid fa-calendar-days fa-fw auth-camp-icon" aria-hidden="true" />
              <div class="tabular-nums">
                <p class="auth-camp-value">
                  <span class="auth-camp-label">Inicio:</span>
                  {{ formatCampDate(camp.fechaInicio) || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
                <p class="auth-camp-value">
                  <span class="auth-camp-label">Término:</span>
                  {{ formatCampDate(camp.fechaTermino) || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
              </div>
            </div>

            <div class="auth-camp-item">
              <i class="fa-solid fa-tent fa-fw auth-camp-icon" aria-hidden="true" />
              <div>
                <p class="auth-camp-label">Lugar de campamento</p>
                <p class="auth-camp-value">
                  {{ camp.lugarCampamento.trim() || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
              </div>
            </div>

            <div class="auth-camp-item">
              <i class="fa-solid fa-clock fa-fw auth-camp-icon" aria-hidden="true" />
              <div class="tabular-nums">
                <p class="auth-camp-value">
                  <span class="auth-camp-label">Citación:</span>
                  {{ camp.horaCitacion.trim() || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
                <p class="auth-camp-value">
                  <span class="auth-camp-label">Regreso:</span>
                  {{ camp.horaRegreso.trim() || DOCUMENT_COPY.camp.pendingLabel }}
                </p>
              </div>
            </div>
          </div>

          <p v-if="!camp.confirmado" class="auth-camp-note">
            {{ DOCUMENT_COPY.camp.referentialNotice }}
          </p>
        </section>

        <!-- Cláusula de urgencia médica y validez de Ficha Médica -->
        <p class="auth-paragraph auth-paragraph--justify">
          {{ DOCUMENT_COPY.authorization.emergencyClausePrefix }}
          <strong>{{ DOCUMENT_COPY.authorization.emergencyClauseBold }}</strong>
        </p>

        <!-- Cláusula de ceremonias y tradiciones -->
        <p class="auth-paragraph auth-paragraph--justify">
          {{ DOCUMENT_COPY.authorization.ceremoniesClausePrefix }}
          <strong>{{ DOCUMENT_COPY.authorization.ceremoniesClauseBold }}</strong>
          {{ DOCUMENT_COPY.authorization.ceremoniesClauseSuffix }}
        </p>

        <!-- Tabla homologada de 3 columnas: Contactos de Urgencia -->
        <div class="auth-contacts">
          <p class="auth-contacts__lead">
            {{ DOCUMENT_COPY.authorization.emergencyContactsLead }}
          </p>
          <table class="doc-table auth-contacts__table">
            <colgroup>
              <col style="width: 45%" />
              <col style="width: 25%" />
              <col style="width: 30%" />
            </colgroup>
            <thead>
              <tr>
                <th class="doc-table__brand-head">Nombre completo</th>
                <th class="doc-table__brand-head">Parentesco</th>
                <th class="doc-table__brand-head">Teléfono</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(contact, idx) in auth.contactosUrgencia"
                :key="idx"
                class="auth-contacts__row"
              >
                <td class="doc-table__value">{{ contact.nombre }}</td>
                <td class="doc-table__value text-center">{{ contact.parentesco }}</td>
                <td class="doc-table__value text-center tabular-nums">{{ contact.telefono }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Firma única del apoderado -->
      <div class="auth-signature">
        <div class="auth-signature__canvas">
          <img
            v-if="hasSignature"
            :src="auth.firmaApoderadoDataUrl"
            alt="Firma del apoderado"
            referrerpolicy="no-referrer"
            class="auth-signature__image"
          />
        </div>
        <div class="auth-signature__rule" />
        <p class="auth-signature__label">{{ DOCUMENT_COPY.authorization.signatureLabel }}</p>
        <p class="auth-signature__scope">{{ DOCUMENT_COPY.authorization.signatureScopeNote }}</p>
        <p v-if="auth.nombreApoderado.trim()" class="auth-signature__identity tabular-nums">
          {{ auth.nombreApoderado.trim() }}
          <template v-if="auth.rutApoderado.trim()">
            · RUT {{ auth.rutApoderado.trim() }}
          </template>
        </p>
      </div>
    </div>

    <footer class="doc-footer">
      <span class="doc-footer__org">{{ DOCUMENT_COPY.app.footerOrg }}</span>
      <span class="doc-footer__page">{{ DOCUMENT_COPY.letterhead.authorizationPageFooter }}</span>
    </footer>
  </article>
</template>

<style scoped>
.auth-flow {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.auth-paragraph {
  margin: 0;
  font-size: 12px;
  line-height: 1.58;
  color: var(--doc-ink);
}

.auth-paragraph--justify {
  text-align: justify;
}

.auth-inline-value {
  font-weight: 600;
  color: var(--doc-ink);
  border-bottom: 1px dotted var(--doc-muted);
  padding: 0 3px;
}

.auth-inline-blank {
  color: var(--doc-muted);
  letter-spacing: -0.02em;
  user-select: none;
}

.auth-camp-box {
  background-color: #EEF1F5;
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  padding: 11px 14px;
}

.auth-camp-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 20px;
}

.auth-camp-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.auth-camp-icon {
  color: var(--doc-brand);
  font-size: 13px;
  margin-top: 2px;
  flex-shrink: 0;
}

.auth-camp-label {
  margin: 0;
  font-weight: 600;
  font-size: 11px;
  line-height: 1.35;
  color: var(--doc-ink);
}

.auth-camp-value {
  margin: 0;
  font-size: 11px;
  line-height: 1.38;
  color: var(--doc-ink);
}

.auth-camp-note {
  margin: 8px 0 0;
  padding-top: 7px;
  border-top: 1px solid var(--border-subtle);
  font-size: 9.8px;
  line-height: 1.35;
  color: var(--doc-muted);
}

.auth-contacts {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.auth-contacts__lead {
  margin: 0;
  font-size: 11.8px;
  font-weight: 600;
  color: var(--doc-ink);
}

.auth-contacts__table {
  font-size: 11px;
}

.auth-contacts__row td {
  height: 30px;
  padding: 5px 8px;
}

.auth-signature {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-top: 12px;
}

.auth-signature__canvas {
  height: 54px;
  width: 230px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  margin-bottom: 4px;
}

.auth-signature__image {
  max-height: 54px;
  max-width: 215px;
  object-fit: contain;
}

.auth-signature__rule {
  width: 220px;
  border-bottom: 1px solid var(--doc-ink);
  margin-bottom: 5px;
}

.auth-signature__label {
  margin: 0;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--doc-ink);
}

.auth-signature__scope {
  margin: 2px 0 0;
  font-size: 9.5px;
  color: var(--doc-muted);
}

.auth-signature__identity {
  margin: 2px 0 0;
  font-size: 10.2px;
  color: var(--doc-ink);
  font-weight: 500;
}
</style>
