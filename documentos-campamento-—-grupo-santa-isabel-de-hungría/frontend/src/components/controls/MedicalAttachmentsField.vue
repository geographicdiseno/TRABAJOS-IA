<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import {
  ALLOWED_ATTACHMENT_ACCEPT,
  getAttachmentPageCount,
  getTotalAttachmentPages,
  processAttachmentFile,
  processImageDataUrlToAttachment,
} from '../../domain/attachmentProcessor';
import type { MedicalAttachment } from '../../domain/types';

const props = defineProps<{
  attachments: readonly MedicalAttachment[];
}>();

const emit = defineEmits<{
  confirm: [items: MedicalAttachment[]];
  remove: [attachmentId: string];
}>();

type StagingMode = 'idle' | 'scan' | 'upload';

const uploadInputRef = ref<HTMLInputElement | null>(null);
const scanFallbackInputRef = ref<HTMLInputElement | null>(null);
const videoRef = ref<HTMLVideoElement | null>(null);

const stagingMode = ref<StagingMode>('idle');
const stagedItems = ref<MedicalAttachment[]>([]);
const processing = ref(false);
const errorMessage = ref<string | null>(null);

// Estado de cámara en vivo para modo escaneo
const cameraActive = ref(false);
const cameraStarting = ref(false);
const cameraUnavailableReason = ref<string | null>(null);
let mediaStream: MediaStream | null = null;

// Modal de vista rápida de un adjunto
const previewItem = ref<MedicalAttachment | null>(null);

const totalAttachedPages = computed(() => getTotalAttachmentPages(props.attachments));
const stagedPageCount = computed(() => getTotalAttachmentPages(stagedItems.value));

function stopCameraStream(): void {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  if (videoRef.value) {
    videoRef.value.srcObject = null;
  }
  cameraActive.value = false;
  cameraStarting.value = false;
}

onBeforeUnmount(() => {
  stopCameraStream();
});

async function startCamera(): Promise<void> {
  cameraUnavailableReason.value = null;
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    cameraUnavailableReason.value =
      'Este navegador no permite cámara directa aquí. Usa el botón "Tomar foto / elegir imagen" para escanear hojas.';
    return;
  }

  cameraStarting.value = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1600 },
        height: { ideal: 1200 },
      },
      audio: false,
    });
    mediaStream = stream;
    cameraActive.value = true;
    await nextTick();
    if (videoRef.value) {
      videoRef.value.srcObject = stream;
      await videoRef.value.play().catch(() => {
        // Algunos navegadores bloquean autoplay sin gesto adicional
      });
    }
  } catch {
    cameraUnavailableReason.value =
      'No se pudo abrir la cámara directamente (permiso denegado o sin cámara). Puedes usar "Tomar foto / elegir imagen".';
    stopCameraStream();
  } finally {
    cameraStarting.value = false;
  }
}

async function openScanMode(): Promise<void> {
  errorMessage.value = null;
  stagingMode.value = 'scan';
  await startCamera();
}

function triggerUploadPicker(): void {
  errorMessage.value = null;
  uploadInputRef.value?.click();
}

function triggerScanFallbackPicker(): void {
  errorMessage.value = null;
  scanFallbackInputRef.value?.click();
}

async function captureCameraFrame(): Promise<void> {
  const video = videoRef.value;
  if (!video || !cameraActive.value) return;
  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 960;

  processing.value = true;
  errorMessage.value = null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No fue posible capturar la imagen de la cámara.');
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const scanNumber = props.attachments.length + stagedItems.value.length + 1;
    const item = await processImageDataUrlToAttachment(dataUrl, {
      name: `Documento escaneado ${scanNumber}.jpg`,
      mimeType: 'image/jpeg',
      source: 'scan',
    });
    stagedItems.value = [...stagedItems.value, item];
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : 'No se pudo capturar la imagen escaneada.';
  } finally {
    processing.value = false;
  }
}

