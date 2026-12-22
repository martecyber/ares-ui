<script lang="ts">
export type BadgeSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast'
                           | 'critical' | 'high' | 'medium' | 'low';
</script>

<script setup lang="ts">
/**
 * Dark-style badge — replaces PrimeVue Tag for status/role labels.
 * Uses color-mix for background so it adapts to any theme surface.
 *
 * severity: success | info | warn | danger | secondary | contrast
 */
defineProps<{
  value: string;
  severity?: BadgeSeverity;
}>();
</script>

<template>
  <span :class="['ares-badge', `ares-badge--${severity ?? 'secondary'}`]">{{ value }}</span>
</template>

<style scoped>
.ares-badge {
  display: inline-flex;
  align-items: center;
  font-size: max(var(--ares-min-text), 0.72rem);
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--ares-radius);
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.ares-badge--success   { background: color-mix(in srgb, var(--ares-tone-green) 13%, transparent); color: var(--ares-tone-green); }
.ares-badge--info      { background: color-mix(in srgb, var(--ares-tone-blue) 13%, transparent); color: var(--ares-tone-blue); }
.ares-badge--warn      { background: color-mix(in srgb, var(--ares-tone-orange) 13%, transparent); color: var(--ares-tone-orange); }
.ares-badge--danger    { background: color-mix(in srgb, var(--ares-tone-red) 13%, transparent); color: var(--ares-tone-red); }
.ares-badge--secondary { background: color-mix(in srgb, var(--ares-text-muted) 13%, transparent); color: var(--ares-text-muted); }
.ares-badge--contrast  { background: color-mix(in srgb, var(--ares-text) 13%, transparent); color: var(--ares-text); }
.ares-badge--critical  { background: color-mix(in srgb, var(--ares-tone-red) 13%, transparent); color: var(--ares-tone-red); }
.ares-badge--high      { background: color-mix(in srgb, var(--ares-tone-orange) 13%, transparent); color: var(--ares-tone-orange); }
.ares-badge--medium    { background: color-mix(in srgb, var(--ares-tone-amber) 13%, transparent); color: var(--ares-tone-amber); }
.ares-badge--low       { background: color-mix(in srgb, var(--ares-tone-green) 13%, transparent); color: var(--ares-tone-green); }
</style>
