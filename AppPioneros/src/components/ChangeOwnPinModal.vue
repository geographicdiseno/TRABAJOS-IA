<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { useBackLayer } from '../utils/backNavigation';

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['close']);
const store = useAppStore();

const currentPin = ref('');
const newPin = ref('');
const confirmPin = ref('');
const showCurrentPin = ref(false);
const showNewPin = ref(false);
const errorMessage = ref('');
const isSubmitting = ref(false);
let lockedBody = false;

function resetForm() {
  currentPin.value = '';
  newPin.value = '';
  confirmPin.value = '';
  showCurrentPin.value = false;
  showNewPin.value = false;
  errorMessage.value = '';
}

function handleClose() {
  if (isSubmitting.value) return;
  emit('close');
}

async function handleSubmit() {
  if (isSubmitting.value) return;
  errorMessage.value = '';

  const cur = currentPin.value.trim();
  const next = newPin.value.trim();
  const conf = confirmPin.value.trim();

  if (!cur) {
    errorMessage.value = 'Ingresa tu PIN actual.';
    return;
  }
  if (!/^\d{4,8}$/.test(next)) {
    errorMessage.value = 'El nuevo PIN debe tener entre 4 y 8 dígitos numéricos.';
    return;
  }
  if (next !== conf) {
    errorMessage.value = 'La confirmación no coincide con el nuevo PIN.';
    return;
  }
  if (next === cur) {
    errorMessage.value = 'El nuevo PIN debe ser distinto al actual.';
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await store.changeOwnPin(cur, next);
    if (res?.ok) {
      resetForm();
      emit('close');
      return;
    }
    errorMessage.value = res?.message || 'No se pudo actualizar tu PIN.';
  } finally {
    isSubmitting.value = false;
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape' && props.show) {
    handleClose();
  }
}

watch(
  () => props.show,
  (open) => {
    if (open) {
      resetForm();
      document.body.style.overflow = 'hidden';
      lockedBody = true;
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
        aria-labelledby="change-pin-modal-title"
        @click.self="handleClose"
      >
        <div class="app-modal-panel pin-modal-panel">
          <div class="app-modal-header">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <span class="pin-modal-icon" aria-hidden="true">
                <i class="fa-solid fa-key"></i>
              </span>
              <h2 id="change-pin-modal-title" class="text-heading-app mb-0">
                Cambiar mi PIN
              </h2>
            </div>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-icon"
              aria-label="Cerrar"
              :disabled="isSubmitting"
              @click="handleClose"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <form class="pin-modal-form" novalidate @submit.prevent="handleSubmit">
            <div class="app-modal-body d-flex flex-column gap-3">
              <p class="text-sm-app text-muted-app mb-0">
                Actualiza tu clave personal para ingresar a tu bitácora. Nadie más podrá verla.
              </p>

              <div>
                <label for="own-current-pin" class="label-app">PIN actual</label>
                <div class="modal-pin-wrap">
                  <input
                    id="own-current-pin"
                    v-model="currentPin"
                    :type="showCurrentPin ? 'text' : 'password'"
                    inputmode="numeric"
                    pattern="[0-9]*"
                    maxlength="8"
                    autocomplete="current-password"
                    placeholder="Ingresa tu PIN actual"
                    class="input-app modal-pin-input tabular-nums"
                    :disabled="isSubmitting"
                  />
                  <button
                    type="button"
                    class="modal-pin-toggle"
                    :aria-label="showCurrentPin ? 'Ocultar PIN actual' : 'Mostrar PIN actual'"
                    @click="showCurrentPin = !showCurrentPin"
                  >
                    <i :class="showCurrentPin ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                  </button>
                </div>
              </div>

              <div>
                <label for="own-new-pin" class="label-app">Nuevo PIN</label>
                <div class="modal-pin-wrap">
                  <input
                    id="own-new-pin"
                    v-model="newPin"
                    :type="showNewPin ? 'text' : 'password'"
                    inputmode="numeric"
                    pattern="[0-9]*"
                    maxlength="8"
                    autocomplete="new-password"
                    placeholder="4 a 8 dígitos"
                    class="input-app modal-pin-input tabular-nums"
                    :disabled="isSubmitting"
                  />
                  <button
                    type="button"
                    class="modal-pin-toggle"
                    :aria-label="showNewPin ? 'Ocultar nuevo PIN' : 'Mostrar nuevo PIN'"
                    @click="showNewPin = !showNewPin"
                  >
                    <i :class="showNewPin ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                  </button>
                </div>
                <p class="pin-help-text">
                  Usa entre 4 y 8 números fáciles de recordar para ti.
                </p>
              </div>

              <div>
                <label for="own-confirm-pin" class="label-app">Confirmar nuevo PIN</label>
                <input
                  id="own-confirm-pin"
                  v-model="confirmPin"
                  :type="showNewPin ? 'text' : 'password'"
                  inputmode="numeric"
                  pattern="[0-9]*"
                  maxlength="8"
                  autocomplete="new-password"
                  placeholder="Repite el nuevo PIN"
                  class="input-app modal-pin-input modal-pin-input-plain tabular-nums"
                  :disabled="isSubmitting"
                />
              </div>

              <div v-if="errorMessage" class="pin-modal-error" role="alert">
                <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                <span>{{ errorMessage }}</span>
              </div>
            </div>

            <div class="app-modal-footer">
              <button
                type="button"
                class="btn-app btn-app-ghost"
                :disabled="isSubmitting"
                @click="handleClose"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="btn-app btn-app-primary"
                :disabled="isSubmitting"
              >
                <i
                  class="fa-solid"
                  :class="isSubmitting ? 'fa-spinner fa-spin' : 'fa-check'"
                  aria-hidden="true"
                ></i>
                <span>{{ isSubmitting ? 'Guardando...' : 'Guardar nuevo PIN' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.pin-modal-panel {
  max-width: 440px;
}

.pin-modal-icon {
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

.pin-modal-form {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.modal-pin-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.modal-pin-input {
  padding-right: 2.9rem;
  min-height: 46px;
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: 0.16em;
}

.modal-pin-input-plain {
  padding-right: 0.85rem;
}

.modal-pin-input::placeholder {
  letter-spacing: normal;
  font-size: var(--text-body);
  font-weight: 400;
}

.modal-pin-toggle {
  position: absolute;
  right: 0.3rem;
  width: 38px;
  height: 38px;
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

.modal-pin-toggle:hover {
  background: var(--surface-soft);
  color: var(--indigo-deep);
}

.modal-pin-toggle:focus-visible {
  outline: 2px solid var(--indigo-light);
  outline-offset: 1px;
}

.pin-help-text {
  margin-top: 0.35rem;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.pin-modal-error {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.7rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  border: 1px solid rgba(180, 35, 24, 0.22);
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.4;
}

.pin-modal-error i {
  margin-top: 0.15rem;
  flex-shrink: 0;
}
</style>
