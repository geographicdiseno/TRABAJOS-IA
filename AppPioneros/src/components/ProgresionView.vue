<template>
  <section class="progresion-view" aria-labelledby="progresion-title">
    <!-- Encabezado y acción principal -->
    <header class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 id="progresion-title">Progresión Personal</h1>
        <p class="text-muted-app mt-1">
          Seguimiento de promesas, competencias y observaciones por comunidad.
        </p>
      </div>

      <button
        type="button"
        class="btn-app btn-app-primary"
        :disabled="store.pioneros.length === 0"
        @click="openEditModal()"
      >
        <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
        <span>Editar progresión</span>
      </button>
    </header>

    <!-- Selector y descarga grupal Seguimiento Consejo (fuera de las tarjetas) -->
    <div
      v-if="store.pioneros.length > 0"
      class="app-card consejo-export-card stagger-item p-3 mb-3"
      style="--stagger-i: 0"
    >
      <div class="consejo-export-head">
        <div class="consejo-export-icon" aria-hidden="true">
          <i class="fa-solid fa-file-pdf"></i>
        </div>
        <div class="min-w-0">
          <h2 class="consejo-export-title">Seguimiento Consejo (PDF)</h2>
          <p class="text-sm-app text-muted-app mt-1 tabular-nums">
            1 PDF grupal · {{ consejoTargetPioneros.length }} {{ consejoTargetPioneros.length === 1 ? 'pioner@' : 'pioner@s' }} · Progresión esencial y respaldo en Drive
          </p>
        </div>
      </div>

      <div class="consejo-export-controls">
        <select
          v-model="consejoScope"
          class="select-app consejo-select"
          aria-label="Seleccionar alcance para PDF Seguimiento Consejo"
          :disabled="isExportingPdf"
        >
          <option value="ALL">
            Todos los pioneros ({{ sortedPioneros.length }})
          </option>
          <option
            v-for="com in consejoComunidadesOptions"
            :key="com"
            :value="com"
          >
            Solo comunidad: {{ com }}
          </option>
        </select>

        <button
          type="button"
          class="btn-app btn-app-gold consejo-export-btn"
          :disabled="isExportingPdf || consejoTargetPioneros.length === 0"
          @click="handleDownloadConsejo"
        >
          <i
            class="fa-solid"
            :class="isExportingConsejo ? 'fa-spinner fa-spin' : 'fa-download'"
            aria-hidden="true"
          ></i>
          <span>{{ isExportingConsejo ? 'Generando PDF...' : 'Generar PDF Consejo' }}</span>
        </button>
      </div>
    </div>

    <!-- Buscador inteligente en vivo -->
    <div class="app-card stagger-item p-3 mb-3" style="--stagger-i: 0">
      <div class="search-field">
        <i class="fa-solid fa-magnifying-glass search-icon" aria-hidden="true"></i>
        <input
          v-model="searchQuery"
          type="search"
          class="input-app search-input"
          placeholder="Buscar por nombre, comunidad, promesa o competencia..."
          aria-label="Buscar pioneros por nombre, comunidad, promesa o competencia"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="search-clear"
          aria-label="Limpiar búsqueda"
          @click="searchQuery = ''"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>

      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
        <p class="text-sm-app text-muted-app tabular-nums">
          Mostrando {{ filteredPioneros.length }} de {{ store.pioneros.length }} pioner@s
        </p>
        <p class="text-sm-app text-muted-app tabular-nums">
          {{ groupedComunidades.length }} {{ groupedComunidades.length === 1 ? 'comunidad' : 'comunidades' }}
        </p>
      </div>
    </div>

    <!-- Estado vacío -->
    <div v-if="store.pioneros.length === 0" class="app-card p-4 text-center">
      <p class="fw-semibold text-main">Aún no hay pioner@s registrados.</p>
      <p class="text-sm-app text-muted-app mt-1">
        Agrega integrantes desde la sección Pioner@s o sincroniza con Google Sheets.
      </p>
    </div>

    <div v-else-if="groupedComunidades.length === 0" class="app-card p-4 text-center">
      <p class="fw-semibold text-main">No encontramos coincidencias para "{{ searchQuery }}".</p>
      <button
        type="button"
        class="btn-app btn-app-soft btn-app-sm mt-3"
        @click="searchQuery = ''"
      >
        Limpiar búsqueda
      </button>
    </div>

    <!-- Acordeones agrupados por Comunidad -->
    <div v-else class="d-flex flex-column gap-3">
      <article
        v-for="(group, groupIdx) in groupedComunidades"
        :key="group.name"
        class="app-card community-accordion stagger-item"
        :style="{ '--stagger-i': Math.min(groupIdx + 1, 8) }"
      >
        <button
          type="button"
          class="community-trigger"
          :aria-expanded="isCommunityOpen(group.name)"
          @click="toggleCommunity(group.name)"
        >
          <div class="min-w-0 flex-grow-1">
            <h2 class="community-name">{{ group.name }}</h2>
            <p class="text-sm-app text-muted-app mt-1 tabular-nums">
              {{ group.members.length }} {{ group.members.length === 1 ? 'integrante' : 'integrantes' }} · {{ group.promesados }} {{ group.promesados === 1 ? 'promesado' : 'promesados' }} · {{ group.competencias }} {{ group.competencias === 1 ? 'competencia' : 'competencias' }}
            </p>
          </div>

          <i
            class="fa-solid fa-chevron-down community-chevron"
            :class="{ 'is-rotated': isCommunityOpen(group.name) }"
            aria-hidden="true"
          ></i>
        </button>

        <div
          class="accordion-collapse"
          :class="{ 'is-open': isCommunityOpen(group.name) }"
          :aria-hidden="!isCommunityOpen(group.name)"
        >
          <div class="accordion-collapse-inner">
            <div class="community-body">
              <div
                v-for="p in group.members"
                :key="p.id"
                class="pionero-prog-row"
              >
                <!-- Cabecera del pionero: foto + nombre + estado promesa + editar -->
                <div class="d-flex align-items-start justify-content-between gap-3">
                  <div class="d-flex align-items-center gap-3 min-w-0">
                    <div class="app-avatar prog-avatar">
                      <img
                        v-if="getThumbUrl(p.photoUrl) && !failedPhotos[p.id]"
                        :src="getThumbUrl(p.photoUrl)"
                        :alt="p.name"
                        loading="lazy"
                        referrerpolicy="no-referrer"
                        @error="markPhotoFailed(p.id)"
                      />
                      <span v-else>{{ getInitials(p.name) }}</span>
                    </div>

                    <div class="min-w-0">
                      <h3 class="pionero-name">{{ p.name || 'Sin nombre' }}</h3>
                      <div class="d-flex flex-wrap align-items-center gap-2 mt-1">
                        <span class="status-semantic" :class="getPromesaStyle(p.promesa).className">
                          <i class="fa-solid" :class="getPromesaStyle(p.promesa).icon" aria-hidden="true"></i>
                          <span>{{ getPromesaCanonical(p.promesa) }}</span>
                        </span>
                        <span v-if="p.etapa" class="etapa-inline text-sm-app text-muted-app">
                          <i class="fa-solid" :class="getEtapaMeta(p.etapa).icon" aria-hidden="true"></i>
                          <span>{{ getEtapaMeta(p.etapa).label }}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    class="btn-app btn-app-soft btn-app-sm flex-shrink-0"
                    :tabindex="isCommunityOpen(group.name) ? 0 : -1"
                    @click="openEditModal(p)"
                  >
                    <i class="fa-solid fa-pen" aria-hidden="true"></i>
                    <span class="d-none d-sm-inline">Editar progresión</span>
                    <span class="d-inline d-sm-none">Editar</span>
                  </button>
                </div>

                <!-- Lugar de promesa -->
                <p v-if="p.lugarPromesa" class="text-sm-app text-muted-app mt-2">
                  <i class="fa-solid fa-location-dot me-1 text-indigo" aria-hidden="true"></i>
                  <span class="fw-semibold text-main">Lugar de promesa:</span>
                  {{ p.lugarPromesa }}
                </p>

                <!-- Competencias registradas -->
                <div class="mt-3">
                  <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <span class="text-sm-app fw-semibold text-main">Competencias</span>
                    <span class="text-sm-app text-muted-app tabular-nums">
                      {{ parseCompetencias(p.competencia).length }} de 7
                    </span>
                  </div>

                  <div v-if="parseCompetencias(p.competencia).length > 0" class="competencias-list">
                    <span
                      v-for="comp in parseCompetencias(p.competencia)"
                      :key="comp"
                      class="competencia-item"
                    >
                      <i class="fa-solid fa-check text-indigo" aria-hidden="true"></i>
                      <span>{{ comp }}</span>
                    </span>
                  </div>
                  <p v-else class="text-sm-app text-muted-app">
                    Sin competencias registradas.
                  </p>
                </div>

                <!-- Comentario (vista previa compacta) -->
                <div v-if="p.comentario" class="comentario-box mt-3">
                  <p
                    class="text-sm-app text-main comentario-text"
                    :class="{ 'is-clamped': isLongComment(p.comentario) }"
                  >
                    {{ p.comentario }}
                  </p>
                </div>

                <!-- Botón para abrir resumen ampliado en modal -->
                <div class="prog-row-footer mt-3">
                  <button
                    type="button"
                    class="prog-readmore-btn"
                    :tabindex="isCommunityOpen(group.name) ? 0 : -1"
                    @click="openDetailModal(p)"
                  >
                    <span>Leer más</span>
                    <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- Modal de resumen completo de progresión -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="detailPionero"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-prog-detail-title"
          @click.self="closeDetailModal"
        >
          <div class="app-modal-panel prog-modal-panel">
            <div class="app-modal-header">
              <div class="d-flex align-items-center gap-3 min-w-0">
                <div class="app-avatar prog-avatar flex-shrink-0">
                  <img
                    v-if="getThumbUrl(detailPionero.photoUrl) && !failedPhotos[detailPionero.id]"
                    :src="getThumbUrl(detailPionero.photoUrl)"
                    :alt="detailPionero.name"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    @error="markPhotoFailed(detailPionero.id)"
                  />
                  <span v-else>{{ getInitials(detailPionero.name) }}</span>
                </div>

                <div class="min-w-0">
                  <h2 id="modal-prog-detail-title" class="text-heading-app text-truncate">
                    {{ detailPionero.name || 'Sin nombre' }}
                  </h2>
                  <p class="text-sm-app text-muted-app mt-1">
                    <i class="fa-solid fa-campground me-1" aria-hidden="true"></i>
                    <span>{{ detailPionero.comunidad?.trim() || 'Sin comunidad' }}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                class="btn-app btn-app-ghost btn-app-icon flex-shrink-0"
                aria-label="Cerrar resumen de progresión"
                @click="closeDetailModal"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>

            <div class="app-modal-body d-flex flex-column gap-3">
              <!-- Estado de promesa, etapa y lugar -->
              <div class="prog-detail-summary">
                <div class="prog-detail-meta-item">
                  <span class="prog-detail-label">Estado de promesa</span>
                  <span class="status-semantic" :class="getPromesaStyle(detailPionero.promesa).className">
                    <i class="fa-solid" :class="getPromesaStyle(detailPionero.promesa).icon" aria-hidden="true"></i>
                    <span>{{ getPromesaCanonical(detailPionero.promesa) }}</span>
                  </span>
                </div>

                <div class="prog-detail-meta-item">
                  <span class="prog-detail-label">Etapa</span>
                  <span
                    class="etapa-inline text-sm-app"
                    :class="detailPionero.etapa ? 'text-main fw-semibold' : 'text-muted-app'"
                  >
                    <i
                      class="fa-solid"
                      :class="[getEtapaMeta(detailPionero.etapa).icon, detailPionero.etapa ? 'text-indigo' : '']"
                      aria-hidden="true"
                    ></i>
                    <span>{{ getEtapaMeta(detailPionero.etapa).label }}</span>
                  </span>
                </div>

                <div class="prog-detail-meta-item is-full">
                  <span class="prog-detail-label">Lugar de promesa</span>
                  <p class="text-sm-app" :class="detailPionero.lugarPromesa ? 'text-main fw-medium' : 'text-muted-app'">
                    <i class="fa-solid fa-location-dot me-1 text-indigo" aria-hidden="true"></i>
                    <span>{{ detailPionero.lugarPromesa || 'Sin lugar registrado' }}</span>
                  </p>
                </div>
              </div>

              <!-- Competencias completas -->
              <div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span class="label-app mb-0">Competencias</span>
                  <span class="text-sm-app text-muted-app tabular-nums">
                    {{ detailCompetenciasDone.length }} de 7
                  </span>
                </div>

                <div class="detail-comp-grid">
                  <div
                    v-for="item in detailCompetenciasList"
                    :key="item.name"
                    class="detail-comp-pill"
                    :class="{ 'is-done': item.done }"
                  >
                    <i
                      class="fa-solid"
                      :class="item.done ? 'fa-circle-check' : 'fa-circle'"
                      aria-hidden="true"
                    ></i>
                    <span>{{ item.name }}</span>
                  </div>
                </div>
              </div>

              <!-- Comentario completo -->
              <div>
                <span class="label-app">Observaciones y comentario</span>
                <div v-if="detailPionero.comentario" class="comentario-box">
                  <p class="text-sm-app text-main comentario-text">
                    {{ detailPionero.comentario }}
                  </p>
                </div>
                <p v-else class="text-sm-app text-muted-app">
                  Sin comentarios registrados para este pioner@.
                </p>
              </div>

              <div class="prog-pdf-drive-note">
                <i class="fa-solid fa-cloud-arrow-up text-indigo" aria-hidden="true"></i>
                <span>
                  El PDF incluye ficha completa, firmas para <strong>Paso a Clan Pumanque</strong> y se respalda en Google Drive.
                </span>
              </div>
            </div>

            <div class="app-modal-footer prog-detail-footer">
              <button
                type="button"
                class="btn-app btn-app-ghost"
                @click="closeDetailModal"
              >
                Cerrar
              </button>
              <button
                type="button"
                class="btn-app btn-app-gold"
                :disabled="isExportingPdf"
                @click="handleDownloadPasoClan(detailPionero)"
              >
                <i
                  class="fa-solid"
                  :class="exportingPioneroId === detailPionero.id ? 'fa-spinner fa-spin' : 'fa-file-pdf'"
                  aria-hidden="true"
                ></i>
                <span>
                  {{ exportingPioneroId === detailPionero.id ? 'Generando PDF...' : 'Descargar PDF Paso a Clan' }}
                </span>
              </button>
              <button
                type="button"
                class="btn-app btn-app-primary"
                @click="editFromDetail"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                <span>Editar progresión</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal de edición de progresión -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="showEditModal"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-prog-title"
          @click.self="closeEditModal"
        >
        <div class="app-modal-panel prog-modal-panel">
          <div class="app-modal-header">
            <h2 id="modal-prog-title" class="text-heading-app">Editar progresión</h2>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-icon"
              aria-label="Cerrar modal de progresión"
              @click="closeEditModal"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <form class="modal-form" @submit.prevent="saveProgression">
            <div class="app-modal-body d-flex flex-column gap-3">
              <!-- Selector de pionero -->
              <div>
                <label for="prog-pionero-select" class="label-app">Pioner@</label>
                <select
                  id="prog-pionero-select"
                  v-model="selectedPioneroId"
                  class="select-app"
                  required
                >
                  <option
                    v-for="p in sortedPioneros"
                    :key="p.id"
                    :value="p.id"
                  >
                    {{ p.name }}{{ p.comunidad ? ` (${p.comunidad})` : '' }}
                  </option>
                </select>
              </div>

              <!-- Desplegable de comunidad -->
              <div>
                <label for="prog-comunidad-select" class="label-app">Comunidad</label>
                <select
                  id="prog-comunidad-select"
                  v-model="form.comunidad"
                  class="select-app"
                >
                  <option value="">Sin comunidad</option>
                  <option
                    v-for="com in comunidadOptions"
                    :key="com"
                    :value="com"
                  >
                    {{ com }}
                  </option>
                </select>
              </div>

              <!-- Desplegable de etapa -->
              <div>
                <label for="prog-etapa-select" class="label-app">Etapa</label>
                <select
                  id="prog-etapa-select"
                  v-model="form.etapa"
                  class="select-app"
                >
                  <option
                    v-for="stage in STAGE_OPTIONS"
                    :key="stage.value || 'none'"
                    :value="stage.value"
                  >
                    {{ stage.label }}
                  </option>
                </select>
              </div>

              <!-- Toggle de las 7 competencias -->
              <div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span class="label-app mb-0">Competencias</span>
                  <span class="text-sm-app text-muted-app tabular-nums">
                    {{ form.competencias.length }} de 7 seleccionadas
                  </span>
                </div>

                <div class="competencia-grid">
                  <button
                    v-for="comp in COMPETENCIAS_OFICIALES"
                    :key="comp"
                    type="button"
                    class="comp-toggle-btn"
                    :class="{ 'is-selected': isCompSelected(comp) }"
                    :aria-pressed="isCompSelected(comp)"
                    @click="toggleCompetencia(comp)"
                  >
                    <span class="comp-check-box" aria-hidden="true">
                      <i v-if="isCompSelected(comp)" class="fa-solid fa-check"></i>
                    </span>
                    <span class="comp-toggle-label">{{ comp }}</span>
                  </button>
                </div>
              </div>

              <!-- Selector de estado de promesa -->
              <div>
                <span class="label-app">Estado de promesa</span>
                <div class="promesa-radio-group" role="radiogroup" aria-label="Estado de promesa">
                  <button
                    v-for="estado in ESTADOS_PROMESA"
                    :key="estado"
                    type="button"
                    role="radio"
                    :aria-checked="form.promesa === estado"
                    class="promesa-option-btn"
                    :class="{ 'is-active': form.promesa === estado }"
                    @click="form.promesa = estado"
                  >
                    <i class="fa-solid" :class="getPromesaStyle(estado).icon" aria-hidden="true"></i>
                    <span>{{ estado }}</span>
                  </button>
                </div>
              </div>

              <!-- Lugar de promesa -->
              <div>
                <label for="prog-lugar-promesa" class="label-app">Lugar de promesa</label>
                <input
                  id="prog-lugar-promesa"
                  v-model="form.lugarPromesa"
                  type="text"
                  class="input-app"
                  placeholder="Ej. Campamento de Verano, Cajón del Maipo"
                />
              </div>

              <!-- Comentario -->
              <div>
                <label for="prog-comentario" class="label-app">Comentario de progresión</label>
                <textarea
                  id="prog-comentario"
                  v-model="form.comentario"
                  class="textarea-app"
                  rows="4"
                  placeholder="Registra avances, metas acordadas o notas del equipo..."
                ></textarea>
              </div>
            </div>

            <div class="app-modal-footer">
              <button
                type="button"
                class="btn-app btn-app-ghost"
                @click="closeEditModal"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="btn-app btn-app-primary"
                :disabled="isSavingModal || !selectedPioneroId"
              >
                <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
                <span>{{ isSavingModal ? 'Guardando...' : 'Guardar progresión' }}</span>
              </button>
            </div>
          </form>
        </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { getDriveThumbUrl } from '../utils/image';
