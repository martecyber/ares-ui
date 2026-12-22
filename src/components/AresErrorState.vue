<script setup lang="ts">
/** Takes the place of a list or page body that failed to load, in the same spot as AresLoadingState. */
import type { LoadError } from '@/utils/loadError';

defineProps<{ error: LoadError; what: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="ares-card ares-error-state" role="alert">
    <i :class="['pi', error.forbidden ? 'pi-lock' : 'pi-exclamation-triangle', 'ares-error-state__icon', { 'ares-error-state__icon--forbidden': error.forbidden }]" aria-hidden="true" />
    <p class="ares-error-state__title">{{ error.forbidden ? `No access to ${what}` : `Couldn’t load ${what}` }}</p>
    <p class="ares-error-state__message">{{ error.message }}</p>
    <button v-if="!error.forbidden" type="button" class="ares-error-state__retry" @click="$emit('retry')">
      <i class="pi pi-refresh" aria-hidden="true" /> Try again
    </button>
  </div>
</template>

<style scoped>
.ares-error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  text-align: center;
}
.ares-error-state__icon { font-size: 1.5rem; color: var(--ares-error); }
.ares-error-state__icon--forbidden { color: var(--ares-text-muted); }
.ares-error-state__title { font-weight: 600; margin: 0; }
.ares-error-state__message {
  margin: 0 0 0.25rem;
  max-width: 60ch;
  font-size: 0.85rem;
  color: var(--ares-text-2);
  overflow-wrap: anywhere;
}
.ares-error-state__retry {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.25rem;
  padding: 0.35rem 0.9rem;
  border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}
.ares-error-state__retry:hover { background: var(--ares-surface-2); border-color: var(--ares-accent); }
.ares-error-state__retry:focus-visible { outline: 2px solid var(--ares-accent); outline-offset: 2px; }
</style>
