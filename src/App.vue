<script setup lang="ts">
import { usePageTitle } from '@/composables/usePageTitle';
import { RouterView, useRouter } from 'vue-router';
import { ref } from 'vue';
import ProgressSpinner from 'primevue/progressspinner';
import Toast from 'primevue/toast';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

usePageTitle();

// The first navigation may wait on the server; without this the window is blank meanwhile.
const ready = ref(false);
useRouter().isReady().finally(() => { ready.value = true; });
</script>

<template>
  <RouterView />
  <div v-if="!ready" style="display:flex; justify-content:center; padding:30vh 1rem;" role="status" aria-label="Loading">
    <ProgressSpinner />
  </div>
  <Toast position="top-right" />
  <ConfirmDialog />
</template>