import { useBackLayer } from '../utils/backNavigation';
import { getComunidadOptions, normalizarComunidad } from '../utils/helpers';
import {
  exportPioneroPasoClanPdf,
  exportSeguimientoConsejoPdf,
} from '../services/pdfProgresion';

const store = useAppStore();

const COMPETENCIAS_OFICIALES = [
  'Medio Ambiente',
  'Cultura',
  'Comunicación',
  'Actividad Física',
  'Innovación',
  'Ciudadanía',
  'Trabajo en Equipo',
];

const ESTADOS_PROMESA = ['No promesado', 'Solicita promesa', 'Promesado'];

const STAGE_OPTIONS = [
  { value: '', label: 'Sin etapa asignada' },
  { value: 'SENDERO', label: 'Sendero' },
  { value: 'CUMBRE', label: 'Cumbre' },
  { value: 'ENTREGA CRUZ DEL SUR', label: 'Entrega Cruz del Sur' },
  { value: 'CRUZ DEL SUR', label: 'Cruz del Sur' },
];

const searchQuery = ref('');
const openCommunities = ref({});
const failedPhotos = ref({});

const detailPioneroId = ref(null);
const showEditModal = ref(false);
const selectedPioneroId = ref('');
const isSavingModal = ref(false);

const consejoScope = ref('ALL');
const isExportingConsejo = ref(false);
const exportingPioneroId = ref('');
const isExportingPdf = computed(
  () => isExportingConsejo.value || Boolean(exportingPioneroId.value)
);

