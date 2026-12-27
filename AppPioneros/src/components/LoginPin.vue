<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { getLoginRosterApi } from '../services/api';
import { normalizarComunidad } from '../utils/helpers';

const LOGIN_MODE_KEY = 'app_pioneros_login_mode_v1';

const store = useAppStore();
const logoUrl = `${import.meta.env.BASE_URL}logo.png`;

function readSavedMode() {
  try {
    return localStorage.getItem(LOGIN_MODE_KEY) === 'staff' ? 'staff' : 'beneficiario';
  } catch {
    return 'beneficiario';
  }
}

const loginMode = ref(readSavedMode());
const pinInput = ref('');
const showPin = ref(false);

// Estado del selector público de beneficiarios
const roster = ref([]);
const rosterLoading = ref(false);
const rosterStatus = ref('idle'); // 'idle' | 'success' | 'legacy' | 'error'
const rosterError = ref('');
const rosterSearch = ref('');
const selectedPublicId = ref('');

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const filteredRoster = computed(() => {
  const q = normalizeSearch(rosterSearch.value);
  if (!q) return roster.value;
  return roster.value.filter((item) => {
    const nameMatch = normalizeSearch(item.nombre).includes(q);
    const comMatch = normalizeSearch(normalizarComunidad(item.comunidad)).includes(q);
    return nameMatch || comMatch;
  });
});

const groupedRoster = computed(() => {
  const groups = new Map();
  filteredRoster.value.forEach((item) => {
    const comLabel = item.comunidad ? normalizarComunidad(item.comunidad) : 'Sin comunidad';
    if (!groups.has(comLabel)) groups.set(comLabel, []);
    groups.get(comLabel).push(item);
  });

  return Array.from(groups.entries())
    .sort(([a], [b]) => {
      if (a === 'Sin comunidad') return 1;
      if (b === 'Sin comunidad') return -1;
      return a.localeCompare(b, 'es');
    })
    .map(([comunidad, items]) => ({
      comunidad,
      items: items.slice().sort((x, y) =>
        String(x.nombre || '').localeCompare(String(y.nombre || ''), 'es')
      ),
    }));
});

const selectedRosterItem = computed(
  () => roster.value.find((item) => item.publicId === selectedPublicId.value) || null
);

const canSubmitBeneficiario = computed(
  () =>
    !store.isVerifyingPin &&
    !rosterLoading.value &&
    Boolean(selectedPublicId.value) &&
    Boolean(selectedRosterItem.value?.hasPin) &&
    Boolean(pinInput.value.trim())
);

async function loadRoster(force = false) {
  if (rosterLoading.value) return;
  if (!force && rosterStatus.value === 'success' && roster.value.length > 0) return;

  rosterLoading.value = true;
  rosterError.value = '';
  try {
    const res = await getLoginRosterApi();
    if (res.status === 'success') {
      roster.value = Array.isArray(res.data) ? res.data : [];
      rosterStatus.value = 'success';
      if (
        selectedPublicId.value &&
        !roster.value.some((item) => item.publicId === selectedPublicId.value)
      ) {
        selectedPublicId.value = '';
      }
      return;
    }

    roster.value = [];
    rosterStatus.value = res.status === 'legacy' ? 'legacy' : 'error';
    rosterError.value = res.message || 'No se pudo cargar la lista de pioner@s.';
  } catch {
    roster.value = [];
    rosterStatus.value = 'error';
    rosterError.value = 'No se pudo conectar con Google Apps Script. Revisa tu conexión.';
  } finally {
    rosterLoading.value = false;
  }
}

function switchMode(nextMode) {
  if (nextMode !== 'beneficiario' && nextMode !== 'staff') return;
  if (loginMode.value === nextMode) return;
  loginMode.value = nextMode;
  pinInput.value = '';
  showPin.value = false;
  store.authError = '';
  try {
    localStorage.setItem(LOGIN_MODE_KEY, nextMode);
  } catch {
    // Ignorar errores de almacenamiento privado
  }
  if (nextMode === 'beneficiario' && rosterStatus.value !== 'success') {
    loadRoster(false);
  }
}

