import { watch, onBeforeUnmount } from 'vue';

const layers = [];
let nextLayerId = 1;
let stateSeq = 0;

// Estado interno sincronizado con window.history
let lastKnownIndex = 0;
let lastUserPushTs = 0;
let hasSeparateHomeGuard = false;
let currentActiveTabGetter = () => 'dashboard';

const TAB_HASH = {
  dashboard: '#inicio',
  pioneros: '#pioneros',
  ciclo: '#ciclo',
  progresion: '#progresion',
  mapa: '#mapa',
};

function getHistoryIndex() {
  if (typeof window === 'undefined' || !window.history) return 0;
  const idx = Number(window.history.state?.__apIndex);
  return Number.isFinite(idx) && idx >= 0 ? idx : 0;
}

function getHistoryRole() {
  if (typeof window === 'undefined' || !window.history) return 'base';
  return window.history.state?.__apRole || 'base';
}

function buildUrlWithHash(hash = '') {
  if (typeof window === 'undefined') return hash;
  const base = `${window.location.pathname}${window.location.search}`;
  return hash ? `${base}${hash}` : base;
}

function pushEntry(role, meta = {}, hash = '') {
  if (typeof window === 'undefined' || !window.history) return;
  const nextIndex = getHistoryIndex() + 1;
  window.history.pushState(
    {
      __apGuard: true,
      __apRole: role,
      __apIndex: nextIndex,
      seq: ++stateSeq,
      ...meta,
    },
    '',
    buildUrlWithHash(hash)
  );
  lastKnownIndex = nextIndex;
  lastUserPushTs = Date.now();
}

function replaceEntry(role, meta = {}, hash = '') {
  if (typeof window === 'undefined' || !window.history) return;
  const currentIndex = getHistoryIndex();
  window.history.replaceState(
    {
      ...(window.history.state || {}),
      __apGuard: currentIndex > 0,
      __apRole: role,
      __apIndex: currentIndex,
      seq: ++stateSeq,
      ...meta,
    },
    '',
    buildUrlWithHash(hash)
  );
  lastKnownIndex = currentIndex;
}

/**
 * Calcula cuántos pasos reales arriba de la base deberían existir para el estado actual:
 * - base = 0
 * - guardia de Inicio = 1
 * - sección distinta de Inicio = +1
 * - cada capa/modal abierto = +1
 */
function getNeededIndex() {
  const tab = currentActiveTabGetter();
  const sectionSlot = tab && tab !== 'dashboard' ? 1 : 0;
  return 1 + sectionSlot + layers.length;
}

/**
 * Registra una capa modal/selección/confirmación en la pila del botón Atrás (LIFO).
 * Al hacer Atrás en celular o web, se cierra primero la última capa abierta.
 *
 * @param {import('vue').Ref<any> | (() => boolean)} isOpenSource
 * @param {() => void} onClose
 */
export function useBackLayer(isOpenSource, onClose) {
  const id = nextLayerId++;

  const removeLayer = () => {
    const idx = layers.findIndex((item) => item.id === id);
    if (idx !== -1) layers.splice(idx, 1);
  };

  const pushLayer = () => {
    removeLayer();
    layers.push({ id, close: onClose });

    if (typeof window === 'undefined' || !window.history) return;
    const currentIndex = getHistoryIndex();
    const role = getHistoryRole();
    const tab = currentActiveTabGetter();
    const hash = TAB_HASH[tab] || '#inicio';

    // Si todavía no tenemos una guardia raíz creada en un toque previo y estamos
    // sobre una entrada de sección de un toque anterior, promovemos la anterior a
    // guardia/sección real y empujamos esta capa con el toque nuevo.
    if (currentIndex === 0) {
      pushEntry('layer', { layerId: id, tab }, hash);
      return;
    }

    const justPushedInSameTap = Date.now() - lastUserPushTs < 350;
    if (currentIndex === 1 && justPushedInSameTap && role === 'home-guard') {
      replaceEntry('layer', { layerId: id, tab }, hash);
      hasSeparateHomeGuard = false;
      return;
    }

    const needed = getNeededIndex();
    if (currentIndex < needed || role !== 'layer') {
      if (role === 'home-guard') {
        hasSeparateHomeGuard = true;
      }
      pushEntry('layer', { layerId: id, tab }, hash);
    } else {
      // Ej. al pasar de Detalle a Editar en el mismo tick: reemplaza en sitio sin duplicar pasos
      replaceEntry('layer', { layerId: id, tab }, hash);
    }
  };

  watch(
    isOpenSource,
    (open) => {
      if (open) {
        pushLayer();
      } else {
        removeLayer();
      }
    },
    { immediate: true }
  );

  onBeforeUnmount(removeLayer);
}