const form = reactive({
  comunidad: '',
  etapa: '',
  competencias: [],
  promesa: 'No promesado',
  lugarPromesa: '',
  comentario: '',
});

const comunidadOptions = computed(() =>
  getComunidadOptions(store.comunidades, form.comunidad)
);

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getPromesaCanonical(raw) {
  const clean = normalizeSearch(raw);
  if (clean.includes('solicita') || clean.includes('proceso')) return 'Solicita promesa';
  if (!clean || clean === 'no promesado' || clean === 'sin promesa' || clean === 'no') {
    return 'No promesado';
  }
  return 'Promesado';
}

function normalizeEtapaValue(rawEtapa) {
  const upper = String(rawEtapa || '').trim().toUpperCase();
  const valid = STAGE_OPTIONS.map((s) => s.value).filter(Boolean);
  return valid.includes(upper) ? upper : '';
}

function getEtapaMeta(rawEtapa) {
  const raw = String(rawEtapa || '').trim().toUpperCase();
  if (!raw) {
    return { label: 'Sin etapa asignada', icon: 'fa-circle-minus' };
  }
  if (raw === 'CRUZ DEL SUR') {
    return { label: 'Cruz del Sur', icon: 'fa-award' };
  }
  if (raw === 'ENTREGA CRUZ DEL SUR') {
    return { label: 'Entrega Cruz del Sur', icon: 'fa-star' };
  }
  if (raw === 'CUMBRE') {
    return { label: 'Cumbre', icon: 'fa-mountain' };
  }
  if (raw === 'SENDERO') {
    return { label: 'Sendero', icon: 'fa-compass' };
  }
  return { label: String(rawEtapa).trim(), icon: 'fa-compass' };
}

