<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { cleanRut, formatRut, normalizarComunidad } from '../utils/helpers';
import { useBackLayer } from '../utils/backNavigation';

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  initialSearch: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['close']);
const store = useAppStore();

const searchQuery = ref('');
const statusFilter = ref('all'); // 'all' | 'active' | 'missing' | 'disabled'
const drafts = ref({});
let lockedBody = false;

const TRIVIAL_PINS = new Set([
  '0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999',
  '1234', '4321', '1212', '2026', '2025', '0123', '9876',
]);

function rowKey(row) {
  return cleanRut(row?.rut) || String(row?.publicId || row?.nombre || '');
}

function normalizeActivo(raw) {
  const val = String(raw || '').trim().toUpperCase();
  if (val === 'NO' || val === 'FALSE' || val === '0' || val === 'INACTIVO') return 'NO';
  return 'SI';
}

function isRowActiveWithPin(row) {
  const pin = String(row?.pin || '').trim();
  return normalizeActivo(row?.activo) === 'SI' && /^\d{4,8}$/.test(pin);
}

function syncDrafts(rows) {
  const next = { ...drafts.value };
  (rows || []).forEach((row) => {
    const key = rowKey(row);
    const savedPin = String(row?.pin || '').trim();
    const savedActivo = normalizeActivo(row?.activo);
    if (!next[key]) {
      next[key] = {
        pin: savedPin,
        activo: savedActivo,
        showPin: false,
        saving: false,
        error: '',
        dirty: false,
      };
      return;
    }
    if (!next[key].dirty && !next[key].saving) {
      next[key] = {
        ...next[key],
        pin: savedPin,
        activo: savedActivo,
        error: '',
      };
    }
  });
  drafts.value = next;
}

function getDraft(row) {
  const key = rowKey(row);
  if (!drafts.value[key]) {
    drafts.value[key] = {
      pin: String(row?.pin || '').trim(),
      activo: normalizeActivo(row?.activo),
      showPin: false,
      saving: false,
      error: '',
      dirty: false,
    };
  }
  return drafts.value[key];
}

function updateDraftDirty(row) {
  const d = getDraft(row);
  const savedPin = String(row?.pin || '').trim();
  const savedActivo = normalizeActivo(row?.activo);
  d.dirty = d.pin.trim() !== savedPin || d.activo !== savedActivo;
  d.error = '';
}

function onPinInput(row, event) {
  const d = getDraft(row);
  d.pin = String(event.target.value || '').replace(/\D/g, '').slice(0, 8);
  updateDraftDirty(row);
}

function generateRandomPin(row) {
  let candidate = '';
  for (let i = 0; i < 20; i++) {
    const n = Math.floor(1000 + Math.random() * 9000);
    const str = String(n);
    if (!TRIVIAL_PINS.has(str)) {
      candidate = str;
      break;
    }
  }
  if (!candidate) candidate = String(Math.floor(1000 + Math.random() * 9000));
  const d = getDraft(row);
  d.pin = candidate;
  d.showPin = true;
  updateDraftDirty(row);
}

function toggleShowPin(row) {
  const d = getDraft(row);
  d.showPin = !d.showPin;
}

function toggleActivo(row) {
  const d = getDraft(row);
  d.activo = d.activo === 'SI' ? 'NO' : 'SI';
  updateDraftDirty(row);
}

function statusInfo(row) {
  const activo = normalizeActivo(row?.activo);
  const pin = String(row?.pin || '').trim();
  if (activo === 'NO') return { label: 'Desactivado', cls: 'status-semantic-neutral' };
  if (/^\d{4,8}$/.test(pin)) return { label: 'PIN activo', cls: 'status-semantic-success' };
  return { label: 'Sin PIN', cls: 'status-semantic-warning' };
}

function canCopyInvite(row) {
  const d = getDraft(row);
  return isRowActiveWithPin(row) && !d.dirty && !d.saving;
}

async function copyInvite(row) {
  if (!canCopyInvite(row)) return;
  const firstName = String(row.nombre || 'pioner@').trim().split(/\s+/)[0] || 'pioner@';
  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const msg = `¡Hola ${firstName}! Ya puedes entrar a la Bitácora de la Avanzada Alegre Juventud en ${appUrl}. Elige tu nombre en "Soy Pioner@" y usa tu PIN individual: ${String(row.pin).trim()}`;
  try {
    await navigator.clipboard.writeText(msg);
    store.showToast('Mensaje con PIN copiado al portapapeles.', 'success', 2400);
  } catch {
    store.showToast('No se pudo copiar al portapapeles en este navegador.', 'error');
  }
}

