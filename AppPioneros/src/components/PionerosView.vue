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

      <div class="view-header-actions">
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
              placeholder="Buscar por nombre, RUT, comunidad o dirección..."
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
      <div v-if="selectionMode" class="selection-bar app-card-soft">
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
              :disabled="selectedIds.size === 0"
              @click="copySelectedField('email', 'correos')"
            >
              <i class="fa-solid fa-envelope" aria-hidden="true"></i>
              <span>Copiar correos</span>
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
        Agrega el primer integrante de la Avanzada para llevar sus datos, foto y ubicación exacta en el mapa.
      </p>
      <button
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
          :selectable="selectionMode"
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
              <div class="detail-photo-frame app-avatar">
                <img
                  v-if="detailPhotoUrl && !detailImgFailed"
                  :src="detailPhotoUrl"
                  :alt="`Foto de ${selectedPionero.name}`"
                  referrerpolicy="no-referrer"
                  @error="detailImgFailed = true"
                />
                <span v-else-if="detailInitials" class="detail-initials" aria-hidden="true">
                  {{ detailInitials }}
                </span>
                <i v-else class="fa-solid fa-user" aria-hidden="true"></i>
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

                <div class="detail-hero-tags">
                  <span class="detail-stage-pill" :class="detailStageMeta.className">
                    <i class="fa-solid" :class="detailStageMeta.icon" aria-hidden="true"></i>
                    <span>{{ detailStageMeta.label }}</span>
                  </span>
                  <span v-if="selectedPionero.comunidad" class="detail-community-pill">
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
              <div class="detail-info-row">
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

              <div v-if="selectedPionero.promesa" class="detail-info-row">
                <dt>
                  <i class="fa-solid fa-award" aria-hidden="true"></i>
                  <span>Promesa</span>
                </dt>
                <dd>
                  {{ selectedPionero.promesa }}
                  <span v-if="selectedPionero.lugarPromesa" class="text-muted-app">
                    · {{ selectedPionero.lugarPromesa }}
                  </span>
                </dd>
              </div>
            </dl>

            <!-- Confirmación clara de eliminación -->
            <div v-if="confirmingDelete" class="delete-confirm-box" role="alert">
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

          <div class="app-modal-footer justify-content-between">
            <button
              v-if="!confirmingDelete"
              type="button"
              class="btn-app btn-app-danger btn-app-sm"
              :disabled="isDeleting"
              @click="confirmingDelete = true"
            >
              <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
              <span>Eliminar</span>
            </button>
            <span v-else></span>

            <div class="d-flex align-items-center gap-2">
              <button
                type="button"
                class="btn-app btn-app-ghost btn-app-sm"
                @click="closeDetailModal"
              >
                Cerrar
              </button>
              <button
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

    <!-- Modal crear / editar pionero -->
    <PioneroFormModal
      :show="showFormModal"
      :pionero="editingPionero"
      @close="closeFormModal"
      @saved="handleFormSaved"
    />
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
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

const searchQuery = ref('');
const selectedComunidad = ref('');
const selectedEtapa = ref('');

const selectionMode = ref(false);
const selectedIds = ref(new Set());

const selectedPionero = ref(null);
const detailImgFailed = ref(false);
const confirmingDelete = ref(false);
const isDeleting = ref(false);

const showFormModal = ref(false);
const editingPionero = ref(null);

function pioneroKey(p) {
  return cleanRut(p?.rut) || String(p?.id || p?.name || '');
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
        const etapaP = String(p.etapa || 'SENDERO').trim().toUpperCase();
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

const detailStageMeta = computed(() => {
  const raw = String(selectedPionero.value?.etapa || 'SENDERO').trim().toUpperCase();
  if (raw === 'CRUZ DEL SUR') {
    return { label: 'Cruz del Sur', className: 'stage-cruz', icon: 'fa-award' };
  }
  if (raw === 'ENTREGA CRUZ DEL SUR') {
    return { label: 'Entrega Cruz del Sur', className: 'stage-entrega', icon: 'fa-star' };
  }
  if (raw === 'CUMBRE') {
    return { label: 'Cumbre', className: 'stage-cumbre', icon: 'fa-mountain' };
  }
  return { label: 'Sendero', className: 'stage-sendero', icon: 'fa-compass' };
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

function resetFilters() {
  searchQuery.value = '';
  selectedComunidad.value = '';
  selectedEtapa.value = '';
}

function toggleSelectionMode() {
  selectionMode.value = !selectionMode.value;
  if (!selectionMode.value) {
    selectedIds.value = new Set();
  }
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
  editingPionero.value = null;
  showFormModal.value = true;
}

function openDetailModal(pionero) {
  selectedPionero.value = pionero;
  detailImgFailed.value = false;
  confirmingDelete.value = false;
}

function closeDetailModal() {
  if (isDeleting.value) return;
  selectedPionero.value = null;
  confirmingDelete.value = false;
}

function openEditFromDetail() {
  if (!selectedPionero.value) return;
  editingPionero.value = { ...selectedPionero.value };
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
  if (!selectedPionero.value || isDeleting.value) return;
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
  if (event.key === 'Escape' && selectedPionero.value && !isDeleting.value) {
    closeDetailModal();
  }
}

watch(
  () => Boolean(selectedPionero.value) || showFormModal.value,
  (isAnyModalOpen) => {
    document.body.style.overflow = isAnyModalOpen ? 'hidden' : '';
  }
);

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

.detail-photo-frame {
  width: 88px;
  height: 88px;
  border-width: 3px;
  border-color: var(--gold-bright);
  background: rgba(255, 255, 255, 0.14);
  color: #FFFFFF;
  font-size: 1.5rem;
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

.detail-stage-pill,
.detail-community-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.25;
}

.detail-stage-pill.stage-sendero,
.detail-stage-pill.stage-cumbre {
  background: rgba(255, 255, 255, 0.16);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.24);
}

.detail-stage-pill.stage-entrega,
.detail-stage-pill.stage-cruz {
  background: var(--gold-bright);
  color: var(--indigo-deep);
}

.detail-community-pill {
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