async function handleFilesSelected(
  event: Event,
  source: 'scan' | 'upload',
): Promise<void> {
  const input = event.target as HTMLInputElement;
  const files = input.files ? Array.from(input.files) : [];
  input.value = '';
  if (files.length === 0) return;

  processing.value = true;
  errorMessage.value = null;
  if (stagingMode.value === 'idle') {
    stagingMode.value = source;
  }

  const collected: MedicalAttachment[] = [];
  const errors: string[] = [];

  for (const file of files) {
    try {
      const processed = await processAttachmentFile(file, source);
      collected.push(processed);
    } catch (err) {
      errors.push(
        err instanceof Error ? err.message : `Error al procesar "${file.name}".`,
      );
    }
  }

  if (collected.length > 0) {
    stagedItems.value = [...stagedItems.value, ...collected];
  }
  if (errors.length > 0) {
    errorMessage.value = errors.join(' ');
  }
  if (stagedItems.value.length === 0 && stagingMode.value === 'upload') {
    stagingMode.value = 'idle';
  }

  processing.value = false;
}

function removeStagedItem(id: string): void {
  stagedItems.value = stagedItems.value.filter((item) => item.id !== id);
  if (stagedItems.value.length === 0 && stagingMode.value === 'upload') {
    stagingMode.value = 'idle';
  }
}

function cancelStaging(): void {
  stopCameraStream();
  stagedItems.value = [];
  stagingMode.value = 'idle';
  errorMessage.value = null;
  cameraUnavailableReason.value = null;
}

function confirmStaging(): void {
  if (stagedItems.value.length === 0) return;
  const confirmed = [...stagedItems.value];
  stopCameraStream();
  stagedItems.value = [];
  stagingMode.value = 'idle';
  errorMessage.value = null;
  cameraUnavailableReason.value = null;
  emit('confirm', confirmed);
}

function formatBadge(item: MedicalAttachment): string {
  if (item.mimeType === 'application/pdf') {
    const pages = getAttachmentPageCount(item);
    return pages > 1 ? `PDF · ${pages} págs.` : 'PDF';
  }
  return item.source === 'scan' ? 'Escaneo' : item.mimeType === 'image/png' ? 'PNG' : 'JPG';
}
</script>

