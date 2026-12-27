<script setup>
import { ref, computed, watch, nextTick, provide, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from './stores/useAppStore';
import { initMobileBackNavigation } from './utils/backNavigation';
import LoginPin from './components/LoginPin.vue';
import DashboardView from './components/DashboardView.vue';
import PionerosView from './components/PionerosView.vue';
import CicloView from './components/CicloView.vue';
import ProgresionView from './components/ProgresionView.vue';
import MapaUnidadView from './components/MapaUnidadView.vue';
import ChangeOwnPinModal from './components/ChangeOwnPinModal.vue';
import AccesosPinModal from './components/AccesosPinModal.vue';

const store = useAppStore();
const logoUrl = `${import.meta.env.BASE_URL}logo.png`;

const navItems = [
  { id: 'dashboard', label: 'Inicio', icon: 'fa-solid fa-house' },
  { id: 'pioneros', label: 'Pioner@s', icon: 'fa-solid fa-users' },
  { id: 'ciclo', label: 'Ciclo', icon: 'fa-solid fa-compass' },
  { id: 'progresion', label: 'Progresión', icon: 'fa-solid fa-award' },
  { id: 'mapa', label: 'Mapa', icon: 'fa-solid fa-map-location-dot' },
];

const tabOrder = navItems.map((item) => item.id);
const viewTransitionName = ref('view-forward');
const mainEl = ref(null);

const mobileBottomItems = navItems.slice(0, 4);

const viewMap = {
  dashboard: DashboardView,
  pioneros: PionerosView,
  ciclo: CicloView,
  progresion: ProgresionView,
  mapa: MapaUnidadView,
};

const currentView = computed(() => viewMap[store.activeTab] || DashboardView);

const showChangePinModal = ref(false);
const showAccesosModal = ref(false);
const accesosInitialQuery = ref('');

function openChangePinModal() {
  if (!store.isBeneficiario) return;
  showChangePinModal.value = true;
}

function closeChangePinModal() {
  showChangePinModal.value = false;
}

function openAccesosModal(initialQuery = '') {
  if (!store.isStaff) return;
  accesosInitialQuery.value = String(initialQuery || '').trim();
  showAccesosModal.value = true;
}

function closeAccesosModal() {
  showAccesosModal.value = false;
}

provide('openChangePinModal', openChangePinModal);
provide('openAccesosModal', openAccesosModal);

const profileFullName = computed(
  () => String(store.beneficiarioName || store.myPionero?.name || 'Pioner@').trim() || 'Pioner@'
);

const profileShortName = computed(() => {
  const parts = profileFullName.value.split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).join(' ') || 'Pioner@';
});

const profileFirstName = computed(() => {
  const parts = profileFullName.value.split(/\s+/).filter(Boolean);
  return parts[0] || 'Pioner@';
});

watch(
  () => store.isAuthenticated,
  (auth) => {
    if (!auth) {
      showChangePinModal.value = false;
      showAccesosModal.value = false;
    }
  }
);

let backNavController = null;

function resetScrollTop() {
  if (typeof window === 'undefined') return;
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  if (mainEl.value) {
    mainEl.value.scrollTop = 0;
  }
}

watch(
  () => store.activeTab,
  (nextTab, prevTab) => {
    backNavController?.recordTabChange(prevTab, nextTab);

    const nextIdx = tabOrder.indexOf(nextTab);
    const prevIdx = tabOrder.indexOf(prevTab);
    viewTransitionName.value = nextIdx < prevIdx ? 'view-backward' : 'view-forward';

    resetScrollTop();
    nextTick(() => {
      requestAnimationFrame(resetScrollTop);
    });
  }
);

onMounted(() => {
  if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }

  backNavController = initMobileBackNavigation({
    getActiveTab: () => store.activeTab,
    setActiveTab: (tab) => store.setActiveTab(tab),
    isAuthenticated: () => store.isAuthenticated,
    showExitToast: () =>
      store.showToast('Desliza o pulsa atrás otra vez para salir', 'info', 2500),
  });

  if (store.isAuthenticated) {
    store.syncAll(true);
  }
});

onBeforeUnmount(() => {
  backNavController?.cleanup();
});
</script>