function getPromesaStyle(raw) {
  const canonical = getPromesaCanonical(raw);
  if (canonical === 'Promesado') {
    return { className: 'status-semantic-success', icon: 'fa-award' };
  }
  if (canonical === 'Solicita promesa') {
    return { className: 'status-semantic-gold', icon: 'fa-hand-sparkles' };
  }
  return { className: 'status-semantic-neutral', icon: 'fa-circle-minus' };
}

function parseCompetencias(csv) {
  if (!csv) return [];
  const rawItems = String(csv)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const unique = [];
  rawItems.forEach((entry) => {
    const normEntry = normalizeSearch(entry);
    const official = COMPETENCIAS_OFICIALES.find((c) => normalizeSearch(c) === normEntry);
    const finalName = official || entry;
    if (!unique.includes(finalName)) {
      unique.push(finalName);
    }
  });
  return unique;
}

function getThumbUrl(photoUrl) {
  if (!photoUrl) return '';
  return getDriveThumbUrl(photoUrl, 300) || photoUrl;
}

function markPhotoFailed(id) {
  failedPhotos.value = { ...failedPhotos.value, [id]: true };
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isLongComment(text) {
  const str = String(text || '').trim();
  return str.length > 115 || str.includes('\n');
}

const detailPionero = computed(() =>
  detailPioneroId.value
    ? store.pioneros.find((p) => p.id === detailPioneroId.value) || null
    : null
);

const detailCompetenciasDone = computed(() =>
  detailPionero.value ? parseCompetencias(detailPionero.value.competencia) : []
);

const detailCompetenciasList = computed(() => {
  const done = detailCompetenciasDone.value;
  const base = COMPETENCIAS_OFICIALES.map((name) => ({
    name,
    done: done.includes(name),
  }));
  const extras = done
    .filter((name) => !COMPETENCIAS_OFICIALES.includes(name))
    .map((name) => ({ name, done: true }));
  return [...base, ...extras];
});

function openDetailModal(pionero) {
  if (!pionero?.id) return;
  detailPioneroId.value = pionero.id;
}

function closeDetailModal() {
  detailPioneroId.value = null;
}

function editFromDetail() {
  const target = detailPionero.value;
  closeDetailModal();
  if (target) {
    openEditModal(target);
  }
}

const sortedPioneros = computed(() =>
  [...store.pioneros].sort((a, b) =>
    String(a.name || '').localeCompare(String(b.name || ''), 'es')
  )
);

const consejoComunidadesOptions = computed(() => {
  const names = new Set();
  store.pioneros.forEach((p) => {
    const name = p.comunidad && p.comunidad.trim() ? normalizarComunidad(p.comunidad) : 'Sin comunidad';
    names.add(name);
  });
  return Array.from(names).sort((a, b) => {
    if (a === 'Sin comunidad') return 1;
    if (b === 'Sin comunidad') return -1;
    return a.localeCompare(b, 'es');
  });
});

const consejoTargetPioneros = computed(() => {
  if (consejoScope.value === 'ALL') return sortedPioneros.value;
  return sortedPioneros.value.filter((p) => {
    const name = p.comunidad && p.comunidad.trim() ? normalizarComunidad(p.comunidad) : 'Sin comunidad';
    return name === consejoScope.value;
  });
});

watch(consejoComunidadesOptions, (list) => {
  if (consejoScope.value !== 'ALL' && !list.includes(consejoScope.value)) {
    consejoScope.value = 'ALL';
  }
});

function notifyPdfResult(res) {
  if (res?.driveSaved) {
    store.showToast(`PDF "${res.fileName}" descargado y guardado en Drive.`, 'success');
  } else if (res?.driveLegacy) {
    store.showToast(
      `PDF "${res.fileName}" descargado. Actualiza backend/code.gs en Apps Script para respaldo en Drive.`,
      'info'
    );
  } else {
    store.showToast(
      `PDF "${res.fileName}" descargado en tu dispositivo (no se pudo subir a Drive).`,
      'info'
    );
  }
}

async function handleDownloadPasoClan(pionero) {
  if (!pionero || isExportingPdf.value) return;
  exportingPioneroId.value = pionero.id;
  try {
    const res = await exportPioneroPasoClanPdf(pionero, { pin: store.staffPin });
    notifyPdfResult(res);
  } catch (err) {
    console.error('[ProgresionView] Error al generar PDF Paso a Clan:', err);
    store.showToast('No se pudo generar el PDF. Inténtalo nuevamente.', 'error');
  } finally {
    exportingPioneroId.value = '';
  }
}

async function handleDownloadConsejo() {
  if (isExportingPdf.value || consejoTargetPioneros.value.length === 0) return;
  isExportingConsejo.value = true;
  try {
    const res = await exportSeguimientoConsejoPdf(consejoTargetPioneros.value, {
      comunidadLabel: consejoScope.value,
      pin: store.staffPin,
    });
    notifyPdfResult(res);
  } catch (err) {
    console.error('[ProgresionView] Error al generar PDF Seguimiento Consejo:', err);
    store.showToast('No se pudo generar el PDF de Consejo. Inténtalo nuevamente.', 'error');
  } finally {
    isExportingConsejo.value = false;
  }
}

const filteredPioneros = computed(() => {
  const q = normalizeSearch(searchQuery.value);
  if (!q) return sortedPioneros.value;

  return sortedPioneros.value.filter((p) => {
    const searchable = [
      p.name,
      p.comunidad || 'Sin comunidad',
      p.etapa,
      getPromesaCanonical(p.promesa),
      p.promesa,
      p.competencia,
      p.lugarPromesa,
    ]
      .map(normalizeSearch)
      .join(' ');
    return searchable.includes(q);
  });
});

const groupedComunidades = computed(() => {
  const map = new Map();

  filteredPioneros.value.forEach((p) => {
    const communityName = p.comunidad && p.comunidad.trim() ? p.comunidad.trim() : 'Sin comunidad';
    if (!map.has(communityName)) {
      map.set(communityName, []);
    }
    map.get(communityName).push(p);
  });

  const groups = Array.from(map.entries()).map(([name, members]) => {
    const promesados = members.filter((m) => getPromesaCanonical(m.promesa) === 'Promesado').length;
    const competencias = members.reduce(
      (sum, m) => sum + parseCompetencias(m.competencia).length,
      0
    );
    return {
      name,
      members,
      promesados,
      competencias,
    };
  });

  return groups.sort((a, b) => {
    if (a.name === 'Sin comunidad') return 1;
    if (b.name === 'Sin comunidad') return -1;
    return a.name.localeCompare(b.name, 'es');
  });
});

function isCommunityOpen(name) {
  if (searchQuery.value.trim()) return true;
  return Boolean(openCommunities.value[name]);
}

function toggleCommunity(name) {
  openCommunities.value = {
    ...openCommunities.value,
    [name]: !openCommunities.value[name],
  };
}

function hydrateFormForPionero(id) {
  const target = store.pioneros.find((p) => p.id === id);
  if (!target) return;

  const normCom = target.comunidad ? normalizarComunidad(target.comunidad) : '';
  form.comunidad = normCom === 'Sin comunidad' ? '' : normCom;
  form.etapa = normalizeEtapaValue(target.etapa);
  form.competencias = parseCompetencias(target.competencia).filter((c) =>
    COMPETENCIAS_OFICIALES.includes(c)
  );
  form.promesa = getPromesaCanonical(target.promesa);
  form.lugarPromesa = target.lugarPromesa || '';
  form.comentario = target.comentario || '';
}

watch(selectedPioneroId, (newId) => {
  if (showEditModal.value && newId) {
    hydrateFormForPionero(newId);
  }
});

function openEditModal(pionero = null) {
  const target = pionero || sortedPioneros.value[0];
  if (!target) return;

  selectedPioneroId.value = target.id;
  hydrateFormForPionero(target.id);
  showEditModal.value = true;
}

function closeEditModal() {
  showEditModal.value = false;
}

function isCompSelected(comp) {
  return form.competencias.includes(comp);
}

function toggleCompetencia(comp) {
  if (form.competencias.includes(comp)) {
    form.competencias = form.competencias.filter((c) => c !== comp);
  } else {
    form.competencias = [...form.competencias, comp];
  }
}

async function saveProgression() {
  if (!selectedPioneroId.value) return;
  isSavingModal.value = true;
  try {
    const orderedCompetencias = COMPETENCIAS_OFICIALES.filter((c) =>
      form.competencias.includes(c)
    );
    const competenciaCsv = orderedCompetencias.join(', ');

    const ok = await store.updateProgression(
      selectedPioneroId.value,
      competenciaCsv,
      form.comentario.trim(),
      form.promesa,
      form.lugarPromesa.trim(),
      form.etapa,
      form.comunidad
    );
    if (ok) {
      const nextGroupName = form.comunidad
        ? normalizarComunidad(form.comunidad)
        : 'Sin comunidad';
      openCommunities.value = {
        ...openCommunities.value,
        [nextGroupName]: true,
      };
      closeEditModal();
    }
  } finally {
    isSavingModal.value = false;
  }
}

function handleKeydown(event) {
  if (event.key !== 'Escape') return;
  if (showEditModal.value) {
    closeEditModal();
    return;
  }
  if (detailPioneroId.value) {
    closeDetailModal();
  }
}

useBackLayer(() => Boolean(detailPioneroId.value), closeDetailModal);
useBackLayer(showEditModal, closeEditModal);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.modal-form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

/* Selector y descarga grupal Seguimiento Consejo */
.consejo-export-card {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  border-color: var(--border);
  background: linear-gradient(135deg, var(--surface) 0%, var(--surface-soft) 100%);
}

@media (min-width: 768px) {
  .consejo-export-card {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.consejo-export-head {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  min-width: 0;
}

.consejo-export-icon {
  width: 42px;
  height: 42px;
  border-radius: var(--radius-sm);
  background: var(--indigo-deep);
  color: var(--gold-bright);
  border: 1px solid rgba(255, 215, 0, 0.35);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  flex-shrink: 0;
}

.consejo-export-title {
  font-size: var(--text-body);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--indigo-deep);
  margin: 0;
}

.consejo-export-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  flex-shrink: 0;
}

.consejo-select {
  width: 100%;
  min-width: 210px;
}

.consejo-export-btn {
  width: 100%;
}

@media (min-width: 576px) {
  .consejo-export-controls {
    flex-wrap: nowrap;
  }

  .consejo-select {
    width: auto;
    max-width: 260px;
  }

  .consejo-export-btn {
    width: auto;
    white-space: nowrap;
  }
}

/* Buscador */
.search-field {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 0.9rem;
  color: var(--text-muted);
  pointer-events: none;
  font-size: 0.95rem;
}

.search-input {
  padding-left: 2.55rem;
  padding-right: 2.55rem;
}

.search-clear {
  position: absolute;
  right: 0.45rem;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out);
}

