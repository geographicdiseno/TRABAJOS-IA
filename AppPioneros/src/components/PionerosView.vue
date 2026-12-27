<template>
  <section class="pioneros-view">
    <!-- Encabezado directo sin kicker -->
    <header class="view-header">
      <div class="view-header-copy">
        <h1>Pioner@s</h1>
        <p class="view-counter tabular-nums">
          <template v-if="hasActiveFilters">
            Mostrando {{ filteredPioneros.length }} de {{ store.totalPioneros }} registrados
          </template>
          <template v-else>
            {{ store.totalPioneros }} {{ store.totalPioneros === 1 ? 'integrante registrado' : 'integrantes registrados' }}
          </template>
        </p>
      </div>

      <div v-if="store.isStaff" class="view-header-actions">
        <button
          type="button"
          class="btn-app btn-app-soft btn-app-sm"
          @click="openAccesosModal('')"
        >
          <i class="fa-solid fa-key" aria-hidden="true"></i>
          <span>PINes de acceso</span>
        </button>

        <button
          v-if="store.totalPioneros > 0"
          type="button"
          class="btn-app btn-app-sm"
          :class="selectionMode ? 'btn-app-soft' : 'btn-app-ghost'"
          @click="toggleSelectionMode"
        >
          <i
            class="fa-solid"
            :class="selectionMode ? 'fa-xmark' : 'fa-list-check'"
            aria-hidden="true"
          ></i>
          <span>{{ selectionMode ? 'Salir de selección' : 'Seleccionar' }}</span>
        </button>

        <button
          type="button"
          class="btn-app btn-app-primary"
          @click="openCreateModal"
        >
          <i class="fa-solid fa-user-plus" aria-hidden="true"></i>
          <span>Nuevo pionero</span>
        </button>
      </div>
    </header>

    <!-- Barra de búsqueda y filtros limpios -->
    <div class="filters-bar app-card">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-lg-6">
          <div class="search-field">
            <i class="fa-solid fa-magnifying-glass search-field-icon" aria-hidden="true"></i>
            <input
              v-model.trim="searchQuery"
              type="search"
              class="input-app search-field-input"
              :placeholder="
                store.isStaff
                  ? 'Buscar por nombre, RUT, comunidad o dirección...'
                  : 'Buscar por nombre, comunidad o dirección...'
              "
              aria-label="Buscar pioneros"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="search-clear-btn"
              aria-label="Limpiar búsqueda"
              @click="searchQuery = ''"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-lg-3">
          <select
            v-model="selectedComunidad"
            class="select-app"
            aria-label="Filtrar por comunidad"
          >
            <option value="">Todas las comunidades</option>
            <option
              v-for="com in comunidadFilterOptions"
              :key="com"
              :value="com"
            >
              {{ com }}
            </option>
          </select>
        </div>

        <div class="col-12 col-sm-6 col-lg-3">
          <select
            v-model="selectedEtapa"
            class="select-app"
            aria-label="Filtrar por etapa"
          >
            <option value="">Todas las etapas</option>
            <option
              v-for="stage in STAGE_OPTIONS"
              :key="stage.value"
              :value="stage.value"
            >
              {{ stage.label }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="hasActiveFilters" class="filters-active-row">
        <span class="text-sm-app text-muted-app tabular-nums">
          {{ filteredPioneros.length }} {{ filteredPioneros.length === 1 ? 'resultado' : 'resultados' }}
        </span>
        <button
          type="button"
          class="clear-filters-link"
          @click="resetFilters"
        >
          <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
          <span>Limpiar filtros</span>
        </button>
      </div>
    </div>

    <!-- Barra de acciones rápidas cuando el modo selección está activo -->
    <Transition name="bar-slide">
      <div v-if="store.isStaff && selectionMode" class="selection-bar app-card-soft">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex align-items-center gap-2">
            <span class="selection-count tabular-nums">
              {{ selectedIds.size }} {{ selectedIds.size === 1 ? 'seleccionado' : 'seleccionados' }}
            </span>
            <button
              type="button"
              class="clear-filters-link"
              @click="selectAllVisible"
            >
              Seleccionar visibles ({{ filteredPioneros.length }})
            </button>
            <button
              v-if="selectedIds.size > 0"
              type="button"
              class="clear-filters-link"
              @click="clearSelection"
            >
              Limpiar
            </button>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              class="btn-app btn-app-soft btn-app-sm"
              :disabled="selectedIds.size === 0"
              @click="copySelectedField('telefono', 'teléfonos')"
            >
              <i class="fa-solid fa-phone" aria-hidden="true"></i>
              <span>Copiar teléfonos</span>
            </button>
            <button
              type="button"
              class="btn-app btn-app-soft btn-app-sm"
              :disabled="selectedIds.size === 0 || isDeletingBulk"
              @click="copySelectedField('email', 'correos')"
            >
              <i class="fa-solid fa-envelope" aria-hidden="true"></i>
              <span>Copiar correos</span>
            </button>
            <button
              type="button"
              class="btn-app btn-app-danger btn-app-sm"
              :disabled="selectedIds.size === 0 || isDeletingBulk"
              @click="openBulkDeleteModal"
            >
              <i class="fa-solid fa-trash" aria-hidden="true"></i>
              <span>Eliminar</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Estado de carga inicial -->
    <div v-if="store.isLoading && store.pioneros.length === 0" class="row g-3">
      <div v-for="n in 6" :key="n" class="col-12 col-md-6 col-xl-4">
        <div class="skeleton-card app-card" aria-hidden="true">
          <div class="d-flex gap-3 align-items-center">
            <div class="skeleton-circle"></div>
            <div class="flex-grow-1">
              <div class="skeleton-line w-75 mb-2"></div>
              <div class="skeleton-line w-50"></div>
            </div>
          </div>
          <div class="skeleton-line w-100 mt-3"></div>
          <div class="skeleton-line w-75 mt-2"></div>
        </div>
      </div>
    </div>

    <!-- Estado vacío: sin registros en la planilla -->
    <div v-else-if="store.pioneros.length === 0" class="empty-state app-card">
      <div class="empty-state-icon" aria-hidden="true">
        <i class="fa-solid fa-users"></i>
      </div>
      <h2>Aún no hay pioner@s registrados</h2>
      <p class="text-muted-app">
        {{
          store.isStaff
            ? 'Agrega el primer integrante de la Avanzada para llevar sus datos, foto y ubicación exacta en el mapa.'
            : 'Cuando el equipo Staff cargue a los integrantes de la Avanzada aparecerán aquí.'
        }}
      </p>
      <button
        v-if="store.isStaff"
        type="button"
        class="btn-app btn-app-primary mt-2"
        @click="openCreateModal"
      >
        <i class="fa-solid fa-user-plus" aria-hidden="true"></i>
        <span>Agregar primer pionero</span>
      </button>
    </div>

    <!-- Estado vacío: sin resultados para filtros actuales -->
    <div v-else-if="filteredPioneros.length === 0" class="empty-state app-card">
      <div class="empty-state-icon" aria-hidden="true">
        <i class="fa-solid fa-magnifying-glass"></i>
      </div>
      <h2>Sin coincidencias</h2>
      <p class="text-muted-app">
        No encontramos pioner@s que coincidan con los filtros actuales.
      </p>
      <button
        type="button"
        class="btn-app btn-app-soft mt-2"
        @click="resetFilters"
      >
        <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
        <span>Mostrar todos</span>
      </button>
    </div>

    <!-- Grilla responsiva Bootstrap 5 (1 móvil, 2 tablet, 3 desktop) -->
    <TransitionGroup v-else name="card-list" tag="div" class="row g-3">
      <div
        v-for="(pionero, idx) in filteredPioneros"
        :key="pioneroKey(pionero)"
        class="col-12 col-md-6 col-xl-4 stagger-item"
        :style="{ '--stagger-i': Math.min(idx, 8) }"
      >
        <PioneroCard
          :pionero="pionero"
          :selectable="store.isStaff && selectionMode"
          :selected="selectedIds.has(pioneroKey(pionero))"
          @select="openDetailModal"
          @toggle-select="togglePioneroSelection"
        />
      </div>
    </TransitionGroup>

    <!-- Modal de detalle de pionero -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="selectedPionero"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
          @click.self="closeDetailModal"
        >
        <div class="app-modal-panel detail-modal-panel">
          <div class="detail-hero">
            <button
              type="button"
              class="detail-close-btn"
              aria-label="Cerrar ficha"
              @click="closeDetailModal"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>

            <div class="detail-hero-inner">
              <div class="detail-photo-wrap">
                <button
                  v-if="canOpenPhotoModal"
                  type="button"
                  class="detail-photo-frame app-avatar is-clickable"
                  :aria-label="`Ver fotografía completa de ${selectedPionero.name || 'pionero'}`"
                  @click="openPhotoModal"
                >
                  <img
                    :src="detailPhotoUrl"
                    :alt="`Foto de ${selectedPionero.name}`"
                    referrerpolicy="no-referrer"
                    @error="detailImgFailed = true"
                  />
                </button>
                <div v-else class="detail-photo-frame app-avatar">
                  <span v-if="detailInitials" class="detail-initials" aria-hidden="true">
                    {{ detailInitials }}
                  </span>
                  <i v-else class="fa-solid fa-user" aria-hidden="true"></i>
                </div>
                <span v-if="canOpenPhotoModal" class="detail-photo-zoom-badge" aria-hidden="true">
                  <i class="fa-solid fa-magnifying-glass"></i>
                </span>
              </div>

              <div class="detail-hero-text">
                <h2 id="detail-modal-title" class="detail-name">
                  {{ selectedPionero.name || 'Sin nombre' }}
                </h2>
                <p class="detail-subtitle tabular-nums">
                  <span v-if="selectedPionero.rut">{{ formatRut(selectedPionero.rut) }}</span>
                  <span v-if="selectedPionero.rut && detailAge > 0"> · </span>
                  <span v-if="detailAge > 0">{{ detailAge }} años</span>
                </p>

                <div v-if="selectedPionero.comunidad" class="detail-hero-tags">
                  <span class="detail-community-pill">
                    <i class="fa-solid fa-campground" aria-hidden="true"></i>
                    <span>{{ normalizarComunidad(selectedPionero.comunidad) }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="app-modal-body">
            <!-- Acciones directas en 1 toque -->
            <div class="detail-quick-actions">
              <button
                type="button"
                class="detail-quick-btn"
                :disabled="!detailHasPhone"
                @click="openCall(selectedPionero.telefono)"
              >
                <i class="fa-solid fa-phone" aria-hidden="true"></i>
                <span>Llamar</span>
              </button>

              <button
                type="button"
                class="detail-quick-btn is-wa"
                :disabled="!detailHasPhone"
                @click="openWhatsApp(selectedPionero.telefono)"
              >
                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                class="detail-quick-btn"
                :disabled="!selectedPionero.email"
                @click="openEmail(selectedPionero.email)"
              >
                <i class="fa-solid fa-envelope" aria-hidden="true"></i>
                <span>Correo</span>
              </button>

              <button
                type="button"
                class="detail-quick-btn is-maps"
                :disabled="!detailHasLocation"
                @click="openGoogleMaps(detailLocationTarget)"
              >
                <i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i>
                <span>Google Maps</span>
              </button>
            </div>

            <!-- Lista estructurada de datos completos -->
            <dl class="detail-info-list">
              <div v-if="store.isStaff || selectedPionero.rut" class="detail-info-row">
                <dt>
                  <i class="fa-solid fa-id-card" aria-hidden="true"></i>
                  <span>RUT</span>
                </dt>
                <dd class="tabular-nums">
                  {{ selectedPionero.rut ? formatRut(selectedPionero.rut) : 'No registrado' }}
                </dd>
              </div>

              <div class="detail-info-row">
                <dt>
                  <i class="fa-solid fa-cake-candles" aria-hidden="true"></i>
                  <span>Nacimiento</span>
                </dt>
                <dd class="tabular-nums">
                  {{ formattedBirthDate }}
                  <span v-if="detailAge > 0" class="text-muted-app">({{ detailAge }} años)</span>
                </dd>
              </div>

              <div class="detail-info-row">
                <dt>
                  <i class="fa-solid fa-phone" aria-hidden="true"></i>
                  <span>Teléfono</span>
                </dt>
                <dd class="tabular-nums">
                  {{ selectedPionero.telefono || 'No registrado' }}
                </dd>
              </div>

              <div class="detail-info-row">
                <dt>
                  <i class="fa-solid fa-envelope" aria-hidden="true"></i>
                  <span>Correo</span>
                </dt>
                <dd class="text-break">
                  {{ selectedPionero.email || 'No registrado' }}
                </dd>
              </div>

              <div class="detail-info-row">
                <dt>
                  <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                  <span>Dirección</span>
                </dt>
                <dd>
                  <div>{{ selectedPionero.comuna || 'Sin dirección registrada' }}</div>
                  <div v-if="detailHasCoords" class="detail-coords-note tabular-nums">
                    <i class="fa-solid fa-map-pin" aria-hidden="true"></i>
                    <span>
                      Pin exacto: {{ Number(selectedPionero.coords[0]).toFixed(5) }},
                      {{ Number(selectedPionero.coords[1]).toFixed(5) }}
                    </span>
                  </div>
                </dd>
              </div>
            </dl>

            <!-- Confirmación clara de eliminación -->
            <div v-if="store.isStaff && confirmingDelete" class="delete-confirm-box" role="alert">
              <div class="d-flex align-items-start gap-2">
                <i class="fa-solid fa-triangle-exclamation mt-1" aria-hidden="true"></i>
                <div>
                  <p class="fw-semibold">
                    ¿Eliminar a {{ selectedPionero.name }}?
                  </p>
                  <p class="text-sm-app mt-1">
                    Se borrará su registro de la planilla de Google Sheets. Esta acción no se puede deshacer.
                  </p>
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-3">
                <button
                  type="button"
                  class="btn-app btn-app-ghost btn-app-sm"
                  :disabled="isDeleting"
                  @click="confirmingDelete = false"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  class="btn-app btn-app-danger btn-app-sm"
                  :disabled="isDeleting"
                  @click="confirmDeletePionero"
                >
                  <i
                    class="fa-solid"
                    :class="isDeleting ? 'fa-spinner fa-spin' : 'fa-trash-can'"
                    aria-hidden="true"
                  ></i>
                  <span>{{ isDeleting ? 'Eliminando...' : 'Sí, eliminar' }}</span>
                </button>
              </div>
            </div>
          </div>

          <div
            class="app-modal-footer"
            :class="store.isStaff ? 'justify-content-between' : 'justify-content-end'"
          >
            <button
              v-if="store.isStaff && !confirmingDelete"
              type="button"
              class="btn-app btn-app-danger btn-app-sm"
              :disabled="isDeleting"
              @click="confirmingDelete = true"
            >
              <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
              <span>Eliminar</span>
            </button>
            <span v-else-if="store.isStaff"></span>

            <div class="d-flex align-items-center gap-2">
              <button
                v-if="store.isStaff"
                type="button"
                class="btn-app btn-app-soft btn-app-sm"
                title="Administrar PIN individual de este integrante"
                @click="openPinFromDetail"
              >
                <i class="fa-solid fa-key" aria-hidden="true"></i>
                <span>PIN</span>
              </button>
              <button
                type="button"
                class="btn-app btn-app-ghost btn-app-sm"
                @click="closeDetailModal"
              >
                Cerrar
              </button>
              <button
                v-if="store.isStaff"
                type="button"
                class="btn-app btn-app-primary btn-app-sm"
                @click="openEditFromDetail"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                <span>Editar</span>
              </button>
            </div>
          </div>
        </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal visor de foto estilo WP (tarjeta flotante) -->
    <Teleport to="body">
      <Transition name="photo-viewer">
        <div
          v-if="showPhotoModal && selectedPionero && canOpenPhotoModal"
          class="photo-viewer-backdrop"
          role="dialog"
          aria-modal="true"
          :aria-label="`Fotografía de ${selectedPionero.name || 'pionero'}`"
          @click.self="closePhotoModal"
        >
          <div class="photo-viewer-card" @click.stop>
            <header class="photo-viewer-header">
              <div class="photo-viewer-identity">
                <button
                  type="button"
                  class="photo-viewer-icon-btn"
                  aria-label="Volver a la ficha"
                  @click="closePhotoModal"
                >
                  <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
                </button>
                <div class="photo-viewer-meta">
                  <p class="photo-viewer-name">{{ selectedPionero.name || 'Sin nombre' }}</p>
                  <p class="photo-viewer-sub">
                    {{
                      selectedPionero.comunidad
                        ? normalizarComunidad(selectedPionero.comunidad)
                        : (selectedPionero.etapa || 'Pioner@')
                    }}
                  </p>
                </div>
              </div>

              <div class="photo-viewer-actions">
                <button
                  type="button"
                  class="photo-viewer-zoom-btn tabular-nums"
                  :aria-label="isPhotoZoomed ? 'Reducir zoom' : 'Ampliar fotografía'"
                  @click="togglePhotoZoom"
                >
                  {{ isPhotoZoomed ? '1.6x' : '1x' }}
                </button>
                <button
                  type="button"
                  class="photo-viewer-icon-btn"
                  aria-label="Cerrar visor"
                  @click="closePhotoModal"
                >
                  <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
              </div>
            </header>

            <div class="photo-viewer-stage">
              <img
                :src="detailPhotoFullUrl || detailPhotoUrl"
                :alt="`Fotografía completa de ${selectedPionero.name || 'pionero'}`"
                class="photo-viewer-img"
                :class="{ 'is-zoomed': isPhotoZoomed }"
                referrerpolicy="no-referrer"
                @click="togglePhotoZoom"
              />
            </div>

            <footer class="photo-viewer-footer">
              <span>Toca la foto para zoom · Toca afuera para cerrar</span>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal de confirmación para eliminación múltiple -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="store.isStaff && showBulkDeleteModal"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-delete-title"
          @click.self="closeBulkDeleteModal"
        >
          <div class="app-modal-panel bulk-delete-panel">
            <div class="app-modal-header">
              <div class="d-flex align-items-center gap-2 min-w-0">
                <span class="bulk-delete-icon" aria-hidden="true">
                  <i class="fa-solid fa-triangle-exclamation"></i>
                </span>
                <h2 id="bulk-delete-title" class="text-heading-app mb-0">
                  {{
                    selectedPionerosList.length === 1
                      ? '¿Eliminar 1 pioner@?'
                      : `¿Eliminar ${selectedPionerosList.length} pioner@s?`
                  }}
                </h2>
              </div>
              <button
                type="button"
                class="btn-app btn-app-ghost btn-app-icon"
                aria-label="Cerrar confirmación"
                :disabled="isDeletingBulk"
                @click="closeBulkDeleteModal"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>

            <div class="app-modal-body d-flex flex-column gap-3">
              <p class="text-sm-app text-muted-app mb-0">
                Esta acción eliminará permanentemente {{ selectedPionerosList.length === 1 ? 'este registro' : 'estos registros' }} de la lista y de Google Sheets.
              </p>

              <ul class="bulk-delete-list" aria-label="Pioneros seleccionados para eliminar">
                <li
                  v-for="item in bulkDeletePreviewNames"
                  :key="pioneroKey(item)"
                  class="bulk-delete-item"
                >
                  <i class="fa-solid fa-user" aria-hidden="true"></i>
                  <span class="text-truncate">{{ item.name || 'Sin nombre' }}</span>
                  <span v-if="item.rut" class="bulk-delete-rut tabular-nums">{{ formatRut(item.rut) }}</span>
                </li>
                <li v-if="bulkDeleteExtraCount > 0" class="bulk-delete-more tabular-nums">
                  y {{ bulkDeleteExtraCount }} {{ bulkDeleteExtraCount === 1 ? 'integrante más' : 'integrantes más' }}…
                </li>
              </ul>
            </div>

            <div class="app-modal-footer">
              <button
                type="button"
                class="btn-app btn-app-ghost"
                :disabled="isDeletingBulk"
                @click="closeBulkDeleteModal"
              >
                Cancelar
              </button>
              <button
                type="button"
                class="btn-app btn-app-danger"
                :disabled="isDeletingBulk || selectedPionerosList.length === 0"
                @click="confirmBulkDelete"
              >
                <i
                  class="fa-solid"
                  :class="isDeletingBulk ? 'fa-spinner fa-spin' : 'fa-trash'"
                  aria-hidden="true"
                ></i>
                <span>
                  {{
                    isDeletingBulk
                      ? 'Eliminando...'
                      : `Sí, eliminar (${selectedPionerosList.length})`
                  }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal crear / editar pionero -->
    <PioneroFormModal
      v-if="store.isStaff"
      :show="showFormModal"
      :pionero="editingPionero"
      @close="closeFormModal"
      @saved="handleFormSaved"
    />
  </section>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import {
  calcularEdad,
  formatRut,
  cleanRut,
  openCall,
  openWhatsApp,
  openEmail,
  openGoogleMaps,
  normalizarComunidad,
  claveComunidad,
} from '../utils/helpers';
import { getDriveThumbUrl } from '../utils/image';
import { useBackLayer } from '../utils/backNavigation';
import PioneroCard from './PioneroCard.vue';
import PioneroFormModal from './PioneroFormModal.vue';

const OFFICIAL_COMMUNITIES = ['Kuyenquitral', 'Antumawida', 'Kayisaya', 'Quriqala'];

const STAGE_OPTIONS = [
  { value: 'SENDERO', label: 'Sendero' },
  { value: 'CUMBRE', label: 'Cumbre' },
  { value: 'ENTREGA CRUZ DEL SUR', label: 'Entrega Cruz del Sur' },
  { value: 'CRUZ DEL SUR', label: 'Cruz del Sur' },
];

const store = useAppStore();
const openAccesosModal = inject('openAccesosModal', () => {});

const searchQuery = ref('');
const selectedComunidad = ref('');
const selectedEtapa = ref('');

const selectionMode = ref(false);
const selectedIds = ref(new Set());
const showBulkDeleteModal = ref(false);
const isDeletingBulk = ref(false);

const selectedPionero = ref(null);
const detailImgFailed = ref(false);
const showPhotoModal = ref(false);
const isPhotoZoomed = ref(false);
const confirmingDelete = ref(false);
const isDeleting = ref(false);

const showFormModal = ref(false);
const editingPionero = ref(null);

function pioneroKey(p) {
  return cleanRut(p?.rut) || String(p?.publicId || p?.id || p?.name || '');
}

const comunidadFilterOptions = computed(() => {
  const map = new Map();
  const add = (raw) => {
    const clean = normalizarComunidad(raw);
    if (!clean || clean === 'Sin comunidad') return;
    const key = claveComunidad(clean);
    if (!map.has(key)) map.set(key, clean);
  };
  OFFICIAL_COMMUNITIES.forEach(add);
  (store.comunidades || []).forEach(add);
  return Array.from(map.values());
});

const hasActiveFilters = computed(() =>
  Boolean(searchQuery.value || selectedComunidad.value || selectedEtapa.value)
);

const filteredPioneros = computed(() => {
  const q = searchQuery.value.toLowerCase();
  const qRut = cleanRut(searchQuery.value).toLowerCase();
  const targetComKey = selectedComunidad.value ? claveComunidad(selectedComunidad.value) : '';
  const targetEtapa = selectedEtapa.value ? selectedEtapa.value.toUpperCase() : '';

  return (store.pioneros || [])
    .filter((p) => {
      if (targetComKey && claveComunidad(p.comunidad) !== targetComKey) {
        return false;
      }

      if (targetEtapa) {
        const etapaP = String(p.etapa || '').trim().toUpperCase();
        if (etapaP !== targetEtapa) return false;
      }

      if (q) {
        const nameMatch = String(p.name || '').toLowerCase().includes(q);
        const rutRaw = String(p.rut || '').toLowerCase();
        const rutClean = cleanRut(p.rut).toLowerCase();
        const rutMatch =
          rutRaw.includes(q) || (qRut.length >= 2 && rutClean.includes(qRut));
        const comMatch = String(p.comunidad || '').toLowerCase().includes(q);
        const addrMatch = String(p.comuna || '').toLowerCase().includes(q);
        const emailMatch = String(p.email || '').toLowerCase().includes(q);

        if (!nameMatch && !rutMatch && !comMatch && !addrMatch && !emailMatch) {
          return false;
        }
      }

      return true;
    })
    .slice()
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es'));
});

// Propiedades computadas del modal de detalle
const detailPhotoUrl = computed(() => {
  if (!selectedPionero.value?.photoUrl) return '';
  return getDriveThumbUrl(selectedPionero.value.photoUrl, 700);
});

const detailPhotoFullUrl = computed(() => {
  if (!selectedPionero.value?.photoUrl) return '';
  return getDriveThumbUrl(selectedPionero.value.photoUrl, 1200);
});

const canOpenPhotoModal = computed(() =>
  Boolean(detailPhotoUrl.value && !detailImgFailed.value)
);

const detailInitials = computed(() => {
  const name = String(selectedPionero.value?.name || '').trim();
  if (!name) return '';
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
});

const detailAge = computed(() => calcularEdad(selectedPionero.value?.fechaNacimiento));

const detailHasPhone = computed(() =>
  Boolean(String(selectedPionero.value?.telefono || '').replace(/\D/g, ''))
);

const detailHasCoords = computed(
  () =>
    Array.isArray(selectedPionero.value?.coords) &&
    selectedPionero.value.coords.length >= 2 &&
    !Number.isNaN(Number(selectedPionero.value.coords[0])) &&
    !Number.isNaN(Number(selectedPionero.value.coords[1]))
);

const detailHasLocation = computed(() =>
  Boolean(detailHasCoords.value || String(selectedPionero.value?.comuna || '').trim())
);

const detailLocationTarget = computed(() => {
  if (detailHasCoords.value) return selectedPionero.value.coords;
  return String(selectedPionero.value?.comuna || '').trim();
});

const formattedBirthDate = computed(() => {
  const raw = selectedPionero.value?.fechaNacimiento;
  if (!raw) return 'No registrada';
  const str = String(raw).trim();
  let date = null;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const [y, m, d] = str.slice(0, 10).split('-').map(Number);
    date = new Date(y, m - 1, d);
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(str)) {
    const [d, m, y] = str.split('/').map(Number);
    date = new Date(y, m - 1, d);
  } else {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date || Number.isNaN(date.getTime())) return str;
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
});

const selectedPionerosList = computed(() =>
  (store.pioneros || []).filter((p) => selectedIds.value.has(pioneroKey(p)))
);

const bulkDeletePreviewNames = computed(() => selectedPionerosList.value.slice(0, 5));

const bulkDeleteExtraCount = computed(() =>
  Math.max(0, selectedPionerosList.value.length - bulkDeletePreviewNames.value.length)
);

function resetFilters() {
  searchQuery.value = '';
  selectedComunidad.value = '';
  selectedEtapa.value = '';
}

function toggleSelectionMode() {
  if (!store.isStaff || isDeletingBulk.value) return;
  selectionMode.value = !selectionMode.value;
  if (!selectionMode.value) {
    selectedIds.value = new Set();
    showBulkDeleteModal.value = false;
  }
}

function exitSelectionMode() {
  if (isDeletingBulk.value || !selectionMode.value) return;
  selectionMode.value = false;
  selectedIds.value = new Set();
  showBulkDeleteModal.value = false;
}

function togglePioneroSelection(pionero) {
  const key = pioneroKey(pionero);
  const next = new Set(selectedIds.value);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  selectedIds.value = next;
}

function selectAllVisible() {
  const next = new Set(selectedIds.value);
  filteredPioneros.value.forEach((p) => next.add(pioneroKey(p)));
  selectedIds.value = next;
}

function clearSelection() {
  selectedIds.value = new Set();
  showBulkDeleteModal.value = false;
}

function openBulkDeleteModal() {
  if (!store.isStaff || selectedPionerosList.value.length === 0 || isDeletingBulk.value) return;
  showBulkDeleteModal.value = true;
}

function closeBulkDeleteModal() {
  if (isDeletingBulk.value) return;
  showBulkDeleteModal.value = false;
}

async function confirmBulkDelete() {
  if (!store.isStaff) return;
  const targets = selectedPionerosList.value;
  if (targets.length === 0 || isDeletingBulk.value) return;

  isDeletingBulk.value = true;
  try {
    const result = await store.deletePioneros(targets);
    showBulkDeleteModal.value = false;
    if (result.failed === 0) {
      selectedIds.value = new Set();
      selectionMode.value = false;
    } else {
      selectedIds.value = new Set(result.failedKeys);
    }
  } finally {
    isDeletingBulk.value = false;
  }
}

async function copySelectedField(field, label) {
  const items = (store.pioneros || [])
    .filter((p) => selectedIds.value.has(pioneroKey(p)))
    .map((p) => String(p[field] || '').trim())
    .filter(Boolean);

  if (items.length === 0) {
    store.showToast(`Los integrantes seleccionados no tienen ${label} registrados.`, 'info');
    return;
  }

  try {
    await navigator.clipboard.writeText(items.join(', '));
    store.showToast(`${items.length} ${label} copiados al portapapeles.`, 'success');
  } catch {
    store.showToast('No se pudo copiar al portapapeles en este navegador.', 'error');
  }
}

function openCreateModal() {
  if (!store.isStaff) return;
  editingPionero.value = null;
  showFormModal.value = true;
}

function openDetailModal(pionero) {
  selectedPionero.value = pionero;
  detailImgFailed.value = false;
  showPhotoModal.value = false;
  isPhotoZoomed.value = false;
  confirmingDelete.value = false;
}

function closeDetailModal() {
  if (isDeleting.value) return;
  showPhotoModal.value = false;
  isPhotoZoomed.value = false;
  selectedPionero.value = null;
  confirmingDelete.value = false;
}

function openPhotoModal() {
  if (!canOpenPhotoModal.value) return;
  isPhotoZoomed.value = false;
  showPhotoModal.value = true;
}

function closePhotoModal() {
  showPhotoModal.value = false;
  isPhotoZoomed.value = false;
}

function togglePhotoZoom() {
  isPhotoZoomed.value = !isPhotoZoomed.value;
}

function openPinFromDetail() {
  if (!store.isStaff || !selectedPionero.value) return;
  const query = String(selectedPionero.value.name || '').trim();
  closeDetailModal();
  nextTick(() => {
    openAccesosModal(query);
  });
}

function openEditFromDetail() {
  if (!store.isStaff || !selectedPionero.value) return;
  editingPionero.value = { ...selectedPionero.value };
  showPhotoModal.value = false;
  isPhotoZoomed.value = false;
  selectedPionero.value = null;
  confirmingDelete.value = false;
  showFormModal.value = true;
}

function closeFormModal() {
  showFormModal.value = false;
  editingPionero.value = null;
}

function handleFormSaved() {
  showFormModal.value = false;
  editingPionero.value = null;
}

async function confirmDeletePionero() {
  if (!store.isStaff || !selectedPionero.value || isDeleting.value) return;
  isDeleting.value = true;
  try {
    const keyToDelete = selectedPionero.value.rut || selectedPionero.value.id;
    const ok = await store.deletePionero(keyToDelete);
    if (ok) {
      selectedPionero.value = null;
      confirmingDelete.value = false;
    }
  } finally {
    isDeleting.value = false;
  }
}

function handleKeydown(event) {
  if (event.key !== 'Escape') return;
  if (showBulkDeleteModal.value) {
    closeBulkDeleteModal();
    return;
  }
  if (showPhotoModal.value) {
    closePhotoModal();
    return;
  }
  if (confirmingDelete.value && !isDeleting.value) {
    confirmingDelete.value = false;
    return;
  }
  if (selectedPionero.value && !isDeleting.value) {
    closeDetailModal();
    return;
  }
  if (selectionMode.value && !isDeletingBulk.value) {
    exitSelectionMode();
  }
}

watch(
  () =>
    Boolean(selectedPionero.value) ||
    showFormModal.value ||
    showPhotoModal.value ||
    showBulkDeleteModal.value,
  (isAnyModalOpen) => {
    document.body.style.overflow = isAnyModalOpen ? 'hidden' : '';
  }
);

useBackLayer(selectionMode, exitSelectionMode);
useBackLayer(() => Boolean(selectedPionero.value), closeDetailModal);
useBackLayer(confirmingDelete, () => {
  if (!isDeleting.value) confirmingDelete.value = false;
});
useBackLayer(showPhotoModal, closePhotoModal);
useBackLayer(showFormModal, closeFormModal);
useBackLayer(showBulkDeleteModal, closeBulkDeleteModal);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});
</script>