<template>
  <Transition name="view-fade" mode="out-in">
    <LoginPin v-if="!store.isAuthenticated" key="auth-login" />

    <div v-else key="app-shell" class="app-shell">
    <!-- Sidebar fija en Desktop (>= 992px) -->
    <aside class="app-sidebar" aria-label="Navegación principal">
      <div class="app-sidebar-brand">
        <img :src="logoUrl" alt="Logo Alegre Juventud" width="46" height="46" />
        <div>
          <div class="app-sidebar-title">Alegre Juventud</div>
          <div class="app-sidebar-sub">Avanzada de Pioneros</div>
        </div>
      </div>

      <div class="app-sidebar-role" :class="{ 'is-beneficiario': store.isBeneficiario }">
        <i
          :class="store.isStaff ? 'fa-solid fa-shield-halved' : 'fa-solid fa-compass'"
          aria-hidden="true"
        ></i>
        <span class="app-sidebar-role-name">
          {{ store.isStaff ? 'Equipo Staff' : profileShortName }}
        </span>
        <span v-if="store.isBeneficiario" class="app-sidebar-role-tag">Pioner@</span>
      </div>

      <nav class="app-sidebar-nav">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="app-sidebar-link"
          :class="{ 'is-active': store.activeTab === item.id }"
          :aria-current="store.activeTab === item.id ? 'page' : undefined"
          @click="store.setActiveTab(item.id)"
        >
          <i :class="item.icon" aria-hidden="true"></i>
          <span>{{ item.label }}</span>
          <span
            v-if="item.id === 'progresion' && store.isStaff && store.unreadBitacoraCount > 0"
            class="nav-unread-badge tabular-nums"
            :title="`${store.unreadBitacoraCount} ${store.unreadBitacoraCount === 1 ? 'nuevo apunte' : 'nuevos apuntes'} en Bitácora Personal`"
          >
            {{ store.unreadBitacoraCount }}
          </span>
        </button>
      </nav>

      <div class="app-sidebar-footer">
        <button
          v-if="store.isBeneficiario"
          type="button"
          class="app-sidebar-action"
          @click="openChangePinModal"
        >
          <i class="fa-solid fa-key" aria-hidden="true"></i>
          <span>Cambiar mi PIN</span>
        </button>

        <button
          v-if="store.isStaff"
          type="button"
          class="app-sidebar-action"
          @click="openAccesosModal('')"
        >
          <i class="fa-solid fa-key" aria-hidden="true"></i>
          <span>PINes de acceso</span>
        </button>

        <button
          type="button"
          class="app-sidebar-action app-sidebar-action-gold"
          :disabled="store.isLoading"
          @click="store.syncAll(false)"
        >
          <i
            class="fa-solid fa-arrows-rotate"
            :class="{ 'fa-spin': store.isLoading }"
            aria-hidden="true"
          ></i>
          <span>{{ store.isLoading ? 'Sincronizando...' : 'Sincronizar' }}</span>
        </button>

        <button type="button" class="app-sidebar-action" @click="store.logout()">
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>

    <!-- Cabecera compacta en móvil (< 992px) -->
    <header class="app-mobile-header">
      <div class="app-mobile-brand">
        <img :src="logoUrl" alt="Logo Alegre Juventud" width="36" height="36" />
        <div class="app-mobile-brand-copy">
          <span class="app-mobile-title">Alegre Juventud</span>
          <span class="app-mobile-role">
            {{ store.isStaff ? 'Equipo Staff' : `Pioner@ · ${profileFirstName}` }}
          </span>
        </div>
      </div>

      <div class="app-mobile-actions">
        <button
          v-if="store.isBeneficiario"
          type="button"
          class="app-header-btn"
          aria-label="Cambiar mi PIN"
          title="Cambiar mi PIN"
          @click="openChangePinModal"
        >
          <i class="fa-solid fa-key" aria-hidden="true"></i>
        </button>

        <button
          type="button"
          class="app-header-btn"
          :class="{ 'is-active': store.activeTab === 'mapa' }"
          aria-label="Abrir mapa de unidad"
          title="Mapa de unidad"
          @click="store.setActiveTab('mapa')"
        >
          <i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>
        </button>

        <button
          type="button"
          class="app-header-btn"
          aria-label="Sincronizar con Google Sheets"
          title="Sincronizar"
          :disabled="store.isLoading"
          @click="store.syncAll(false)"
        >
          <i
            class="fa-solid fa-arrows-rotate"
            :class="{ 'fa-spin': store.isLoading }"
            aria-hidden="true"
          ></i>
        </button>

        <button
          type="button"
          class="app-header-btn"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          @click="store.logout()"
        >
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
        </button>
      </div>
    </header>

    <!-- Contenido principal -->
    <main ref="mainEl" class="app-main">
      <div class="app-main-inner">
        <Transition name="dropdown-pop">
          <div v-if="store.legacyPinNotice" class="legacy-banner app-card-soft mb-3" role="status">
            <div class="legacy-banner-text text-sm-app">
              <i class="fa-solid fa-circle-info text-indigo me-2" aria-hidden="true"></i>
              <span>{{ store.legacyPinNotice }}</span>
            </div>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-sm"
              aria-label="Cerrar aviso"
              @click="store.dismissLegacyNotice()"
            >
              Entendido
            </button>
          </div>
        </Transition>

        <Transition
          :name="viewTransitionName"
          mode="out-in"
          @before-enter="resetScrollTop"
          @after-enter="resetScrollTop"
        >
          <component :is="currentView" :key="store.activeTab" />
        </Transition>
      </div>
    </main>

    <!-- Barra inferior fija en móvil (< 992px) con safe-area iOS -->
    <nav class="app-mobile-nav" aria-label="Navegación móvil">
      <button
        v-for="item in mobileBottomItems"
        :key="item.id"
        type="button"
        class="app-mobile-tab"
        :class="{ 'is-active': store.activeTab === item.id }"
        :aria-current="store.activeTab === item.id ? 'page' : undefined"
        @click="store.setActiveTab(item.id)"
      >
        <i :class="item.icon" aria-hidden="true"></i>
        <span>{{ item.label }}</span>
        <span
          v-if="item.id === 'progresion' && store.isStaff && store.unreadBitacoraCount > 0"
          class="mobile-unread-dot"
          :aria-label="`${store.unreadBitacoraCount} nuevos apuntes en Bitácora Personal`"
        ></span>
      </button>
    </nav>

    <!-- Modales globales de PIN -->
    <ChangeOwnPinModal
      v-if="store.isBeneficiario"
      :show="showChangePinModal"
      @close="closeChangePinModal"
    />
    <AccesosPinModal
      v-if="store.isStaff"
      :show="showAccesosModal"
      :initial-search="accesosInitialQuery"
      @close="closeAccesosModal"
    />

    <!-- Toast de notificaciones -->
    <Transition name="toast-fade">
      <div
        v-if="store.toastMessage"
        class="app-toast"
        :class="{
          'is-error': store.toastType === 'error',
          'is-success': store.toastType === 'success',
        }"
        role="status"
        aria-live="polite"
      >
        <i
          :class="
            store.toastType === 'error'
              ? 'fa-solid fa-triangle-exclamation'
              : 'fa-solid fa-circle-check'
          "
          aria-hidden="true"
        ></i>
        <span>{{ store.toastMessage }}</span>
      </div>
    </Transition>
    </div>
  </Transition>