async function saveRow(row) {
  const d = getDraft(row);
  if (d.saving) return;

  const cleanPin = d.pin.trim();
  if (cleanPin !== '' && !/^\d{4,8}$/.test(cleanPin)) {
    d.error = 'El PIN debe ser numérico de 4 a 8 dígitos (o vacío para quitarlo).';
    return;
  }

  d.saving = true;
  d.error = '';
  try {
    const res = await store.saveAccesoStaff({
      rut: row.rut,
      nombre: row.nombre,
      pin: cleanPin,
      activo: d.activo,
    });
    if (res?.ok) {
      d.pin = cleanPin;
      d.dirty = false;
      d.error = '';
      return;
    }
    d.error = res?.message || 'No se pudo guardar el acceso.';
  } finally {
    d.saving = false;
  }
}

const summaryCounts = computed(() => {
  const rows = store.accesos || [];
  let active = 0;
  let missing = 0;
  let disabled = 0;
  rows.forEach((row) => {
    const activo = normalizeActivo(row?.activo);
    const hasValidPin = /^\d{4,8}$/.test(String(row?.pin || '').trim());
    if (activo === 'NO') disabled++;
    else if (hasValidPin) active++;
    else missing++;
  });
  return { total: rows.length, active, missing, disabled };
});

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const filteredRows = computed(() => {
  const q = normalizeSearch(searchQuery.value);
  const qRut = cleanRut(searchQuery.value).toLowerCase();

  return (store.accesos || [])
    .filter((row) => {
      const activo = normalizeActivo(row?.activo);
      const hasValidPin = /^\d{4,8}$/.test(String(row?.pin || '').trim());
      if (statusFilter.value === 'active' && !(activo === 'SI' && hasValidPin)) return false;
      if (statusFilter.value === 'missing' && !(activo === 'SI' && !hasValidPin)) return false;
      if (statusFilter.value === 'disabled' && activo !== 'NO') return false;

      if (!q) return true;
      const nameMatch = normalizeSearch(row.nombre).includes(q);
      const comMatch = normalizeSearch(normalizarComunidad(row.comunidad)).includes(q);
      const rutRaw = String(row.rut || '').toLowerCase();
      const rutClean = cleanRut(row.rut).toLowerCase();
      const rutMatch = rutRaw.includes(q) || (qRut.length >= 2 && rutClean.includes(qRut));
      return nameMatch || comMatch || rutMatch;
    })
    .slice()
    .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'));
});

async function reloadAccesos() {
  await store.fetchAccesosStaff();
}

function handleClose() {
  emit('close');
}

function handleKeydown(event) {
  if (event.key === 'Escape' && props.show) {
    handleClose();
  }
}

watch(
  () => store.accesos,
  (rows) => {
    syncDrafts(rows);
  },
  { immediate: true }
);

watch(
  () => props.show,
  (open) => {
    if (open) {
      searchQuery.value = props.initialSearch || '';
      statusFilter.value = 'all';
      drafts.value = {};
      document.body.style.overflow = 'hidden';
      lockedBody = true;
      store.fetchAccesosStaff();
    } else if (lockedBody) {
      document.body.style.overflow = '';
      lockedBody = false;
    }
  },
  { immediate: true }
);