watch(filteredRoster, (list) => {
  if (
    rosterSearch.value.trim() &&
    list.length === 1 &&
    selectedPublicId.value !== list[0].publicId
  ) {
    selectedPublicId.value = list[0].publicId;
  }
});

watch(selectedPublicId, () => {
  pinInput.value = '';
  store.authError = '';
});

async function handleSubmit() {
  if (store.isVerifyingPin) return;

  if (loginMode.value === 'beneficiario') {
    if (!canSubmitBeneficiario.value) return;
    const result = await store.loginAsBeneficiario(selectedPublicId.value, pinInput.value);
    if (!result.ok) {
      pinInput.value = '';
    }
    return;
  }

  const result = await store.loginWithPin(pinInput.value);
  if (!result.ok) {
    pinInput.value = '';
  }
}

onMounted(() => {
  if (loginMode.value === 'beneficiario') {
    loadRoster(false);
  }
});
</script>

<template>
  <div class="login-stage">
    <main class="login-card app-card">
      <div class="login-accent-bar" aria-hidden="true"></div>

      <div class="login-body">
        <div class="login-brand">
          <img
            :src="logoUrl"
            alt="Insignia Avanzada Alegre Juventud"
            class="login-logo"
            width="84"
            height="84"
          />
          <h1 class="login-title">Alegre Juventud</h1>
          <p class="login-subtitle">
            {{
              loginMode === 'beneficiario'
                ? 'Bitácora de Pioneras y Pioneros'
                : 'Bitácora del equipo de Pioneros'
            }}
          </p>
        </div>

        <!-- Selector de perfil de acceso -->
        <div class="role-tabs" role="tablist" aria-label="Tipo de acceso">
          <button
            type="button"
            role="tab"
            class="role-tab"
            :class="{ 'is-active': loginMode === 'beneficiario' }"
            :aria-selected="loginMode === 'beneficiario'"
            @click="switchMode('beneficiario')"
          >
            <i class="fa-solid fa-compass" aria-hidden="true"></i>
            <span>Soy Pioner@</span>
          </button>

          <button
            type="button"
            role="tab"
            class="role-tab"
            :class="{ 'is-active': loginMode === 'staff' }"
            :aria-selected="loginMode === 'staff'"
            @click="switchMode('staff')"
          >
            <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
            <span>Equipo Staff</span>
          </button>
        </div>

        <!-- MODO BENEFICIARIO -->
        <form
          v-if="loginMode === 'beneficiario'"
          class="login-form"
          novalidate
          @submit.prevent="handleSubmit"
        >
          <div v-if="rosterLoading" class="roster-status-box" role="status">
            <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
            <span>Cargando lista de integrantes...</span>
          </div>

          <div v-else-if="rosterStatus === 'legacy'" class="roster-notice is-warning" role="status">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
            <div>
              <p class="fw-semibold">Falta actualizar Google Apps Script</p>
              <p class="text-sm-app mt-1">
                {{ rosterError || 'Despliega la nueva versión de backend/code.gs para activar el ingreso de pioner@s.' }}
              </p>
              <button
                type="button"
                class="btn-app btn-app-soft btn-app-sm mt-2"
                @click="switchMode('staff')"
              >
                <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
                <span>Ir a Equipo Staff</span>
              </button>
            </div>
          </div>

          <div v-else-if="rosterStatus === 'error'" class="roster-notice is-danger" role="alert">
            <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
            <div>
              <p class="text-sm-app">{{ rosterError }}</p>
              <button
                type="button"
                class="btn-app btn-app-soft btn-app-sm mt-2"
                @click="loadRoster(true)"
              >
                <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
                <span>Reintentar</span>
              </button>
            </div>
          </div>

          <template v-else>
            <div v-if="roster.length > 6" class="roster-search-wrap">
              <label for="roster-search-input" class="label-app">Buscar mi nombre</label>
              <div class="pin-field-wrap">
                <i class="fa-solid fa-magnifying-glass roster-search-icon" aria-hidden="true"></i>
                <input
                  id="roster-search-input"
                  v-model.trim="rosterSearch"
                  type="search"
                  class="input-app roster-search-input"
                  placeholder="Filtrar por nombre o comunidad..."
                  :disabled="store.isVerifyingPin"
                />
              </div>
            </div>

            <div>
              <label for="beneficiario-select" class="label-app">Selecciona tu nombre</label>
              <select
                id="beneficiario-select"
                v-model="selectedPublicId"
                class="select-app"
                :disabled="store.isVerifyingPin || roster.length === 0"
              >
                <option value="">
                  {{
                    roster.length === 0
                      ? 'No hay integrantes disponibles'
                      : filteredRoster.length === 0
                        ? 'Sin coincidencias con tu búsqueda'
                        : 'Elige tu nombre en la lista...'
                  }}
                </option>
                <optgroup
                  v-for="group in groupedRoster"
                  :key="group.comunidad"
                  :label="group.comunidad"
                >
                  <option
                    v-for="item in group.items"
                    :key="item.publicId"
                    :value="item.publicId"
                  >
                    {{ item.nombre }}{{ item.hasPin ? '' : ' (sin PIN)' }}
                  </option>
                </optgroup>
              </select>
            </div>

            <div
              v-if="selectedRosterItem && !selectedRosterItem.hasPin"
              class="roster-notice is-warning"
              role="status"
            >
              <i class="fa-solid fa-key" aria-hidden="true"></i>
              <p class="text-sm-app">
                Tu perfil aún no tiene PIN individual asignado. Pídeselo a un adulto del equipo Staff.
              </p>
            </div>

            <div v-else>
              <label for="beneficiario-pin-input" class="label-app">Tu PIN individual</label>
              <div class="pin-field-wrap">
                <input
                  id="beneficiario-pin-input"
                  v-model="pinInput"
                  :type="showPin ? 'text' : 'password'"
                  inputmode="numeric"
                  pattern="[0-9]*"
                  maxlength="8"
                  autocomplete="one-time-code"
                  placeholder="Ingresa tu PIN numérico"
                  class="input-app pin-input tabular-nums"
                  :disabled="store.isVerifyingPin || !selectedPublicId"
                />
                <button
                  type="button"
                  class="pin-toggle-btn"
                  :aria-label="showPin ? 'Ocultar PIN' : 'Mostrar PIN'"
                  @click="showPin = !showPin"
                >
                  <i :class="showPin ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                </button>
              </div>
            </div>

            <div v-if="store.authError" class="login-error" role="alert">
              <i class="fa-solid fa-circle-exclamation"></i>
              <span>{{ store.authError }}</span>
            </div>

            <button
              type="submit"
              class="btn-app btn-app-primary w-100 login-submit"
              :disabled="!canSubmitBeneficiario"
            >
              <i
                v-if="store.isVerifyingPin"
                class="fa-solid fa-spinner fa-spin"
                aria-hidden="true"
              ></i>
              <i v-else class="fa-solid fa-compass" aria-hidden="true"></i>
              <span>{{ store.isVerifyingPin ? 'Verificando PIN...' : 'Entrar a mi bitácora' }}</span>
            </button>
          </template>
        </form>

        <!-- MODO STAFF -->
        <form v-else class="login-form" novalidate @submit.prevent="handleSubmit">
          <div>
            <label for="staff-pin-input" class="label-app">PIN de acceso del staff</label>
            <div class="pin-field-wrap">
              <input
                id="staff-pin-input"
                v-model="pinInput"
                :type="showPin ? 'text' : 'password'"
                inputmode="numeric"
                pattern="[0-9]*"
                autocomplete="one-time-code"
                placeholder="Ingresa el PIN numérico"
                class="input-app pin-input tabular-nums"
                :disabled="store.isVerifyingPin"
                autofocus
              />
              <button
                type="button"
                class="pin-toggle-btn"
                :aria-label="showPin ? 'Ocultar PIN' : 'Mostrar PIN'"
                @click="showPin = !showPin"
              >
                <i :class="showPin ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
              </button>
            </div>
          </div>

          <div v-if="store.authError" class="login-error" role="alert">
            <i class="fa-solid fa-circle-exclamation"></i>
            <span>{{ store.authError }}</span>
          </div>

          <button
            type="submit"
            class="btn-app btn-app-primary w-100 login-submit"
            :disabled="store.isVerifyingPin || !pinInput.trim()"
          >
            <i
              v-if="store.isVerifyingPin"
              class="fa-solid fa-spinner fa-spin"
              aria-hidden="true"
            ></i>
            <i v-else class="fa-solid fa-key" aria-hidden="true"></i>
            <span>{{ store.isVerifyingPin ? 'Verificando PIN...' : 'Ingresar a la bitácora' }}</span>
          </button>
        </form>

        <p class="login-note text-sm-app text-muted-app">
          El acceso queda guardado en este dispositivo para usar la app en terreno desde iPhone, Android o computador.
        </p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.login-stage {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(1.25rem + var(--safe-top)) 1rem calc(1.5rem + var(--safe-bottom));
  background:
    radial-gradient(circle at 18% 12%, rgba(75, 0, 130, 0.14) 0%, transparent 45%),
    radial-gradient(circle at 86% 88%, rgba(230, 184, 0, 0.16) 0%, transparent 42%),
    var(--bg-app);
}

