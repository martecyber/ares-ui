<script setup lang="ts">
/**
 * A finding's status is the workflow one, the same everywhere. Remediation (whether its affected assets are still
 * open) is a second fact, shown only when it says something the status doesn't.
 */
import { computed } from 'vue';
import AresBadge from '@/components/AresBadge.vue';
import { statusLabel, statusSeverity, type Finding } from '@/api/findings';

const props = defineProps<{ finding: Pick<Finding, 'isDraft' | 'statusName' | 'remediationStatus'> }>();

const remediation = computed(() => {
  const { isDraft, statusName, remediationStatus } = props.finding;
  if (isDraft) return null;
  const statusOpen = statusName === 'open' || statusName === 'abierto';
  if (statusOpen && remediationStatus === 'closed') return { value: 'Assets remediated', severity: 'success' as const };
  if (!statusOpen && remediationStatus === 'open') return { value: 'Assets open', severity: 'warn' as const };
  return null;
});
</script>

<template>
  <span class="finding-status">
    <AresBadge :value="statusLabel(finding.statusName)" :severity="statusSeverity(finding.statusName)" />
    <AresBadge v-if="remediation" :value="remediation.value" :severity="remediation.severity" />
  </span>
</template>

<style scoped>
.finding-status { display: inline-flex; flex-wrap: wrap; justify-content: center; gap: 0.3rem; }
</style>