useBackLayer(() => props.show, handleClose);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  if (lockedBody) {
    document.body.style.overflow = '';
    lockedBody = false;
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-sheet">
      <div
        v-if="show"
        class="app-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="accesos-modal-title"
        @click.self="handleClose"
      >
        <div class="app-modal-panel accesos-modal-panel">
          <div class="app-modal-header accesos-header">
            <div class="min-w-0">
              <div class="d-flex align-items-center gap-2">
                <span class="accesos-header-icon" aria-hidden="true">
                  <i class="fa-solid fa-key"></i>
                </span>
                <h2 id="accesos-modal-title" class="text-heading-app mb-0">
                  PINes de acceso
                </h2>
              </div>
              <p class="accesos-summary tabular-nums">
                {{ summaryCounts.active }} {{ summaryCounts.active === 1 ? 'activo con PIN' : 'activos con PIN' }}
                · {{ summaryCounts.missing }} sin PIN
                <template v-if="summaryCounts.disabled > 0">
                  · {{ summaryCounts.disabled }} desactivados
                </template>
              </p>
            </div>

            <div class="d-flex align-items-center gap-2 flex-shrink-0">
              <button
                type="button"
                class="btn-app btn-app-soft btn-app-sm"
                :disabled="store.isLoadingAccesos"
                @click="reloadAccesos"
              >
                <i
                  class="fa-solid fa-arrows-rotate"
                  :class="{ 'fa-spin': store.isLoadingAccesos }"
                  aria-hidden="true"
                ></i>
                <span class="d-none d-sm-inline">Recargar</span>
              </button>
              <button
                type="button"
                class="btn-app btn-app-ghost btn-app-icon"
                aria-label="Cerrar panel de PINes"
                @click="handleClose"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div class="app-modal-body d-flex flex-column gap-3">
            <!-- Buscador y filtros rápidos -->
            <div class="accesos-toolbar">
              <div class="accesos-search-wrap">
                <i class="fa-solid fa-magnifying-glass accesos-search-icon" aria-hidden="true"></i>
                <input
                  v-model.trim="searchQuery"
                  type="search"
                  class="input-app accesos-search-input"
                  placeholder="Buscar por nombre, comunidad o RUT..."
                  aria-label="Buscar integrante en PINes de acceso"
                />
              </div>

              <div class="filter-chips" role="group" aria-label="Filtrar por estado de PIN">
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': statusFilter === 'all' }"
                  @click="statusFilter = 'all'"
                >
                  Todos ({{ summaryCounts.total }})
                </button>
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': statusFilter === 'active' }"
                  @click="statusFilter = 'active'"
                >
                  Con PIN ({{ summaryCounts.active }})
                </button>
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': statusFilter === 'missing' }"
                  @click="statusFilter = 'missing'"
                >
                  Sin PIN ({{ summaryCounts.missing }})
                </button>
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': statusFilter === 'disabled' }"
                  @click="statusFilter = 'disabled'"
                >
                  Desactivados ({{ summaryCounts.disabled }})
                </button>
              </div>
            </div>

            <!-- Estado de carga -->
            <div
              v-if="store.isLoadingAccesos && store.accesos.length === 0"
              class="accesos-empty"
              role="status"
            >
              <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
              <span>Cargando hoja Accesos desde Google Sheets...</span>
            </div>

            <!-- Estado vacío -->
            <div v-else-if="filteredRows.length === 0" class="accesos-empty">
              <i class="fa-solid fa-user-lock" aria-hidden="true"></i>
              <span>No hay integrantes que coincidan con el filtro actual.</span>
            </div>

            <!-- Lista de tarjetas compactas -->
            <div v-else class="accesos-list">
              <article
                v-for="row in filteredRows"
                :key="rowKey(row)"
                class="acceso-card"
                :class="{
                  'is-dirty': getDraft(row).dirty,
                  'is-disabled': getDraft(row).activo === 'NO',
                }"
              >
                <div class="acceso-card-top">
                  <div class="min-w-0">
                    <h3 class="acceso-name">{{ row.nombre || 'Sin nombre' }}</h3>
                    <div class="acceso-meta">
                      <span v-if="row.comunidad" class="acceso-com-pill">
                        {{ normalizarComunidad(row.comunidad) }}
                      </span>
                      <span v-if="row.rut" class="text-sm-app text-muted-app tabular-nums">
                        {{ formatRut(row.rut) }}
                      </span>
                    </div>
                  </div>

                  <span class="status-semantic flex-shrink-0" :class="statusInfo(row).cls">
                    {{ statusInfo(row).label }}
                  </span>
                </div>

                <div class="acceso-controls">
                  <div class="acceso-pin-group">
                    <div class="acceso-pin-wrap">
                      <input
                        :value="getDraft(row).pin"
                        :type="getDraft(row).showPin ? 'text' : 'password'"
                        inputmode="numeric"
                        pattern="[0-9]*"
                        maxlength="8"
                        placeholder="Sin PIN"
                        class="input-app acceso-pin-input tabular-nums"
                        :aria-label="`PIN individual de ${row.nombre}`"
                        :disabled="getDraft(row).saving"
                        @input="onPinInput(row, $event)"
                      />
                      <button
                        type="button"
                        class="acceso-eye-btn"
                        :aria-label="getDraft(row).showPin ? 'Ocultar PIN' : 'Mostrar PIN'"
                        @click="toggleShowPin(row)"
                      >
                        <i :class="getDraft(row).showPin ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                      </button>
                    </div>

                    <button
                      type="button"
                      class="btn-app btn-app-soft btn-app-sm"
                      title="Generar PIN aleatorio de 4 dígitos"
                      :disabled="getDraft(row).saving"
                      @click="generateRandomPin(row)"
                    >
                      <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
                      <span>Generar</span>
                    </button>
                  </div>

                  <div class="acceso-action-row">
                    <button
                      type="button"
                      class="acceso-toggle-btn"
                      :class="getDraft(row).activo === 'SI' ? 'is-on' : 'is-off'"
                      :disabled="getDraft(row).saving"
                      @click="toggleActivo(row)"
                    >
                      <i
                        class="fa-solid"
                        :class="getDraft(row).activo === 'SI' ? 'fa-toggle-on' : 'fa-toggle-off'"
                        aria-hidden="true"
                      ></i>
                      <span>{{ getDraft(row).activo === 'SI' ? 'Activo: SÍ' : 'Desactivado' }}</span>
                    </button>

                    <div class="d-flex align-items-center gap-2 ms-auto">
                      <button
                        type="button"
                        class="btn-app btn-app-ghost btn-app-sm"
                        :disabled="!canCopyInvite(row)"
                        :title="
                          canCopyInvite(row)
                            ? 'Copiar mensaje listo para enviar por WhatsApp'
                            : 'Guarda un PIN activo para copiar la invitación'
                        "
                        @click="copyInvite(row)"
                      >
                        <i class="fa-regular fa-copy" aria-hidden="true"></i>
                        <span>Copiar invitación</span>
                      </button>

                      <button
                        type="button"
                        class="btn-app btn-app-sm"
                        :class="getDraft(row).dirty ? 'btn-app-gold' : 'btn-app-primary'"
                        :disabled="getDraft(row).saving || !getDraft(row).dirty"
                        @click="saveRow(row)"
                      >
                        <i
                          class="fa-solid"
                          :class="getDraft(row).saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"
                          aria-hidden="true"
                        ></i>
                        <span>{{ getDraft(row).saving ? 'Guardando' : 'Guardar' }}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <p v-if="getDraft(row).error" class="acceso-error" role="alert">
                  <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                  <span>{{ getDraft(row).error }}</span>
                </p>
              </article>
            </div>
          </div>

          <div class="app-modal-footer justify-content-between">
            <span class="text-sm-app text-muted-app">
              Los cambios se guardan directo en la hoja <strong>Accesos</strong>.
            </span>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-sm"
              @click="handleClose"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.accesos-modal-panel {
  max-width: 720px;
}

