<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { projectsApi, type MonitorStats } from '@/api/projects';
import WidgetLoading from './WidgetLoading.vue';

const props = defineProps<{ scopeId: number | null }>();
const stats = ref<MonitorStats | null>(null);
const loading = ref(true);

onMounted(async () => {
  if (!props.scopeId) { loading.value = false; return; }
  try {
    stats.value = await projectsApi.monitorStats(props.scopeId);
  } catch {
    // Not a MONITOR project (or no stats yet) — render the placeholder dash below.
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="ares-stat-card monitor-widget" :class="{ 'ares-stat-card--warn': stats?.awaitingApproval }">
    <div class="ares-stat-label">
      <span v-if="stats?.awaitingApproval" class="monitor-pending">{{ stats.pendingIterationLabel }} awaits approval</span>
      <template v-else>Current iteration</template>
    </div>
    <WidgetLoading v-if="loading" />
    <div v-else class="ares-stat-value">{{ stats?.currentIterationLabel ?? '—' }}</div>
  </div>
</template>

<style scoped>
.monitor-widget { height: 100%; box-sizing: border-box; justify-content: center; }
.monitor-pending { color: var(--ares-tone-orange); }
</style>