/**
 * Cierra la capa más reciente si existe alguna abierta.
 * @returns {boolean} true si se cerró una capa
 */
export function closeTopBackLayer() {
  const top = layers.pop();
  if (!top) return false;
  try {
    top.close();
  } catch (err) {
    console.warn('Error cerrando capa con botón atrás:', err);
  }
  return true;
}

/**
 * Inicializa el control global del botón/gesto Atrás en celular (Android/iOS) y Web PC.
 * Regla de 3 niveles:
 * 1) Cerrar la última capa/modal/selección abierta.
 * 2) Desde cualquier sección distinta de Inicio, volver SIEMPRE directo a Inicio.
 * 3) En Inicio sin capas abiertas: aviso "Desliza o pulsa atrás otra vez para salir" (doble atrás en 2.5s).
 *
 * @param {{
 *   getActiveTab: () => string,
 *   setActiveTab: (tab: string) => void,
 *   isAuthenticated: () => boolean,
 *   showExitToast: () => void,
 * }} options
 * @returns {{ recordTabChange: (prevTab: string, nextTab: string) => void, cleanup: () => void }}
 */
export function initMobileBackNavigation({
  getActiveTab,
  setActiveTab,
  isAuthenticated,
  showExitToast,
}) {
  if (typeof window === 'undefined' || !window.history) {
    return { recordTabChange: () => {}, cleanup: () => {} };
  }

  const EXIT_WINDOW_MS = 2500;
  currentActiveTabGetter = getActiveTab;
  let isNavigatingBack = false;
  let lastExitAttempt = 0;
  let allowExit = false;

  // Marcamos la entrada base en índice 0 (sin pushState automático sin gesto,
  // para respetar la política anti-manipulación de historial de Chrome Android).
  if (window.history.state?.__apIndex === undefined) {
    window.history.replaceState(
      {
        ...(window.history.state || {}),
        __apRole: 'base',
        __apIndex: 0,
        seq: ++stateSeq,
      },
      '',
      buildUrlWithHash('#inicio')
    );
  }
  lastKnownIndex = getHistoryIndex();

  // En el primer toque real del usuario (PIN, scroll, tap): armamos la guardia raíz
  // en índice 1 con activación real de usuario (solo 1 pushState por toque).
  const handleUserGesture = () => {
    if (allowExit) return;
    if (getHistoryIndex() === 0) {
      pushEntry('home-guard', { tab: 'dashboard' }, '#inicio');
    }
  };

  const recordTabChange = (prevTab, nextTab) => {
    if (isNavigatingBack || !nextTab || prevTab === nextTab) return;

    const hash = TAB_HASH[nextTab] || '#inicio';
    const currentIndex = getHistoryIndex();
    const role = getHistoryRole();
    const justPushedInSameTap = Date.now() - lastUserPushTs < 350;

    if (nextTab === 'dashboard') {
      // Volvió manualmente a Inicio: mantenemos el hash en #inicio y aseguramos guardia en >= 1
      if (currentIndex === 0) {
        pushEntry('home-guard', { tab: 'dashboard' }, '#inicio');
      } else {
        replaceEntry('home-guard', { tab: 'dashboard' }, '#inicio');
      }
      hasSeparateHomeGuard = true;
      return;
    }

    // Navegó a una sección secundaria (Pioner@s, Ciclo, Progresión, Mapa):
    // Objetivo: pila plana [base(0)] -> [home-guard(1)] -> [section(2)]
    // sin duplicar pushState dentro del mismo toque ni apilar secciones viejas.
    if (currentIndex === 0) {
      pushEntry('section', { tab: nextTab }, hash);
      hasSeparateHomeGuard = false;
      return;
    }

    if (currentIndex === 1 && justPushedInSameTap && role === 'home-guard') {
      // Este mismo toque acaba de empujar índice 1 en pointerdown:
      // reemplazamos en sitio para no gastar dos pushState en un solo toque.
      replaceEntry('section', { tab: nextTab }, hash);
      hasSeparateHomeGuard = false;
      return;
    }

    if (role === 'home-guard') {
      // Índice 1 ya fue creado en un toque ANTERIOR (ej. PIN o toque en Inicio):
      // ahora este toque crea índice 2 para la sección → guardia de Inicio queda 100% blindada.
      hasSeparateHomeGuard = true;
      pushEntry('section', { tab: nextTab }, hash);
      return;
    }

    if (role === 'section') {
      // Cambió de una sección secundaria a otra (ej. Ciclo -> Progresión):
      // Si aún no teníamos guardia separada en índice 1, aprovechamos este NUEVO toque
      // para convertir el toque previo en guardia de Inicio y poner la nueva sección arriba.
      if (!hasSeparateHomeGuard) {
        replaceEntry('home-guard', { tab: 'dashboard' }, '#inicio');
        pushEntry('section', { tab: nextTab }, hash);
        hasSeparateHomeGuard = true;
      } else {
        // Ya hay guardia real en Inicio: reemplazamos la sección en sitio (pila plana)
        replaceEntry('section', { tab: nextTab }, hash);
      }
      return;
    }

    // Si venía desde otra capa cerrada con botón interno, normalizamos la sección actual
    replaceEntry('section', { tab: nextTab }, hash);
  };

  const handlePopState = () => {
    if (allowExit) return;

    const landedIndex = getHistoryIndex();

    // Si el usuario pulsó Adelante (Forward) en navegador de escritorio, solo sincronizamos
    if (landedIndex > lastKnownIndex) {
      lastKnownIndex = landedIndex;
      return;
    }
    lastKnownIndex = landedIndex;

    if (!isAuthenticated()) {
      return;
    }

    // 1) Prioridad máxima: si hay alguna capa/modal/selección abierta, cerrar solo la superior
    if (closeTopBackLayer()) {
      lastExitAttempt = 0;
      const tab = getActiveTab();
      const hash = TAB_HASH[tab] || '#inicio';
      if (landedIndex === 0) {
        pushEntry(tab === 'dashboard' ? 'home-guard' : 'section', { tab }, hash);
      } else {
        replaceEntry(
          layers.length > 0 ? 'layer' : tab === 'dashboard' ? 'home-guard' : 'section',
          { tab },
          hash
        );
      }
      return;
    }

    // 2) Desde cualquier sección distinta de Inicio: ir SIEMPRE directo a Inicio
    const currentTab = getActiveTab();
    if (currentTab !== 'dashboard') {
      lastExitAttempt = 0;
      isNavigatingBack = true;
      setActiveTab('dashboard');
      isNavigatingBack = false;

      if (landedIndex === 0) {
        // Si aterrizamos en la base (0), reponemos la guardia de Inicio en 1
        pushEntry('home-guard', { tab: 'dashboard' }, '#inicio');
      } else {
        // Ya aterrizamos sobre una entrada real (índice >= 1) → marcamos #inicio sin push extra
        replaceEntry('home-guard', { tab: 'dashboard' }, '#inicio');
      }
      return;
    }

    // 3) Ya estamos en Inicio sin capas abiertas: doble Atrás para salir
    const now = Date.now();
    if (now - lastExitAttempt < EXIT_WINDOW_MS) {
      allowExit = true;
      // Saltamos todas las entradas de la app en un solo movimiento y salimos limpio
      window.history.go(-(landedIndex + 1));
      return;
    }

    lastExitAttempt = now;
    showExitToast();
    if (landedIndex === 0) {
      pushEntry('home-guard', { tab: 'dashboard' }, '#inicio');
    } else {
      replaceEntry('home-guard', { tab: 'dashboard' }, '#inicio');
    }
  };

  window.addEventListener('pointerdown', handleUserGesture, { passive: true });
  window.addEventListener('keydown', handleUserGesture, { passive: true });
  window.addEventListener('popstate', handlePopState);

  return {
    recordTabChange,
    cleanup: () => {
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('keydown', handleUserGesture);
      window.removeEventListener('popstate', handlePopState);
    },
  };
}