.accesos-header {
  align-items: center;
  gap: 0.75rem;
}

.accesos-header-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--gold-soft);
  color: var(--gold-dark);
  border: 1px solid rgba(230, 184, 0, 0.35);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.accesos-summary {
  margin: 0.25rem 0 0;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.accesos-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.accesos-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.accesos-search-icon {
  position: absolute;
  left: 0.85rem;
  color: var(--text-muted);
  pointer-events: none;
  font-size: 0.9rem;
}

.accesos-search-input {
  padding-left: 2.35rem;
}

.filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.filter-chip {
  min-height: 34px;
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-pill);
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

.filter-chip:hover {
  border-color: var(--border-strong);
  color: var(--indigo-deep);
}

.filter-chip.is-active {
  background: var(--indigo-deep);
  border-color: var(--indigo-deep);
  color: var(--gold-bright);
}

.filter-chip:focus-visible {
  outline: 2px solid var(--indigo-light);
  outline-offset: 2px;
}

.filter-chip:active {
  transform: scale(0.98);
}

.accesos-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  padding: 2rem 1rem;
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  border: 1px dashed var(--border-strong);
  color: var(--text-muted);
  font-size: var(--text-sm);
  text-align: center;
}

.accesos-empty i {
  font-size: 1.35rem;
  color: var(--indigo-accent);
}

.accesos-list {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.acceso-card {
  padding: 0.85rem 0.95rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  transition: border-color var(--dur-fast) var(--ease-out),
              box-shadow var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out);
}

.acceso-card.is-dirty {
  border-color: var(--gold-main);
  box-shadow: 0 0 0 3px rgba(230, 184, 0, 0.14);
}

.acceso-card.is-disabled {
  background: var(--bg-app);
}

.acceso-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.65rem;
}

.acceso-name {
  font-family: var(--font-display);
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text-main);
  line-height: 1.25;
}

.acceso-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.25rem;
}

.acceso-com-pill {
  padding: 0.12rem 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  color: var(--indigo-accent);
  font-size: 0.75rem;
  font-weight: 600;
}

.acceso-controls {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.acceso-pin-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.acceso-pin-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 145px;
  max-width: 220px;
}

.acceso-pin-input {
  min-height: 38px;
  padding-right: 2.5rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.acceso-pin-input::placeholder {
  letter-spacing: normal;
  font-weight: 400;
}

.acceso-eye-btn {
  position: absolute;
  right: 0.25rem;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.acceso-eye-btn:hover {
  background: var(--surface-soft);
  color: var(--indigo-deep);
}

.acceso-action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.acceso-toggle-btn {
  min-height: 34px;
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: var(--text-sm);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.acceso-toggle-btn.is-on {
  color: var(--success);
  border-color: rgba(22, 121, 79, 0.28);
  background: var(--success-soft);
}

.acceso-toggle-btn.is-off {
  color: var(--text-muted);
  background: var(--bg-app);
}

.acceso-toggle-btn:active {
  transform: scale(0.98);
}

.acceso-error {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--danger);
  font-size: var(--text-sm);
  font-weight: 500;
}
</style>
