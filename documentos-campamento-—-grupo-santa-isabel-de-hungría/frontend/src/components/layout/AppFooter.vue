<script setup lang="ts">
import { DOCUMENT_COPY } from '../../domain/documentCopy';

export interface AppFooterProps {
  note?: string;
}

withDefaults(defineProps<AppFooterProps>(), {
  note: DOCUMENT_COPY.app.autosaveActive,
});
</script>

<template>
  <footer class="app-footer no-print ui-hairline-top">
    <div class="container-xl">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-md-7 text-center text-md-start">
          <span>{{ DOCUMENT_COPY.app.footerOrg }}</span>
        </div>
        <div class="col-12 col-md-5 text-center text-md-end app-footer__note">
          <span>{{ note }}</span>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  margin-top: auto;
  padding: 1.125rem 0;
  background-color: var(--bg-subtle);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.app-footer__note {
  color: var(--text-muted);
}
</style>
