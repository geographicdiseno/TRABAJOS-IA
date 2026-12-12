<script setup lang="ts">
import { computed } from 'vue';
import { GROUP_INFO, getLogoUrl } from '../../domain/constants';
import type { BeneficiarySummary } from '../../domain/types';

export interface DocumentLetterheadProps {
  title: string;
  subtitle?: string;
  pageCode: string;
  pageDetail?: string;
  variant?: 'form' | 'sheet';
  identityText?: string;
  beneficiarySummary?: BeneficiarySummary | null;
  headingTag?: 'h2' | 'h3' | 'div';
}

const props = withDefaults(defineProps<DocumentLetterheadProps>(), {
  subtitle: '',
  pageDetail: '',
  variant: 'form',
  identityText: '',
  beneficiarySummary: null,
  headingTag: 'h2',
});

const logoSrc = computed(() => getLogoUrl());

const resolvedIdentity = computed(() => {
  if (props.identityText.trim()) return props.identityText.trim();
  return props.variant === 'sheet'
    ? GROUP_INFO.letterheadIdentityLine
    : GROUP_INFO.identityLine;
});

const hasBeneficiaryBand = computed(() => props.beneficiarySummary !== null);
</script>

<template>
  <header
    class="doc-letterhead"
    :class="variant === 'sheet' ? 'doc-letterhead--sheet' : 'doc-letterhead--form'"
  >
    <div class="doc-letterhead__bar">
      <img
        :src="logoSrc"
        alt="Insignia Grupo Guías y Scouts Santa Isabel de Hungría"
        class="doc-letterhead__logo"
      />

      <div class="doc-letterhead__main">
        <component :is="headingTag" class="doc-letterhead__title">
          {{ title }}
        </component>
        <p v-if="subtitle" class="doc-letterhead__subtitle">
          {{ subtitle }}
        </p>
        <p class="doc-letterhead__identity">
          {{ resolvedIdentity }}
        </p>
      </div>

      <div class="doc-letterhead__meta">
        <span class="doc-letterhead__code">{{ pageCode }}</span>
        <span v-if="pageDetail" class="doc-letterhead__page-detail">
          {{ pageDetail }}
        </span>
      </div>
    </div>

    <div v-if="hasBeneficiaryBand && beneficiarySummary" class="doc-letterhead__beneficiary">
      <span>
        <strong>Beneficiario:</strong>
        {{ beneficiarySummary.nombre || 'Sin completar en Autorización' }}
      </span>
      <span class="tabular-nums">
        <strong>RUT:</strong>
        {{ beneficiarySummary.rut || 'Pendiente' }}
        <template v-if="beneficiarySummary.unidad">
          · <strong>Unidad:</strong> {{ beneficiarySummary.unidad }}
        </template>
      </span>
    </div>
  </header>
</template>