<template>
  <div class="med-attach">
    <div class="med-attach__header">
      <div>
        <p class="med-attach__title mb-0">Recetas o indicaciones adjuntas</p>
        <p class="med-attach__subtitle mb-0">
          Opcional · JPG, PNG o PDF (se agregan al final del expediente).
        </p>
      </div>
      <span v-if="attachments.length > 0" class="med-attach__counter tabular-nums">
        {{ attachments.length }} {{ attachments.length === 1 ? 'doc.' : 'docs.' }} ·
        {{ totalAttachedPages }} {{ totalAttachedPages === 1 ? 'pág.' : 'págs.' }}
      </span>
    </div>

    <!-- Botones principales de captura / subida -->
    <div class="med-attach__actions">
      <button
        type="button"
        class="btn btn-outline-secondary btn-sm med-attach__btn"
        :disabled="processing"
        @click="openScanMode"
      >
        <i class="fa-solid fa-camera fa-fw" aria-hidden="true" />
        <span>Escanear</span>
      </button>

      <button
        type="button"
        class="btn btn-outline-secondary btn-sm med-attach__btn"
        :disabled="processing"
        @click="triggerUploadPicker"
      >
        <i class="fa-solid fa-file-arrow-up fa-fw" aria-hidden="true" />
        <span>Subir archivos</span>
      </button>
    </div>

    <!-- Inputs ocultos -->
    <input
      ref="uploadInputRef"
      type="file"
      class="d-none"
      :accept="ALLOWED_ATTACHMENT_ACCEPT"
      multiple
      aria-label="Seleccionar archivos JPG, PNG o PDF"
      @change="handleFilesSelected($event, 'upload')"
    />
    <input
      ref="scanFallbackInputRef"
      type="file"
      class="d-none"
      accept="image/jpeg,image/png,.jpg,.jpeg,.png"
      capture="environment"
      multiple
      aria-label="Tomar foto o seleccionar imagen escaneada"
      @change="handleFilesSelected($event, 'scan')"
    />

    <!-- Mensaje de error -->
    <div v-if="errorMessage" class="med-attach__error" role="alert">
      <i class="fa-solid fa-circle-exclamation fa-fw flex-shrink-0" aria-hidden="true" />
      <span>{{ errorMessage }}</span>
    </div>

    <!-- Estado procesando -->
    <div v-if="processing" class="med-attach__loading" aria-live="polite">
      <span class="spinner-border spinner-border-sm" aria-hidden="true" />
      <span>Procesando documento(s)...</span>
    </div>

    <!-- Bandeja de confirmación (escaneo continuo o archivos por confirmar) -->
    <div v-if="stagingMode !== 'idle'" class="med-attach__staging">
      <div class="med-attach__staging-head">
        <span class="med-attach__staging-title">
          <i
            :class="
              stagingMode === 'scan'
                ? 'fa-solid fa-camera fa-fw'
                : 'fa-solid fa-list-check fa-fw'
            "
            aria-hidden="true"
          />
          {{
            stagingMode === 'scan'
              ? 'Escaneo de documentos (puedes capturar varias hojas)'
              : 'Confirmar archivos a adjuntar'
          }}
        </span>
        <button
          type="button"
          class="med-attach__icon-close"
          aria-label="Cancelar adjuntos pendientes"
          @click="cancelStaging"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <!-- Visor de cámara en modo escaneo -->
      <div v-if="stagingMode === 'scan'" class="med-attach__scanner">
        <div v-if="cameraActive" class="med-attach__camera-frame">
          <video
            ref="videoRef"
            class="med-attach__video"
            autoplay
            playsinline
            muted
          />
          <div class="med-attach__camera-bar">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="processing"
              @click="captureCameraFrame"
            >
              <i class="fa-solid fa-aperture fa-fw" aria-hidden="true" />
              <span>Capturar hoja</span>
            </button>
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm"
              :disabled="processing"
              @click="triggerScanFallbackPicker"
            >
              <i class="fa-solid fa-image fa-fw" aria-hidden="true" />
              <span>Desde cámara nativa</span>
            </button>
          </div>
        </div>

        <div v-else class="med-attach__camera-fallback">
          <p v-if="cameraStarting" class="mb-2 text-ui-sm">Activando cámara...</p>
          <p v-else-if="cameraUnavailableReason" class="mb-2 text-ui-sm">
            {{ cameraUnavailableReason }}
          </p>
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm"
            :disabled="processing"
            @click="triggerScanFallbackPicker"
          >
            <i class="fa-solid fa-camera fa-fw" aria-hidden="true" />
            <span>Tomar foto / elegir imagen</span>
          </button>
        </div>
      </div>

      <!-- Lista de pendientes por confirmar -->
      <div v-if="stagedItems.length > 0" class="med-attach__staged-list">
        <div
          v-for="item in stagedItems"
          :key="item.id"
          class="med-attach__staged-row"
        >
          <div class="med-attach__mini-thumb">
            <img
              v-if="item.thumbnailDataUrl"
              :src="item.thumbnailDataUrl"
              :alt="`Miniatura de ${item.name}`"
              class="med-attach__mini-img"
            />
            <i
              v-else
              class="fa-regular fa-file-pdf med-attach__pdf-fallback"
              aria-hidden="true"
            />
          </div>
          <div class="med-attach__staged-info">
            <span class="med-attach__staged-name" :title="item.name">{{ item.name }}</span>
            <span class="med-attach__badge">{{ formatBadge(item) }}</span>
          </div>
          <button
            type="button"
            class="med-attach__remove-btn"
            :aria-label="`Quitar ${item.name} de pendientes`"
            @click="removeStagedItem(item.id)"
          >
            <i class="fa-solid fa-trash-can fa-fw" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p v-else-if="stagingMode === 'scan'" class="med-attach__hint mb-0">
        Captura una o más hojas y luego presiona <strong>Confirmar</strong> cuando estés listo.
      </p>

      <!-- Barra de confirmación explícita -->
      <div class="med-attach__staging-footer">
        <button
          v-if="stagingMode === 'upload'"
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="processing"
          @click="triggerUploadPicker"
        >
          <i class="fa-solid fa-plus fa-fw" aria-hidden="true" />
          <span>Agregar más</span>
        </button>

        <div class="d-flex align-items-center gap-2 ms-auto">
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm"
            :disabled="processing"
            @click="cancelStaging"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="stagedItems.length === 0 || processing"
            @click="confirmStaging"
          >
            <i class="fa-solid fa-check fa-fw" aria-hidden="true" />
            <span>
              {{
                stagingMode === 'scan'
                  ? `Confirmar escaneo (${stagedPageCount})`
                  : `Confirmar subida (${stagedItems.length})`
              }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Miniaturas referenciales de documentos ya confirmados -->
    <div v-if="attachments.length > 0" class="med-attach__gallery">
      <div
        v-for="item in attachments"
        :key="item.id"
        class="med-attach__card"
      >
        <button
          type="button"
          class="med-attach__card-preview"
          :title="`Ver referencia: ${item.name}`"
          @click="previewItem = item"
        >
          <img
            v-if="item.thumbnailDataUrl"
            :src="item.thumbnailDataUrl"
            :alt="`Miniatura referencial de ${item.name}`"
            class="med-attach__card-img"
          />
          <div v-else class="med-attach__card-pdf-icon">
            <i class="fa-regular fa-file-pdf" aria-hidden="true" />
            <span>PDF</span>
          </div>
          <span class="med-attach__card-pill">{{ formatBadge(item) }}</span>
        </button>

        <div class="med-attach__card-meta">
          <span class="med-attach__card-name" :title="item.name">{{ item.name }}</span>
          <button
            type="button"
            class="med-attach__remove-btn"
            :aria-label="`Eliminar ${item.name}`"
            @click="emit('remove', item.id)"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    <!-- Vista ampliada rápida al hacer clic en una miniatura -->
    <div
      v-if="previewItem"
      class="med-attach__lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="`Vista rápida de ${previewItem.name}`"
      @click.self="previewItem = null"
    >
      <div class="med-attach__lightbox-panel">
        <div class="med-attach__lightbox-head">
          <span class="fw-semibold text-truncate">{{ previewItem.name }}</span>
          <button
            type="button"
            class="med-attach__icon-close"
            aria-label="Cerrar vista rápida"
            @click="previewItem = null"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <div class="med-attach__lightbox-body">
          <img
            v-if="previewItem.pageDataUrls[0] || previewItem.thumbnailDataUrl"
            :src="previewItem.pageDataUrls[0] || previewItem.thumbnailDataUrl"
            :alt="previewItem.name"
            class="med-attach__lightbox-img"
          />
          <p v-else class="mb-0 text-ui-sm text-secondary">
            Documento PDF ({{ getAttachmentPageCount(previewItem) }} pág.) listo para unirse al
            final del expediente descargado.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.med-attach {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.med-attach__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.med-attach__title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text-primary);
  line-height: 1.3;
}

