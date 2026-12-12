<script setup lang="ts">
import { computed } from 'vue';
import { DOCUMENT_COPY } from '../../domain';
import type {
  BeneficiarySummary,
  DocumentBundleV2,
  FlattenedAttachmentPage,
} from '../../domain';
import DocumentLetterhead from '../shared/DocumentLetterhead.vue';

const props = defineProps<{
  bundle: DocumentBundleV2;
  page: FlattenedAttachmentPage;
  totalPages: number;
  totalAnnexPages: number;
}>();

const m = computed(() => props.bundle.medical);
const camp = computed(() => props.bundle.camp);

const beneficiary = computed<BeneficiarySummary>(() => ({
  nombre: m.value.nombreCompleto.trim() || props.bundle.authorization.nombreBeneficiario.trim(),
  rut: m.value.rut.trim() || props.bundle.authorization.rutBeneficiario.trim(),
  unidad: m.value.unidad.trim() || undefined,
}));

const sourceBadge = computed(() => {
  if (props.page.attachment.mimeType === 'application/pdf') return 'Documento PDF adjunto';
  return props.page.attachment.source === 'scan' ? 'Documento escaneado' : 'Imagen adjunta';
});
</script>

<template>
  <article
    :aria-label="`Página ${page.globalPageNumber}: Anexo Médico ${page.annexNumber}`"
    class="letter-sheet"
  >
    <DocumentLetterhead
      variant="sheet"
      heading-tag="h2"
      title="Anexo Médico · Receta / Indicación"
      :subtitle="camp.nombreCampamento.trim()"
      :page-code="`ANEXO ${page.annexNumber}`"
      :page-detail="`Página ${page.globalPageNumber} de ${totalPages}`"
      :beneficiary-summary="beneficiary"
    />

    <div class="letter-sheet__body annex-body">
      <div class="annex-meta">
        <span class="annex-meta__name">{{ page.label }}</span>
        <span class="annex-meta__badge">{{ sourceBadge }}</span>
      </div>

      <div class="annex-frame">
        <img
          v-if="page.imageDataUrl"
          :src="page.imageDataUrl"
          :alt="`Anexo médico: ${page.label}`"
          class="annex-frame__img"
        />
        <div v-else class="annex-frame__fallback">
          <i class="fa-regular fa-file-pdf annex-frame__fallback-icon" aria-hidden="true" />
          <p class="annex-frame__fallback-title">{{ page.label }}</p>
          <p class="annex-frame__fallback-note">
            Este documento PDF se unirá automáticamente con calidad original al descargar el
            expediente completo.
          </p>
        </div>
      </div>
    </div>

    <footer class="doc-footer">
      <span class="doc-footer__org">{{ DOCUMENT_COPY.app.footerOrg }}</span>
      <span class="doc-footer__page">
        Anexo médico {{ page.annexNumber }} de {{ totalAnnexPages }} · Página {{ page.globalPageNumber }} de {{ totalPages }}
      </span>
    </footer>
  </article>
</template>

<style scoped>
.annex-body {
  padding: 16px 28px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
}

.annex-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 10px;
  background-color: #EEF1F5;
  border: 1px solid var(--doc-border);
  border-radius: 4px;
  flex-shrink: 0;
}

.annex-meta__name {
  font-family: var(--font-display);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--doc-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.annex-meta__badge {
  font-size: 9.5px;
  font-weight: 600;
  color: var(--doc-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.annex-frame {
  flex: 1 1 auto;
  min-height: 0;
  border: 1px solid var(--doc-border);
  border-radius: 4px;
  background-color: var(--doc-surface);
  padding: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.annex-frame__img {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  display: block;
}

.annex-frame__fallback {
  text-align: center;
  max-width: 420px;
  padding: 24px;
}

.annex-frame__fallback-icon {
  font-size: 42px;
  color: var(--doc-brand);
  margin-bottom: 10px;
}

.annex-frame__fallback-title {
  margin: 0 0 6px;
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 700;
  color: var(--doc-ink);
}

.annex-frame__fallback-note {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--doc-muted);
}
</style>
