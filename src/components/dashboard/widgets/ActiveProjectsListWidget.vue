<script setup lang="ts">
import { fmtDate } from '@/utils/date';
import { useRowLink } from '@/composables/useRowLink';
import { projectRef } from '@/api/project-refs';
import { orgSlug } from '@/api/org-refs';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { organizationsApi, type OrgDashboard } from '@/api/organizations';
import { statusLabel, statusSeverity } from '@/api/projects';
import AresBadge from '@/components/AresBadge.vue';
import WidgetLoading from './WidgetLoading.vue';

const props = defineProps<{ scopeId: number | null }>();
const router = useRouter();
const activeProjects = ref<OrgDashboard['activeProjects']>([]);
const loading = ref(true);

onMounted(async () => {
  if (!props.scopeId) { loading.value = false; return; }
  try {
    const dash = await organizationsApi.dashboard(props.scopeId);
    activeProjects.value = dash.activeProjects;
  } finally {
    loading.value = false;
  }
});

const rowClick = useRowLink();
// ISO dates compare as strings; en-CA is the local day in that form
const overdue = (end: string | null | undefined) => !!end && end < new Date().toLocaleDateString('en-CA');
function projectRoute(projectId: number) {
  return { name: 'organization-project-dashboard-detail', params: { orgSlug: orgSlug(props.scopeId!), projectRef: projectRef(projectId) } };
}
</script>

<template>
  <div class="ares-card widget-card">
    <div class="ares-card-section-header">
      <span>Active projects</span>
      <a v-if="scopeId" class="widget-link" @click="router.push({ name: 'organization-project-list', params: { orgSlug: orgSlug(scopeId) } })">All</a>
    </div>
    <div class="widget-body">
      <WidgetLoading v-if="loading" />
      <table v-else class="ares-table ares-table--clickable ares-table--rows">
        <thead>
          <tr><th>Name</th><th style="width:100px;">Status</th><th style="width:110px;">End</th></tr>
        </thead>
        <tbody>
          <tr v-for="eng in activeProjects" :key="eng.id" @click="rowClick($event, projectRoute(eng.id))">
            <td data-cell="title"><RouterLink class="row-link" :to="projectRoute(eng.id)">{{ eng.name }}</RouterLink></td>
            <td data-cell="status"><AresBadge :value="statusLabel(eng.status)" :severity="statusSeverity(eng.status)" /></td>
            <td data-cell="meta" data-label="End" class="end-cell" :class="{ 'end-cell--late': overdue(eng.endDate) }">
              {{ eng.endDate ? fmtDate(eng.endDate) : '—' }}<span v-if="overdue(eng.endDate)"> · overdue</span>
            </td>
          </tr>
          <tr v-if="!activeProjects.length"><td colspan="3" class="ares-table-empty">No active projects.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.widget-card { height: 100%; padding: 0; display: flex; flex-direction: column; }
.widget-body { flex: 1; min-height: 0; overflow: auto; }
.widget-link { font-size: 0.78rem; color: var(--ares-accent-muted); cursor: pointer; }
.end-cell { font-size: 0.78rem; color: var(--ares-text-muted); }
.end-cell--late { color: var(--ares-tone-red); font-weight: 700; }
.widget-link:hover { text-decoration: underline; }
</style>
