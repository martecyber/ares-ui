<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { organizationsApi } from '@/api/organizations';
import { findingsApi } from '@/api/findings';
import { orgSlug } from '@/api/org-refs';
import { dashboardsApi, type UntriagedRow } from '@/api/dashboards';
import { loadProjectRefs, projectRef } from '@/api/project-refs';
import Popover from 'primevue/popover';
import AresErrorState from '@/components/AresErrorState.vue';
import { toLoadError, type LoadError } from '@/utils/loadError';

// "Open" means not closed yet, as on the organization dashboards.
const UNCLOSED = 'isDraft == false AND status IN [open, in_review]';
const COLUMNS = [
  { key: 'p0', label: 'P0', aql: `priority == "P0" AND ${UNCLOSED}` },
  { key: 'p1', label: 'P1', aql: `priority == "P1" AND ${UNCLOSED}` },
  { key: 'late', label: 'SLA exceeded', aql: `slaDeadline != null AND slaDeadline < now AND ${UNCLOSED}` },
] as const;

// Detections nobody has looked at. There is no client-wide detections list, so a figure opens its projects.
const UNTRIAGED = [
  { key: 'p0', label: 'New P0', priority: 'P0' },
  { key: 'p1', label: 'New P1', priority: 'P1' },
] as const;

interface Row { id: number; name: string; counts: number[] | null }

const rows = ref<Row[]>([]);
const loading = ref(true);
const error = ref<LoadError | null>(null);

const untriaged = ref<UntriagedRow[] | null>(null);
const newCount = (orgId: number, key: 'p0' | 'p1') =>
  (untriaged.value ?? []).reduce((sum, u) => (u.organizationId === orgId ? sum + u[key] : sum), 0);

// only clients with something to do, most overdue and most urgent first; unknown counts stay visible
const shown = computed(() => rows.value
  .filter((r) => !r.counts || r.counts.some((n) => n > 0) || newCount(r.id, 'p0') + newCount(r.id, 'p1') > 0)
  .sort((a, b) => weight(b) - weight(a) || newCount(b.id, 'p0') - newCount(a.id, 'p0')));

const drill = ref<InstanceType<typeof Popover> | null>(null);
const drillColumn = ref<(typeof UNTRIAGED)[number]>(UNTRIAGED[0]);
const drillOrg = ref<number | null>(null);
const drillRows = computed(() =>
  (untriaged.value ?? []).filter((u) => u.organizationId === drillOrg.value && u[drillColumn.value.key] > 0));
function openDrill(event: Event, orgId: number, column: (typeof UNTRIAGED)[number]) {
  drillOrg.value = orgId;
  drillColumn.value = column;
  drill.value?.show(event);
}
const detectionsLink = (u: UntriagedRow) => ({
  name: 'organization-project-detection-list',
  params: { orgSlug: orgSlug(u.organizationId), projectRef: projectRef(u.projectId) },
  query: { aql: `status == "new" AND priority == "${drillColumn.value.priority}"` },
});
const weight = (r: Row) => (r.counts ? r.counts[2]! * 1e6 + r.counts[0]! * 1e3 + r.counts[1]! : -1);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    const [{ items }] = await Promise.all([
      organizationsApi.list({ status: 'active', size: 200 }),
      // on failure the two columns say so; the findings still show
      Promise.all([dashboardsApi.untriaged(), loadProjectRefs()])
        .then(([u]) => { untriaged.value = u; })
        .catch(() => { untriaged.value = null; }),
    ]);
    const result: Row[] = [];
    // a few organizations at a time, to go easy on the server
    for (let i = 0; i < items.length; i += 4) {
      result.push(...await Promise.all(items.slice(i, i + 4).map(async (o) => {
        try {
          const counts = await Promise.all(COLUMNS.map((c) =>
            findingsApi.list({ organizationId: o.id, aql: c.aql, size: 1 }).then((p) => p.total)));
          return { id: o.id, name: o.name, counts };
        } catch {
          return { id: o.id, name: o.name, counts: null };
        }
      })));
    }
    rows.value = result;
  } catch (e) {
    error.value = toLoadError(e);
  } finally {
    loading.value = false;
  }
}

const link = (r: Row, aql: string) => ({ name: 'organization-finding-list', params: { orgSlug: orgSlug(r.id) }, query: { aql } });

onMounted(load);
</script>

<template>
  <AresErrorState v-if="error" :error="error" what="the client summary" @retry="load" />
  <section v-else class="ares-card ares-widget" aria-labelledby="attention-title">
    <div class="ares-card-section-header"><h2 id="attention-title">Needs attention</h2></div>
    <div class="ares-widget-body">
    <p v-if="loading" class="attention-empty" role="status">Checking every client…</p>
    <p v-else-if="!shown.length" class="attention-empty">No client has open P0 or P1 findings, findings past their SLA or new urgent detections.</p>
    <table v-else class="ares-table ares-table--rows">
      <thead>
        <tr>
          <th>Client</th><th v-for="c in COLUMNS" :key="c.key" class="attention-col">{{ c.label }}</th>
          <th v-for="c in UNTRIAGED" :key="c.key" class="attention-col" title="Detections not triaged yet">{{ c.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in shown" :key="r.id">
          <td data-cell="title"><RouterLink class="row-link" :to="{ name: 'organization-detail', params: { orgSlug: orgSlug(r.id) } }">{{ r.name }}</RouterLink></td>
          <td v-for="(c, i) in COLUMNS" :key="c.key" data-cell="meta" :data-label="c.label">
            <span v-if="!r.counts" title="Couldn’t load">?</span>
            <RouterLink v-else-if="r.counts[i]" class="row-link attention-count" :to="link(r, c.aql)"
              :aria-label="`${r.counts[i]} ${c.label} for ${r.name}`">{{ r.counts[i] }}</RouterLink>
            <span v-else class="attention-zero">0</span>
          </td>
          <td v-for="c in UNTRIAGED" :key="c.key" data-cell="meta" :data-label="c.label">
            <span v-if="!untriaged" title="Couldn’t load">?</span>
            <button v-else-if="newCount(r.id, c.key)" type="button" class="attention-new attention-count"
              :aria-label="`${newCount(r.id, c.key)} new ${c.priority} detections for ${r.name}, by project`"
              @click="openDrill($event, r.id, c)">{{ newCount(r.id, c.key) }}</button>
            <span v-else class="attention-zero">0</span>
          </td>
        </tr>
      </tbody>
    </table>
    </div>
    <Popover ref="drill">
      <ul class="attention-drill">
        <li v-for="u in drillRows" :key="u.projectId">
          <RouterLink class="row-link" :to="detectionsLink(u)">{{ u.projectName }}</RouterLink>
          <span>{{ u[drillColumn.key] }}</span>
        </li>
      </ul>
    </Popover>
  </section>
</template>

<style scoped>
.ares-card-section-header h2 { font: inherit; margin: 0; }
.attention-empty, .attention-zero { color: var(--ares-text-muted); }
.attention-empty { margin: 0; font-size: 0.85rem; }
.attention-col { width: 110px; }
@media (max-width: 767px) { .attention-col { width: auto; } }
.attention-count { font-weight: 700; color: var(--ares-tone-red); }
.attention-new { background: none; border: 0; padding: 0; font: inherit; font-weight: 700; cursor: pointer; text-decoration: underline dotted; }
.attention-drill { list-style: none; margin: 0; padding: 0; min-width: 240px; }
.attention-drill li { display: flex; justify-content: space-between; gap: 1.5rem; padding: 0.25rem 0; }
</style>