<style scoped>
.pioneros-view {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.view-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
}

.view-header-copy {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.view-counter {
  font-size: var(--text-sm);
  color: var(--text-muted);
  font-weight: 500;
}

.view-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.filters-bar {
  padding: 0.85rem;
}

.search-field {
  position: relative;
}

.search-field-icon {
  position: absolute;
  left: 0.875rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.search-field-input {
  padding-left: 2.5rem;
  padding-right: 2.3rem;
}

.search-clear-btn {
  position: absolute;
  right: 0.4rem;
  top: 50%;
  transform: translateY(-50%);
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) {
  .search-clear-btn:hover {
    background: var(--surface-soft);
    color: var(--text-main);
  }
}

.filters-active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.65rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--border);
}

.clear-filters-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 0;
  background: transparent;
  padding: 0.2rem 0.4rem;
  border-radius: 6px;
  color: var(--indigo-accent);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) {
  .clear-filters-link:hover {
    background: var(--surface-soft);
    color: var(--indigo-deep);
  }
}

.selection-bar {
  padding: 0.75rem 0.95rem;
}

.selection-count {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--indigo-deep);
}

/* Skeleton de carga */
.skeleton-card {
  padding: 1rem;
}

.skeleton-circle {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: var(--surface-soft);
  flex-shrink: 0;
}

