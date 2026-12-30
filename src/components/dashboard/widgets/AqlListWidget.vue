<script setup lang="ts">
import { useRowLink } from '@/composables/useRowLink';
import { fmtDate } from '@/utils/date';
import { isOverdue } from '@/utils/findingDue';
import FindingStatusBadges from '@/components/FindingStatusBadges.vue';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { DashboardLevel, DashboardWidgetDto, AqlListData } from '@/api/dashboards';
import type { Finding } from '@/api/findings';
import { dashboardEntityListRoute, dashboardEntityDetailRoute } from '@/utils/dashboardNavigation';
import { detectionStatusLabel, detectionStatusSeverity } from '@/api/detections';
import AresBadge from '@/components/AresBadge.vue';
import SeverityTag from '@/components/SeverityTag.vue';
import WidgetLoading from './WidgetLoading.vue';

const props = defineProps<{
  widget: DashboardWidgetDto;
  data: AqlListData | null;
  loading?: boolean;
  error?: string | null;
  level: DashboardLevel;
  scopeId: number | null;
  orgId: number | null;
}>();

const router = useRouter();

const entity = computed<string>(() => props.widget.config?.entity ?? '');
const aql = computed<string>(() => props.widget.config?.aql ?? '');
const items = computed(() => props.data?.items ?? []);

/** A findings list ordered by deadline has to show the deadline it is ordered by. */
const showDue = computed(() => entity.value === 'finding'
  && ['slaDeadline', 'dueDate'].includes(props.widget.config?.sortField ?? ''));

const overdue = (row: Record<string, any>) => isOverdue(row as Finding);

const listTarget = computed(() =>
  dashboardEntityListRoute(entity.value, props.level, props.scopeId, props.orgId, aql.value));

function rowTarget(row: Record<string, any>) {
  return dashboardEntityDetailRoute(entity.value, props.level, props.scopeId, props.orgId, row.id);
}

const rowClick = useRowLink();
function goToRow(event: MouseEvent, row: Record<string, any>) {
  const target = rowTarget(row);
  if (target) rowClick(event, target);
}

function goToList() {
  if (listTarget.value) router.push(listTarget.value);
}
</script>

<template>
  <div class="ares-card widget-card">
    <div class="ares-card-section-header">
      <span>{{ widget.title || entity }}</span>
      <a v-if="listTarget" class="widget-link" @click="goToList">View all</a>
    </div>
    <WidgetLoading v-if="loading" />
    <div v-else-if="error" class="widget-status widget-error" v-tooltip.top="error">
      <i class="pi pi-exclamation-triangle" /><span>Failed to load</span>
    </div>
    <div v-else class="widget-body" :class="{ 'widget-body--due': showDue }">
      <table class="ares-table ares-table--clickable ares-table--rows">
        <thead v-if="entity === 'finding'">
          <tr><th class="col-code" style="width:80px;">Code</th><th style="width:70px;">Priority</th><th>Title</th><th style="width:100px;">Status</th><th v-if="showDue" style="width:110px;">Due</th></tr>
        </thead>
        <thead v-else-if="entity === 'asset'">
          <tr><th style="width:90px;">Type</th><th>Identifier</th><th style="width:90px;">Code</th></tr>
        </thead>
        <thead v-else-if="entity === 'detection'">
          <tr><th style="width:70px;">Priority</th><th>Title</th><th style="width:110px;">Status</th><th style="width:120px;">Asset</th></tr>
        </thead>
        <tbody>
          <template v-if="entity === 'finding'">
            <tr v-for="row in items" :key="row.id" @click="goToRow($event, row)">
              <td data-cell="meta" class="col-code"><code style="font-size:max(var(--ares-min-text), 0.7rem); color:var(--ares-accent-muted);">{{ row.code ?? '—' }}</code></td>
              <td data-cell="priority" style="text-align:center;"><SeverityTag :level="row.severity" scale="priority" /></td>
              <td data-cell="title" style="font-size:0.82rem;"><RouterLink class="row-link" :to="rowTarget(row) ?? ''">{{ row.title }}</RouterLink></td>
              <td data-cell="status">
                <FindingStatusBadges :finding="row as Finding" />
              </td>
              <td v-if="showDue" data-cell="meta" data-label="Due" class="due" :class="{ 'due--late': overdue(row) }">
                {{ row.dueDate ? fmtDate(row.dueDate) : '—' }}
                <span v-if="overdue(row)" class="overdue-mark">Overdue</span>
              </td>
            </tr>
          </template>
          <template v-else-if="entity === 'asset'">
            <tr v-for="row in items" :key="row.id" @click="goToRow($event, row)">
              <td data-cell="meta"><span style="font-size:0.76rem; color:var(--ares-text-muted);">{{ row.type }}</span></td>
              <td data-cell="title" style="font-size:0.82rem;"><RouterLink class="row-link" :to="rowTarget(row) ?? ''">{{ row.identifier }}</RouterLink></td>
              <td data-cell="meta"><code style="font-size:max(var(--ares-min-text), 0.7rem); color:var(--ares-accent-muted);">{{ row.code ?? '—' }}</code></td>
            </tr>
          </template>
          <template v-else-if="entity === 'detection'">
            <tr v-for="row in items" :key="row.id" @click="goToRow($event, row)">
              <td data-cell="priority" style="text-align:center;"><SeverityTag :level="row.severity" short scale="priority" /></td>
              <td data-cell="title" style="font-size:0.82rem;"><div v-truncate class="ares-clamp"><RouterLink class="row-link" :to="rowTarget(row) ?? ''">{{ row.title }}</RouterLink></div></td>
              <td data-cell="status"><AresBadge :value="detectionStatusLabel(row.status)" :severity="detectionStatusSeverity(row.status)" style="font-size:max(var(--ares-min-text), 0.68rem);" /></td>
              <td data-cell="meta" style="font-size:0.76rem; color:var(--ares-text-muted);"><div v-truncate class="ares-truncate">{{ row.assetIdentifier ?? '—' }}</div></td>
            </tr>
          </template>
          <tr v-if="!items.length"><td :colspan="entity === 'finding' ? (showDue ? 5 : 4) : entity === 'detection' ? 4 : 3" class="ares-table-empty">Nothing to show.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.widget-card { height: 100%; padding: 0; display: flex; flex-direction: column; }
.widget-body { flex: 1; min-height: 0; overflow: auto; container-type: inline-size; }
/* In a half-width list the deadline matters more than the code, which the finding's page still shows. */
@media (min-width: 768px) {
  @container (max-width: 760px) { .widget-body--due .col-code { display: none; } }
}
.widget-link { font-size: 0.78rem; color: var(--ares-accent-muted); cursor: pointer; }
.widget-link:hover { text-decoration: underline; }
.widget-status {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 0.4rem;
  padding: 1rem; font-size: 0.8rem; color: var(--ares-text-muted);
}
.widget-status.widget-error { color: var(--ares-error); }
.due { font-size: 0.8rem; color: var(--ares-text-muted); white-space: nowrap; }
.due .overdue-mark { display: block; margin-left: 0; }
.due--late { color: var(--ares-tone-red); }
</style>