.med-attach__subtitle {
  font-size: 0.78rem;
  color: var(--text-secondary);
  line-height: 1.35;
}

.med-attach__counter {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
  border: 1px solid color-mix(in srgb, var(--brand-primary) 22%, transparent);
  border-radius: 999px;
  padding: 0.125rem 0.5rem;
  white-space: nowrap;
  flex-shrink: 0;
}

.med-attach__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.med-attach__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
  color: var(--text-primary);
  font-weight: 600;
  transition:
    transform var(--duration-fast) var(--ease-ui),
    border-color var(--duration-fast) var(--ease-ui),
    background-color var(--duration-fast) var(--ease-ui);
}

.med-attach__btn:hover:not(:disabled) {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
  background-color: var(--bg-surface);
}

.med-attach__btn:active:not(:disabled) {
  transform: scale(0.98);
}

.med-attach__error {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  padding: 0.5rem 0.65rem;
  border-radius: var(--radius-sm);
  background-color: var(--state-danger-bg);
  border: 1px solid color-mix(in srgb, var(--state-danger) 30%, transparent);
  color: var(--state-danger);
  font-size: 0.8rem;
  line-height: 1.35;
}

.med-attach__loading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.med-attach__staging {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 0.75rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-strong);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
}

.med-attach__staging-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.med-attach__staging-title {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-primary);
}