.search-clear:hover {
  background: var(--surface-soft);
  color: var(--text-main);
}

/* Acordeones por comunidad */
.community-accordion {
  overflow: hidden;
}

.community-trigger {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 1rem 1.15rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) {
  .community-trigger:hover {
    background: var(--bg-app);
  }
}

.community-trigger:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: -2px;
}

.community-name {
  font-size: var(--text-heading);
  font-weight: 700;
  color: var(--indigo-deep);
}

.community-chevron {
  font-size: 0.875rem;
  color: var(--text-muted);
  flex-shrink: 0;
  transition: transform var(--dur-base) var(--ease-out);
}

.community-chevron.is-rotated {
  transform: rotate(180deg);
}

.community-body {
  border-top: 1px solid var(--border);
}

/* Fila de detalle de pionero */
.pionero-prog-row {
  padding: 1.05rem 1.15rem;
  border-top: 1px solid var(--border);
}

.pionero-prog-row:first-child {
  border-top: 0;
}

.prog-avatar {
  width: 52px;
  height: 52px;
  font-size: var(--text-body);
}

.pionero-name {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text-main);
}

.competencias-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem 0.9rem;
}

.competencia-item {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-main);
}

.comentario-box {
  background: var(--bg-app);
  border-left: 3px solid var(--indigo-light);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  padding: 0.65rem 0.85rem;
}

