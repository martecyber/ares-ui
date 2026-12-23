<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { DashboardLevel, DashboardWidgetDto, AqlCountData } from '@/api/dashboards';
import { dashboardEntityListRoute } from '@/utils/dashboardNavigation';
import WidgetLoading from './WidgetLoading.vue';

const props = defineProps<{
  widget: DashboardWidgetDto;
  data: AqlCountData | null;
  loading?: boolean;
  error?: string | null;
  level: DashboardLevel;
  scopeId: number | null;
  orgId: number | null;
}>();

const router = useRouter();

const entity = computed<string>(() => props.widget.config?.entity ?? '');
const aql = computed<string>(() => props.widget.config?.aql ?? '');

const target = computed(() =>
  dashboardEntityListRoute(entity.value, props.level, props.scopeId, props.orgId, aql.value));

/** A tile is coloured only when there is something to act on; a zero recedes. */
const count = computed(() => (props.loading || props.error ? null : props.data?.count ?? null));
const tone = computed(() => {
  const t = props.widget.config?.tone;
  return count.value && (t === 'red' || t === 'orange') ? t : null;
});

function go() {
  if (target.value) router.push(target.value);
}
</script>

<template>
  <div v-press class="ares-stat-card aql-count-widget" :class="[{ clickable: !!target && !loading && !error, 'aql-count-widget--zero': count === 0 },
    tone === 'red' && 'ares-stat-card--danger', tone === 'orange' && 'ares-stat-card--warn', tone && `aql-count-widget--${tone}`]" @click="!loading && !error && go()">
    <div class="ares-stat-label">{{ widget.title || entity }}</div>
    <WidgetLoading v-if="loading" />
    <div v-else-if="error" class="widget-error" v-tooltip.top="error">
      <i class="pi pi-exclamation-triangle" /><span>Failed to load</span>
    </div>
    <div v-else class="ares-stat-value">{{ data ? data.count : '—' }}</div>
  </div>
</template>

<style scoped>
.aql-count-widget { height: 100%; box-sizing: border-box; justify-content: center; }
.aql-count-widget.clickable { cursor: pointer; }
.aql-count-widget.clickable:hover { border-color: var(--p-primary-400); }
.aql-count-widget--red .ares-stat-value { color: var(--ares-tone-red); }
.aql-count-widget--orange .ares-stat-value { color: var(--ares-tone-orange); }
.aql-count-widget--zero .ares-stat-value { color: var(--ares-text-muted); }
.widget-error {
  display: flex; align-items: center; gap: 0.4rem;
  font-size: 0.78rem; color: var(--ares-error);
}
</style>
