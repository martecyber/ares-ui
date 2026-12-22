<script setup lang="ts">
import { usePageTitle } from '@/composables/usePageTitle';
import { RouterView } from 'vue-router';
import Toast from 'primevue/toast';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

usePageTitle();
</script>

<template>
  <RouterView />
  <Toast position="top-right" />
  <ConfirmDialog />
</template>