</template>

<style scoped>
.legacy-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-color: var(--border-strong);
}

.legacy-banner-text {
  display: flex;
  align-items: center;
  color: var(--text-main);
  flex: 1;
  min-width: 220px;
}

.app-sidebar-role {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0 0.2rem 0.75rem;
  padding: 0.45rem 0.65rem;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 215, 0, 0.2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: rgba(255, 248, 220, 0.92);
  min-width: 0;
}

.app-sidebar-role i {
  color: var(--gold-bright);
  flex-shrink: 0;
}

.app-sidebar-role-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.app-sidebar-role-tag {
  padding: 0.08rem 0.4rem;
  border-radius: var(--radius-pill);
  background: rgba(255, 215, 0, 0.18);
  color: var(--gold-bright);
  font-size: 0.6875rem;
  font-weight: 700;
  flex-shrink: 0;
}

.app-mobile-brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.1;
}

.app-mobile-role {
  font-size: 0.72rem;
  font-weight: 600;
  color: rgba(255, 248, 220, 0.8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 0.1rem;
}

.nav-unread-badge {
  margin-left: auto;
  min-width: 22px;
  height: 22px;
  padding: 0 0.4rem;
  border-radius: var(--radius-pill);
  background: var(--gold-bright);
  color: var(--indigo-deep);
  font-size: 0.75rem;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.mobile-unread-dot {
  position: absolute;
  top: 6px;
  right: calc(50% - 14px);
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--gold-bright);
  border: 2px solid var(--surface);
  box-shadow: 0 0 0 1px rgba(46, 8, 84, 0.12);
}
</style>
