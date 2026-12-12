import { computed, getCurrentInstance, onBeforeUnmount, onMounted } from 'vue';
import { DOCUMENT_COPY } from '../domain/documentCopy';
import { useDocumentStore } from '../stores/useDocumentStore';

export interface UseAutosaveOptions {
  /**
   * Si es true (por defecto), registra listeners de ciclo de vida del navegador
   * (`beforeunload` y `visibilitychange`) para asegurar el guardado pendiente sin duplicar timers.
   */
  attachLifecycle?: boolean;
}

/**
 * Composable fino sobre `useDocumentStore` para exponer el estado de autoguardado
 * y coordinar el flush seguro al ocultar la pestaña o cerrar la ventana,
 * delegando el debounce único al store para evitar timers duplicados.
 */
export function useAutosave(options: UseAutosaveOptions = {}) {
  const { attachLifecycle = true } = options;
  const store = useDocumentStore();

  const saveStatus = computed(() => store.saveStatus);
  const lastSavedAt = computed(() => store.lastSavedAt);
  const isDemoMode = computed(() => store.isDemoMode);
  const hasQuotaError = computed(() => store.saveStatus === 'quota_error');

  const statusText = computed(() => {
    switch (store.saveStatus) {
      case 'demo_mode':
        return DOCUMENT_COPY.app.autosaveDemo;
      case 'quota_error':
        return DOCUMENT_COPY.app.autosaveQuotaError;
      case 'saving':
        return 'Guardando cambios en este navegador...';
      case 'saved':
      case 'idle':
      default:
        return DOCUMENT_COPY.app.autosaveActive;
    }
  });

  function flushIfPending(): void {
    if (store.saveStatus === 'saving') {
      void store.flushSave();
    }
  }

  function handleVisibilityChange(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      flushIfPending();
    }
  }

  function handleBeforeUnload(): void {
    flushIfPending();
  }

  if (attachLifecycle && getCurrentInstance()) {
    onMounted(() => {
      if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', handleBeforeUnload);
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
      }
    });

    onBeforeUnmount(() => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      flushIfPending();
    });
  }

  return {
    saveStatus,
    lastSavedAt,
    isDemoMode,
    hasQuotaError,
    statusText,
    flushNow: () => store.flushSave(),
  };
}