.med-attach__icon-close {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.med-attach__icon-close:hover {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.med-attach__camera-frame {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.med-attach__video {
  width: 100%;
  max-height: 220px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  background-color: #16191D;
  border: 1px solid var(--border-subtle);
}

.med-attach__camera-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.med-attach__camera-fallback {
  padding: 0.625rem;
  border-radius: var(--radius-sm);
  background-color: var(--bg-subtle);
  border: 1px dashed var(--border-strong);
}

.med-attach__staged-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-height: 180px;
  overflow-y: auto;
}

.med-attach__staged-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 0.5rem;
  border-radius: var(--radius-sm);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
}

.med-attach__mini-thumb {
  width: 34px;
  height: 42px;
  border-radius: 4px;
  overflow: hidden;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.med-attach__mini-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.med-attach__pdf-fallback {
  color: var(--brand-primary);
  font-size: 1rem;
}

.med-attach__staged-info {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.med-attach__staged-name {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.med-attach__badge {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.med-attach__hint {
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.med-attach__staging-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.35rem;
  border-top: 1px solid var(--border-subtle);
}

.med-attach__gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 0.5rem;
  margin-top: 0.125rem;
}

.med-attach__card {
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-sm);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  overflow: hidden;
}

.med-attach__card-preview {
  position: relative;
  width: 100%;
  height: 76px;
  padding: 0;
  border: 0;
  background-color: #F4F6F9;
  cursor: pointer;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.med-attach__card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.med-attach__card-pdf-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  color: var(--brand-primary);
  font-size: 0.72rem;
  font-weight: 700;
}

.med-attach__card-pdf-icon i {
  font-size: 1.25rem;
}

.med-attach__card-pill {
  position: absolute;
  left: 4px;
  bottom: 4px;
  font-size: 0.62rem;
  font-weight: 700;
  background-color: rgba(22, 25, 29, 0.78);
  color: #FFFFFF;
  padding: 1px 5px;
  border-radius: 3px;
  line-height: 1.25;
}

.med-attach__card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
  padding: 0.25rem 0.35rem;
  border-top: 1px solid var(--border-subtle);
}

.med-attach__card-name {
  font-size: 0.7rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.med-attach__remove-btn {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  padding: 0.125rem 0.25rem;
  border-radius: 4px;
  cursor: pointer;
  flex-shrink: 0;
  font-size: 0.78rem;
  line-height: 1;
}

.med-attach__remove-btn:hover {
  color: var(--state-danger);
  background-color: var(--state-danger-bg);
}

.med-attach__lightbox {
  position: fixed;
  inset: 0;
  z-index: 1060;
  background-color: rgba(15, 23, 42, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.med-attach__lightbox-panel {
  width: min(720px, 100%);
  max-height: 90vh;
  background-color: var(--bg-surface);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 44px rgba(15, 23, 42, 0.28);
}

.med-attach__lightbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0.875rem;
  border-bottom: 1px solid var(--border-subtle);
}

.med-attach__lightbox-body {
  padding: 0.875rem;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-subtle);
}

.med-attach__lightbox-img {
  max-width: 100%;
  max-height: 72vh;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background-color: #FFFFFF;
}
</style>