.comentario-text {
  white-space: pre-line;
  word-break: break-word;
}

.comentario-text.is-clamped {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.etapa-inline {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.prog-row-footer {
  display: flex;
  justify-content: flex-end;
}

.prog-pdf-drive-note {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  font-size: var(--text-sm);
  color: var(--text-muted);
  line-height: 1.4;
}

.prog-detail-footer {
  flex-wrap: wrap;
}

.prog-readmore-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.35rem 0.85rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--indigo-accent);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.prog-readmore-btn:hover {
  background: var(--surface-soft);
  border-color: var(--border-strong);
  color: var(--indigo-deep);
}

.prog-readmore-btn:active {
  transform: scale(0.98);
}

.prog-readmore-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

/* Modal de resumen ampliado */
.prog-detail-summary {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem 1rem;
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  background: var(--bg-app);
  border: 1px solid var(--border);
}

@media (min-width: 576px) {
  .prog-detail-summary {
    grid-template-columns: repeat(2, 1fr);
  }
}

.prog-detail-meta-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.3rem;
}

.prog-detail-meta-item.is-full {
  grid-column: 1 / -1;
  padding-top: 0.55rem;
  border-top: 1px solid var(--border);
}

.prog-detail-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--text-muted);
}

.detail-comp-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.45rem;
}

