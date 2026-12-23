<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { dashboardsApi, type ProjectDeadline } from '@/api/dashboards';
import { loadProjectRefs, projectRef } from '@/api/project-refs';
import { orgSlug } from '@/api/org-refs';
import { fmtDate } from '@/utils/date';
import { useRowLink } from '@/composables/useRowLink';
import AresErrorState from '@/components/AresErrorState.vue';
import { toLoadError, type LoadError } from '@/utils/loadError';

const rows = ref<ProjectDeadline[]>([]);
const loading = ref(true);
const error = ref<LoadError | null>(null);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    [rows.value] = await Promise.all([dashboardsApi.deadlines(), loadProjectRefs()]);
  } catch (e) {
    error.value = toLoadError(e);
  } finally {
    loading.value = false;
  }
}

const what = (r: ProjectDeadline) =>
  r.kind === 'OVERDUE' ? 'Overdue' : r.kind === 'ENDING' ? 'Ends soon' : `${r.iteration} awaits approval`;
const link = (r: ProjectDeadline) =>
  ({ name: 'organization-project-dashboard-detail', params: { orgSlug: orgSlug(r.organizationId), projectRef: projectRef(r.projectId) } });
const rowClick = useRowLink();

onMounted(load);
</script>

<template>
  <AresErrorState v-if="error" :error="error" what="project deadlines" @retry="load" />
  <section v-else class="ares-card ares-widget" aria-label="Project deadlines">
    <div class="ares-card-section-header"><span>Project deadlines</span></div>
    <div class="ares-widget-body">
      <p v-if="loading" class="deadlines-empty" role="status">Loading…</p>
      <p v-else-if="!rows.length" class="deadlines-empty">Nothing overdue, ending in the next 14 days or waiting for approval.</p>
      <table v-else class="ares-table ares-table--clickable ares-table--rows">
        <thead><tr><th>Project</th><th class="deadlines-what">State</th><th class="deadlines-date">End</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="`${r.projectId}-${r.kind}`" @click="rowClick($event, link(r))">
            <td data-cell="title">
              <RouterLink class="row-link" :to="link(r)">{{ r.projectName }}</RouterLink>
              <span class="deadlines-client">{{ r.organizationName }}</span>
            </td>
            <td data-cell="status" :class="`deadlines-${r.kind.toLowerCase()}`">{{ what(r) }}</td>
            <td data-cell="meta" data-label="End">{{ r.date ? fmtDate(r.date) : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.deadlines-empty { margin: 0; font-size: 0.85rem; color: var(--ares-text-muted); }
.deadlines-what { width: 150px; }
.deadlines-date { width: 100px; }
.deadlines-client { display: block; font-size: 0.75rem; color: var(--ares-text-muted); }
.deadlines-overdue { color: var(--ares-tone-red); font-weight: 700; }
.deadlines-ending, .deadlines-approval { color: var(--ares-tone-orange); }
</style>