.login-card {
  width: 100%;
  max-width: 430px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

.login-accent-bar {
  height: 6px;
  background: linear-gradient(90deg, var(--indigo-deep) 0%, var(--indigo-light) 55%, var(--gold-bright) 100%);
}

.login-body {
  padding: 1.9rem 1.4rem 1.65rem;
}

.login-brand {
  text-align: center;
  margin-bottom: 1.35rem;
}

.login-logo {
  width: 80px;
  height: 80px;
  object-fit: contain;
  margin: 0 auto 0.8rem;
  display: block;
  filter: drop-shadow(0 6px 14px rgba(46, 8, 84, 0.14));
}

.login-title {
  font-size: 1.65rem;
  font-weight: 800;
  color: var(--indigo-deep);
  margin-bottom: 0.25rem;
}

.login-subtitle {
  font-size: var(--text-body);
  color: var(--text-muted);
}

.role-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.3rem;
  padding: 0.28rem;
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  margin-bottom: 1.25rem;
}

.role-tab {
  min-height: 42px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              box-shadow var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.role-tab:hover:not(.is-active) {
  color: var(--indigo-deep);
  background: rgba(255, 255, 255, 0.55);
}

.role-tab.is-active {
  background: var(--indigo-deep);
  color: var(--gold-bright);
  box-shadow: var(--shadow-xs);
}

.role-tab:focus-visible {
  outline: 2px solid var(--indigo-light);
  outline-offset: 2px;
}

.role-tab:active {
  transform: scale(0.98);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.roster-status-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  padding: 1.2rem 1rem;
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  color: var(--indigo-accent);
  font-size: var(--text-sm);
  font-weight: 600;
}

.roster-notice {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.8rem 0.9rem;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  line-height: 1.45;
}

.roster-notice i {
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.roster-notice.is-warning {
  background: var(--warning-soft);
  border: 1px solid rgba(154, 103, 0, 0.28);
  color: var(--warning);
}

.roster-notice.is-danger {
  background: var(--danger-soft);
  border: 1px solid rgba(180, 35, 24, 0.22);
  color: var(--danger);
}

.roster-search-icon {
  position: absolute;
  left: 0.85rem;
  color: var(--text-muted);
  pointer-events: none;
  font-size: 0.9rem;
}

.roster-search-input {
  padding-left: 2.35rem;
}

.pin-field-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.pin-input {
  padding-right: 3rem;
  min-height: 48px;
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: 0.18em;
}

.pin-input::placeholder {
  letter-spacing: normal;
  font-size: var(--text-body);
  font-weight: 400;
}

.pin-toggle-btn {
  position: absolute;
  right: 0.35rem;
  width: 40px;
  height: 40px;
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

.pin-toggle-btn:hover {
  background: var(--surface-soft);
  color: var(--indigo-deep);
}

.pin-toggle-btn:focus-visible {
  outline: 2px solid var(--indigo-light);
  outline-offset: 1px;
}

.login-error {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.7rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  border: 1px solid rgba(180, 35, 24, 0.2);
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.4;
}

.login-error i {
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.login-submit {
  min-height: 48px;
  font-size: 1rem;
}

.login-note {
  margin-top: 1.25rem;
  text-align: center;
  line-height: 1.45;
}
</style>
