<script setup lang="ts">
import { computed } from 'vue';
import { flattenAttachmentPages } from '../../domain';
import type { DocumentBundleV2 } from '../../domain';
import AttachmentSheet from './AttachmentSheet.vue';
import AuthorizationSheet from './AuthorizationSheet.vue';
import MedicalSheet1 from './MedicalSheet1.vue';
import MedicalSheet2 from './MedicalSheet2.vue';
import MedicalSheet3 from './MedicalSheet3.vue';
import MedicalSheet4 from './MedicalSheet4.vue';

const props = defineProps<{
  bundle: DocumentBundleV2;
}>();

const attachmentPages = computed(() =>
  flattenAttachmentPages(props.bundle.medical.adjuntosMedicos ?? []),
);
const totalPages = computed(() => 5 + attachmentPages.value.length);
</script>

<template>
  <div class="print-only-stack" aria-hidden="true">
    <AuthorizationSheet :bundle="bundle" />
    <MedicalSheet1 :bundle="bundle" />
    <MedicalSheet2 :bundle="bundle" />
    <MedicalSheet3 :bundle="bundle" />
    <MedicalSheet4 :bundle="bundle" />
    <AttachmentSheet
      v-for="annex in attachmentPages"
      :key="`${annex.attachment.id}-${annex.pageIndexInAttachment}`"
      :bundle="bundle"
      :page="annex"
      :total-pages="totalPages"
      :total-annex-pages="attachmentPages.length"
    />
  </div>
</template>
