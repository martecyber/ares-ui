<script setup lang="ts">
/**
 * What a list shows when it has nothing in it: why, and the next step as a real button. Place it after the
 * table, not in a row of it, so a wide table can't push the message or the button off a phone screen.
 */
defineProps<{ message: string; actionLabel?: string; actionIcon?: string; busy?: boolean }>();
defineEmits<{ action: [] }>();
</script>

<template>
  <div class="ares-empty-state">
    <p class="ares-empty-state__message">{{ message }}</p>
    <button v-if="actionLabel" type="button" class="ares-empty-state__action" :disabled="busy" @click="$emit('action')">
      <i :class="['pi', busy ? 'pi-spin pi-spinner' : (actionIcon ?? 'pi-plus')]" aria-hidden="true" /> {{ actionLabel }}
    </button>
  </div>
</template>

<style scoped>
.ares-empty-state {
  position: sticky;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 2rem 1rem;
  text-align: center;
  white-space: normal;
}
.ares-empty-state__message { margin: 0; max-width: 60ch; font-size: 0.85rem; color: var(--ares-text-muted); }
.ares-empty-state__action {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding: 0.35rem 0.9rem;
  border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius);
  background: transparent;
  color: var(--ares-text);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}
.ares-empty-state__action:hover:not(:disabled) { background: var(--ares-surface-2); border-color: var(--ares-accent); }
.ares-empty-state__action:focus-visible { outline: 2px solid var(--ares-accent); outline-offset: 2px; }
.ares-empty-state__action:disabled { opacity: 0.6; cursor: default; }
</style>
