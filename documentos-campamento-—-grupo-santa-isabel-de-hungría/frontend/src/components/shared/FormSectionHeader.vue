<script setup lang="ts">
export interface FormSectionHeaderProps {
  number: string;
  title: string;
  description?: string;
  headingId?: string;
}

withDefaults(defineProps<FormSectionHeaderProps>(), {
  description: '',
  headingId: undefined,
});
</script>

<template>
  <div class="form-section-header ui-hairline-bottom pb-2 mb-3">
    <div class="d-flex flex-column flex-sm-row align-items-sm-baseline justify-content-between gap-2">
      <div class="d-flex align-items-baseline gap-2 min-w-0">
        <span class="form-section-header__num tabular-nums" aria-hidden="true">{{ number }}</span>
        <h2 :id="headingId" class="form-section-header__title mb-0">
          {{ title }}
        </h2>
      </div>
      <div v-if="$slots.meta" class="form-section-header__meta">
        <slot name="meta" />
      </div>
    </div>
    <p v-if="description" class="form-section-header__desc mb-0 mt-1">
      {{ description }}
    </p>
  </div>
</template>

<style scoped>
.form-section-header__num {
  font-family: var(--font-display);
  font-size: var(--text-heading);
  font-weight: 700;
  color: var(--brand-primary);
  flex-shrink: 0;
}

.form-section-header__title {
  font-family: var(--font-display);
  font-size: var(--text-heading);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.form-section-header__meta {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.form-section-header__desc {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  line-height: 1.45;
}
</style>
