<script setup>
import { ref } from 'vue';
import { useAppStore } from '../stores/useAppStore';

const store = useAppStore();
const logoUrl = `${import.meta.env.BASE_URL}logo.png`;
const pinInput = ref('');
const showPin = ref(false);

async function handleSubmit() {
  if (store.isVerifyingPin) return;
  const result = await store.loginWithPin(pinInput.value);
  if (!result.ok) {
    pinInput.value = '';
  }
}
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
          <p class="login-subtitle">Bitácora del equipo de Pioneros</p>
        </div>

        <form class="login-form" @submit.prevent="handleSubmit" novalidate>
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
  max-width: 410px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

.login-accent-bar {
  height: 6px;
  background: linear-gradient(90deg, var(--indigo-deep) 0%, var(--indigo-light) 55%, var(--gold-bright) 100%);
}

.login-body {
  padding: 2rem 1.5rem 1.75rem;
}

.login-brand {
  text-align: center;
  margin-bottom: 1.75rem;
}

.login-logo {
  width: 84px;
  height: 84px;
  object-fit: contain;
  margin: 0 auto 0.9rem;
  display: block;
  filter: drop-shadow(0 6px 14px rgba(46, 8, 84, 0.14));
}

.login-title {
  font-size: 1.7rem;
  font-weight: 800;
  color: var(--indigo-deep);
  margin-bottom: 0.3rem;
}

.login-subtitle {
  font-size: var(--text-body);
  color: var(--text-muted);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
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
  margin-top: 1.35rem;
  text-align: center;
  line-height: 1.45;
}
</style>