.skeleton-line {
  height: 14px;
  border-radius: 7px;
  background: var(--surface-soft);
}

/* Estados vacíos */
.empty-state {
  padding: 2.5rem 1.25rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.empty-state-icon {
  width: 58px;
  height: 58px;
  border-radius: 16px;
  background: var(--surface-soft);
  color: var(--indigo-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  margin-bottom: 0.35rem;
}

.empty-state p {
  max-width: 42ch;
}

/* Modal de detalle de pionero */
.detail-modal-panel {
  max-width: 560px;
}

.detail-hero {
  position: relative;
  background: linear-gradient(145deg, var(--indigo-deep) 0%, var(--indigo-accent) 68%, var(--indigo-main) 100%);
  color: #FFFFFF;
  padding: 1.35rem 1.25rem 1.25rem;
  border-bottom: 2px solid rgba(255, 215, 0, 0.35);
}

.detail-close-btn {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.1);
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.detail-close-btn:active {
  transform: scale(0.95);
}

@media (hover: hover) {
  .detail-close-btn:hover {
    background: rgba(255, 255, 255, 0.2);
  }
}

.detail-hero-inner {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-right: 2.25rem;
}

.detail-photo-wrap {
  position: relative;
  flex-shrink: 0;
}

.detail-photo-frame {
  width: 88px;
  height: 88px;
  border-width: 3px;
  border-color: var(--gold-bright);
  background: rgba(255, 255, 255, 0.14);
  color: #FFFFFF;
  font-size: 1.5rem;
  padding: 0;
}

.detail-photo-frame.is-clickable {
  cursor: pointer;
  transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.detail-photo-frame.is-clickable:active {
  transform: scale(0.97);
}

.detail-photo-frame.is-clickable:focus-visible {
  outline: 2px solid var(--gold-bright);
  outline-offset: 3px;
}

@media (hover: hover) {
  .detail-photo-frame.is-clickable:hover {
    transform: scale(1.04);
    box-shadow: 0 0 0 4px rgba(255, 215, 0, 0.28);
  }
}

.detail-photo-zoom-badge {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: rgba(46, 8, 84, 0.92);
  border: 1.5px solid rgba(255, 215, 0, 0.78);
  color: var(--gold-bright);
  font-size: 0.68rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}

/* Modal visor de fotografía estilo WP (Índigo Nocturno - Bitácora Estelar) */
.photo-viewer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1080;
  background: rgba(33, 9, 56, 0.74);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.photo-viewer-card {
  width: 100%;
  max-width: 440px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: #1A062E;
  border: 1px solid rgba(255, 215, 0, 0.28);
  box-shadow: 0 24px 60px rgba(18, 4, 34, 0.58), 0 4px 16px rgba(18, 4, 34, 0.32);
  display: flex;
  flex-direction: column;
}

.photo-viewer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0.9rem;
  background: linear-gradient(145deg, var(--indigo-deep) 0%, var(--indigo-accent) 68%, var(--indigo-main) 100%);
  border-bottom: 2px solid rgba(255, 215, 0, 0.35);
}

.photo-viewer-identity {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  flex: 1;
}

.photo-viewer-meta {
  min-width: 0;
}

.photo-viewer-name {
  margin: 0;
  color: #FFFFFF;
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.photo-viewer-sub {
  margin: 0.12rem 0 0;
  color: rgba(255, 248, 220, 0.85);
  font-size: 0.76rem;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.photo-viewer-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
}

.photo-viewer-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.1);
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 180ms cubic-bezier(0.16, 1, 0.3, 1),
              color 180ms cubic-bezier(0.16, 1, 0.3, 1),
              transform 160ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photo-viewer-icon-btn:active {
  transform: scale(0.98);
}

.photo-viewer-icon-btn:focus-visible,
.photo-viewer-zoom-btn:focus-visible {
  outline: 2px solid var(--gold-bright);
  outline-offset: 2px;
}

.photo-viewer-zoom-btn {
  height: 30px;
  padding: 0 0.7rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 215, 0, 0.38);
  background: rgba(255, 215, 0, 0.16);
  color: var(--gold-bright);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 180ms cubic-bezier(0.16, 1, 0.3, 1),
              transform 160ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photo-viewer-zoom-btn:active {
  transform: scale(0.98);
}

@media (hover: hover) {
  .photo-viewer-icon-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    color: #FFFFFF;
  }

  .photo-viewer-zoom-btn:hover {
    background: rgba(255, 215, 0, 0.26);
  }
}

.photo-viewer-stage {
  background: #1A062E;
  padding: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  min-height: 260px;
  max-height: 68dvh;
}

.photo-viewer-img {
  display: block;
  width: 100%;
  max-height: 62dvh;
  object-fit: contain;
  border-radius: 14px;
  border: 1px solid rgba(255, 215, 0, 0.2);
  box-shadow: 0 12px 28px rgba(10, 2, 20, 0.42);
  user-select: none;
  cursor: zoom-in;
  transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.photo-viewer-img.is-zoomed {
  transform: scale(1.65);
  cursor: zoom-out;
}

.photo-viewer-footer {
  padding: 0.65rem 1rem;
  background: #24083F;
  border-top: 1px solid rgba(255, 215, 0, 0.18);
  text-align: center;
  color: rgba(255, 248, 220, 0.78);
  font-size: 0.76rem;
}

.photo-viewer-enter-active {
  transition: opacity 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photo-viewer-leave-active {
  transition: opacity 180ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photo-viewer-enter-from,
.photo-viewer-leave-to {
  opacity: 0;
}

.photo-viewer-enter-active .photo-viewer-card {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
              opacity 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photo-viewer-leave-active .photo-viewer-card {
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1),
              opacity 180ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photo-viewer-enter-from .photo-viewer-card,
.photo-viewer-leave-to .photo-viewer-card {
  opacity: 0;
  transform: scale(0.92) translateY(10px);
}

@media (prefers-reduced-motion: reduce) {
  .detail-photo-frame.is-clickable,
  .photo-viewer-img,
  .photo-viewer-enter-active,
  .photo-viewer-leave-active,
  .photo-viewer-enter-active .photo-viewer-card,
  .photo-viewer-leave-active .photo-viewer-card {
    transition: none;
  }
}

.detail-initials {
  color: var(--gold-bright);
}

.detail-hero-text {
  flex: 1;
  min-width: 0;
}

.detail-name {
  color: #FFFFFF;
  font-size: var(--text-heading);
  line-height: 1.2;
  word-break: break-word;
}

.detail-subtitle {
  margin-top: 0.2rem;
  font-size: var(--text-sm);
  color: rgba(255, 248, 220, 0.88);
  font-weight: 500;
}

.detail-hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.55rem;
}

.detail-community-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.25;
  background: rgba(255, 248, 220, 0.14);
  color: var(--gold-soft);
  border: 1px solid rgba(255, 215, 0, 0.26);
}

.detail-quick-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
  margin-bottom: 1.05rem;
}

@media (min-width: 480px) {
  .detail-quick-actions {
    grid-template-columns: repeat(4, 1fr);
  }
}

.detail-quick-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  min-height: 58px;
  padding: 0.55rem 0.5rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-soft);
  color: var(--indigo-deep);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.detail-quick-btn i {
  font-size: 1.05rem;
}

.detail-quick-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.detail-quick-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.detail-quick-btn.is-wa {
  background: #EDF8F2;
  border-color: rgba(22, 121, 79, 0.26);
  color: #136843;
}

.detail-quick-btn.is-maps {
  background: var(--gold-soft);
  border-color: rgba(230, 184, 0, 0.55);
  color: #6B4D00;
}

@media (hover: hover) {
  .detail-quick-btn:hover:not(:disabled) {
    background: #E7DDF5;
    border-color: var(--border-strong);
  }

  .detail-quick-btn.is-wa:hover:not(:disabled) {
    background: #DCF2E6;
  }

  .detail-quick-btn.is-maps:hover:not(:disabled) {
    background: #FFF1B8;
  }
}

.detail-info-list {
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.detail-info-row {
  display: grid;
  grid-template-columns: 124px 1fr;
  gap: 0.5rem 0.75rem;
  padding: 0.65rem 0;
  border-top: 1px solid var(--border);
  align-items: baseline;
}

.detail-info-row dt {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-muted);
  margin: 0;
}

.detail-info-row dt i {
  width: 16px;
  text-align: center;
  color: var(--indigo-light);
}

.detail-info-row dd {
  margin: 0;
  font-size: var(--text-body);
  color: var(--text-main);
  font-weight: 500;
}

.detail-coords-note {
  margin-top: 0.2rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: var(--text-sm);
  color: var(--success);
  font-weight: 600;
}

.delete-confirm-box {
  margin-top: 1rem;
  padding: 0.9rem 1rem;
  border-radius: var(--radius-md);
  background: var(--danger-soft);
  border: 1px solid rgba(180, 35, 24, 0.28);
  color: var(--danger);
}

/* Modal de confirmación de eliminación múltiple */
.bulk-delete-panel {
  max-width: 460px;
}

.bulk-delete-icon {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  border: 1px solid rgba(180, 35, 24, 0.22);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bulk-delete-list {
  list-style: none;
  margin: 0;
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-md);
  background: var(--bg-app);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.bulk-delete-item {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-main);
  min-width: 0;
}

.bulk-delete-item i {
  color: var(--danger);
  font-size: 0.78rem;
  flex-shrink: 0;
}

.bulk-delete-rut {
  margin-left: auto;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-muted);
  flex-shrink: 0;
}

.bulk-delete-more {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
  padding-top: 0.2rem;
  border-top: 1px solid var(--border);
}

@media (max-width: 479.98px) {
  .detail-hero-inner {
    align-items: flex-start;
  }

  .detail-photo-frame {
    width: 70px;
    height: 70px;
  }

  .detail-info-row {
    grid-template-columns: 1fr;
    gap: 0.15rem;
  }
}
</style>
