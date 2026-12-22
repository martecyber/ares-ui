<script setup lang="ts">
// Shared "is this working?" indicator for integration tables (Data Sources, Bug Hunting
// Platforms, Notifications) — replaces the old per-table text badges ("Success"/"Error"/
// "Unknown"/"No check-in"/raw status strings/"enabled"/"disabled", each table with its
// own wording) with one consistent tick/cross/unknown icon set.
withDefaults(defineProps<{
  status: 'ok' | 'error' | 'unknown';
  tooltip?: string | null;
}>(), {
  tooltip: null,
});

const ICON: Record<'ok' | 'error' | 'unknown', string> = {
  ok: 'pi-check-circle',
  error: 'pi-times-circle',
  unknown: 'pi-question-circle',
};
const LABEL: Record<'ok' | 'error' | 'unknown', string> = { ok: 'OK', error: 'Failed', unknown: 'Unknown' };
</script>

<template>
  <span class="status-check" role="img" :aria-label="tooltip || LABEL[status]" v-tooltip="tooltip ?? undefined" tabindex="0">
    <i :class="['pi', ICON[status], 'status-check-icon', `status-check-icon--${status}`]" aria-hidden="true" />
    <span class="status-check__text" aria-hidden="true">{{ LABEL[status] }}</span>
  </span>
</template>

<style scoped>
.status-check { display: inline-flex; align-items: center; gap: 0.35rem; }
.status-check-icon { font-size: 1.05rem; }
/* phones have no hover: say it in words */
.status-check__text { display: none; font-size: 0.8rem; }
@media (max-width: 767px) { .status-check__text { display: inline; } }
.status-check-icon--ok      { color: var(--ares-success); }
.status-check-icon--error   { color: var(--ares-error); }
.status-check-icon--unknown { color: var(--ares-text-muted); }
</style>