@media (min-width: 576px) {
  .detail-comp-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.detail-comp-pill {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-app);
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
}

.detail-comp-pill i {
  font-size: 0.8rem;
  opacity: 0.45;
  flex-shrink: 0;
}

.detail-comp-pill.is-done {
  background: var(--surface-soft);
  border-color: var(--border-strong);
  color: var(--indigo-deep);
  font-weight: 600;
}

.detail-comp-pill.is-done i {
  color: var(--indigo-accent);
  opacity: 1;
}

/* Modal de edición */
.prog-modal-panel {
  max-width: 620px;
}

.competencia-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.5rem;
}

@media (min-width: 576px) {
  .competencia-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.comp-toggle-btn {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 44px;
  padding: 0.55rem 0.8rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-main);
  font-size: var(--text-sm);
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.comp-toggle-btn:active {
  transform: scale(0.98);
}

.comp-toggle-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.comp-toggle-btn.is-selected {
  background: var(--surface-soft);
  border-color: var(--indigo-accent);
  color: var(--indigo-deep);
}

.comp-check-box {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 1.5px solid var(--border-strong);
  background: var(--surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  flex-shrink: 0;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out);
}

.comp-toggle-btn.is-selected .comp-check-box {
  background: var(--indigo-accent);
  border-color: var(--indigo-accent);
  color: #FFFFFF;
}

.comp-toggle-label {
  line-height: 1.25;
}

/* Selector de estado de promesa */
.promesa-radio-group {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.45rem;
}

@media (min-width: 576px) {
  .promesa-radio-group {
    grid-template-columns: repeat(3, 1fr);
  }
}

.promesa-option-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-height: 44px;
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.promesa-option-btn:active {
  transform: scale(0.98);
}

.promesa-option-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.promesa-option-btn.is-active {
  background: var(--indigo-accent);
  border-color: var(--indigo-accent);
  color: #FFFFFF;
}
</style>
