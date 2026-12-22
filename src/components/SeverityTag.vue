<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  level: string | null | undefined;
  short?: boolean;
  displayLabel?: string;
  /** 'text' (default) shows Critical/High/Medium/Low/Info — CVSS/CVE/CWE/etc. keep
   *  their own vocabulary. 'priority' shows Ares's unified P0-P4 internal priority
   *  scale instead (same colors, just a different label) — used for Finding and
   *  Detection severity, which are meant to read the same way regardless of which
   *  methodology (CVSS, SSVC, a scanner's own rating) produced them. */
  scale?: 'text' | 'priority';
}>();

type SeverityLevel = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'unknown';

const normalized = computed((): SeverityLevel => {
  switch (props.level?.toLowerCase()) {
    case 'critical':
    case 'very high': return 'critical';
    case 'high':      return 'high';
    case 'medium':    return 'medium';
    case 'low':
    case 'very low':  return 'low';
    case 'info':
    case 'informational': return 'info';
    default: return props.level ? 'info' : 'unknown';
  }
});

const TEXT_LABELS: Record<SeverityLevel, string> = {
  critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info', unknown: 'Unknown',
};

// Ares's internal priority scale: P0=Critical, P1=High, P2=Medium, P3=Low, P4=Info.
// P? is the "no default score yet" placeholder — not a real 5th level.
const PRIORITY_LABELS: Record<SeverityLevel, string> = {
  critical: 'P0', high: 'P1', medium: 'P2', low: 'P3', info: 'P4', unknown: 'P?',
};

const label = computed(() => {
  if (props.displayLabel) return props.displayLabel;
  if (props.scale === 'priority') return PRIORITY_LABELS[normalized.value];
  return props.short
    ? TEXT_LABELS[normalized.value].slice(0, 4).toUpperCase()
    : TEXT_LABELS[normalized.value];
});
</script>

<template>
  <span :class="['sev-tag', `sev-tag--${normalized}`]">{{ label }}</span>
</template>

<style scoped>
.sev-tag {
  display: inline-block;
  padding: 0.15em 0.55em;
  border-radius: var(--ares-radius);
  font-size: max(var(--ares-min-text), 0.72rem);
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid transparent;
  white-space: nowrap;
}

.sev-tag--critical {
  background: color-mix(in srgb, var(--ares-tone-red) 14%, transparent);
  color: var(--ares-tone-red);
  border-color: color-mix(in srgb, var(--ares-tone-red) 40%, transparent);
}
.sev-tag--high {
  background: color-mix(in srgb, var(--ares-tone-orange) 14%, transparent);
  color: var(--ares-tone-orange);
  border-color: color-mix(in srgb, var(--ares-tone-orange) 40%, transparent);
}
.sev-tag--medium {
  background: color-mix(in srgb, var(--ares-tone-amber) 14%, transparent);
  color: var(--ares-tone-amber);
  border-color: color-mix(in srgb, var(--ares-tone-amber) 40%, transparent);
}
.sev-tag--low {
  background: color-mix(in srgb, var(--ares-tone-green) 14%, transparent);
  color: var(--ares-tone-green);
  border-color: color-mix(in srgb, var(--ares-tone-green) 40%, transparent);
}
.sev-tag--info {
  background: color-mix(in srgb, var(--ares-tone-blue) 14%, transparent);
  color: var(--ares-tone-blue);
  border-color: color-mix(in srgb, var(--ares-tone-blue) 40%, transparent);
}
.sev-tag--unknown {
  background: color-mix(in srgb, var(--ares-text-muted) 14%, transparent);
  color: var(--ares-text-muted);
  border-color: color-mix(in srgb, var(--ares-text-muted) 40%, transparent);
}
</style>
