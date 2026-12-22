<script setup lang="ts">
import FindingBulkBar from '@/components/FindingBulkBar.vue';
import { isOverdue } from '@/utils/findingDue';
import { fmtDate } from '@/utils/date';
import { useUrlState, useScrollMemory, usePageSize } from '@/composables/useUrlState';
import { useRowLink } from '@/composables/useRowLink';
import FindingStatusBadges from '@/components/FindingStatusBadges.vue';
import AresErrorState from '@/components/AresErrorState.vue';
import { toLoadError, type LoadError } from '@/utils/loadError';
import { useAuthStore } from '@/stores/auth';
import { byId } from '@/api/entity-refs';
import { orgIdFromSlug, orgSlug } from '@/api/org-refs';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ColumnHeader from '@/components/ColumnHeader.vue';
import QueryBar from '@/components/QueryBar.vue';
import AresLoadingState from '@/components/AresLoadingState.vue';
import { findingsApi, SEVERITIES, type Finding } from '@/api/findings';
import { severityToPriorityLabel } from '@/utils/cvss';
import { findingStatusesApi } from '@/api/finding-statuses';
import { projectsApi, type Project } from '@/api/projects';
import SeverityTag from '@/components/SeverityTag.vue';
import AppPagination from '@/components/AppPagination.vue';

const auth = useAuthStore();
const route = useRoute();

const orgId = computed(() => orgIdFromSlug(route.params.orgSlug)!);

const pageSize = usePageSize();
const items = ref<Finding[]>([]);
const loading = ref(false);
const loadError = ref<LoadError | null>(null);
const page = ref(0);
const totalPages = ref(0);
const total = ref(0);

const statusOptions = ref<{ label: string; value: string }[]>([]);
const projectOptions = ref<{ label: string; value: string }[]>([]);
const projectNameById = ref<Record<number, string>>({});

const severityOptions = SEVERITIES.map((s) => ({ label: severityToPriorityLabel(s), value: s }));

const projectFilter  = ref<string[]>([]);
const severityFilter = ref<string[]>([]);
const statusFilter   = ref<string[]>([]);
const sortCol = ref<string | null>(null);
const sortDir = ref<'asc' | 'desc' | null>(null);
const selected = ref<number[]>([]);
const statusChoices = ref<{ label: string; value: number }[]>([]);
const allSelected = computed(() => !!items.value.length && items.value.every((f) => selected.value.includes(f.id)));
function toggleAll() { selected.value = allSelected.value ? [] : items.value.map((f) => f.id); }
function onBulkDone() { selected.value = []; load(); }
const searchState = ref<{ mode: 'basic' | 'aql'; value: string }>({ mode: 'basic', value: '' });

function onSearch(payload: { mode: 'basic' | 'aql'; value: string }) {
  searchState.value = payload;
  page.value = 0;
  load();
}

async function load() {
  selected.value = [];
  loading.value = true;
  loadError.value = null;
  try {
    const res = await findingsApi.list({
      organizationId: orgId.value,
      projectIds: projectFilter.value.length ? projectFilter.value.map(Number) : undefined,
      includeDrafts: false,
      severity: severityFilter.value.length ? severityFilter.value : undefined,
      statusId: statusFilter.value.length ? statusFilter.value.map(Number) : undefined,
      q: searchState.value.mode === 'basic' && searchState.value.value ? searchState.value.value : undefined,
      aql: searchState.value.mode === 'aql' && searchState.value.value ? searchState.value.value : undefined,
      page: page.value,
      size: pageSize.value,
      sortBy: sortCol.value === 'severity' ? 'priority' : sortCol.value ?? undefined,
      sortDir: sortDir.value ?? undefined,
    });
    items.value = res.items;
    total.value = res.total;
    totalPages.value = res.totalPages;
    // a shared or restored link can point past the end
    if (!res.items.length && page.value > 0) page.value = Math.max(0, res.totalPages - 1);
  } catch (e: any) {
    loadError.value = toLoadError(e);
    items.value = [];
    total.value = 0;
    totalPages.value = 0;
  } finally {
    loading.value = false;
  }
}

useUrlState({
  search: searchState, project: projectFilter, severity: severityFilter, status: statusFilter,
  sort: sortCol, dir: sortDir, page, size: pageSize,
});
useScrollMemory(loading);
const rowClick = useRowLink();
function findingRoute(findingId: number) {
  return { name: 'organization-finding-detail', params: { orgSlug: orgSlug(orgId.value), findingRef: byId(findingId) } };
}
watch(pageSize, () => { if (page.value === 0) load(); else page.value = 0; });

function onFilter() { page.value = 0; load(); }

function onSort(col: string, dir: 'asc' | 'desc' | null) {
  sortDir.value = dir;
  sortCol.value = dir === null ? null : col;
  onFilter();
}

watch(page, load);

onMounted(async () => {
  const [statuses, engs] = await Promise.all([
    auth.isClient ? [] : findingStatusesApi.list().catch(() => []),
    projectsApi.list({ organizationId: orgId.value, size: 200 }).catch(() => ({ items: [] as Project[] })),
  ]);
  statusOptions.value = statuses.map((s) => ({ label: s.name.replace(/_/g, ' '), value: String(s.id) }));
  statusChoices.value = statuses.map((s) => ({ label: s.name.replace(/_/g, ' '), value: s.id }));
  projectOptions.value = engs.items.map((e) => ({ label: e.name, value: String(e.id) }));
  projectNameById.value = Object.fromEntries(engs.items.map((e) => [e.id, e.name]));
  await load();
});
</script>

<template>
  <div>
    <div class="ares-page-header">
      <div>
        <h1 class="ares-page-title">Findings</h1>
      </div>
      <span v-if="!loading && !loadError" style="font-size:0.8rem; color:var(--ares-text-muted);">
        {{ total }} finding{{ total !== 1 ? 's' : '' }}
      </span>
    </div>

    <div style="margin-bottom:1rem;">
      <QueryBar entity="finding" placeholder="Search title, code…" :organization-id="orgId" :initial-search="searchState" @search="onSearch" />
    </div>

    <template v-if="loading">
      <AresLoadingState />
    </template>
    <AresErrorState v-else-if="loadError" :error="loadError" what="findings" @retry="load" />
    <template v-else>
      <div class="ares-table-wrap">
        <table class="ares-table ares-table--clickable ares-table--rows">
          <thead>
            <tr>
              <th v-if="!auth.isClient" style="width:44px;"><input type="checkbox" :checked="allSelected" aria-label="Select all on this page" @change="toggleAll" /></th>
              <th style="width:120px;">Code</th>
              <th class="col-project" style="width:160px; position:relative;">
                <ColumnHeader
                  label="Project"
                  :filter-options="projectOptions"
                  :filter-value="projectFilter"
                  popup-align="left"
                  @update:filter-value="projectFilter = $event; onFilter()"
                />
              </th>
              <th style="position:relative;">
                <ColumnHeader
                  label="Title"
                  :sortable="true"
                  :sort-dir="sortCol === 'title' ? sortDir : null"
                  sort-asc-label="A → Z"
                  sort-desc-label="Z → A"
                  popup-align="left"
                  @update:sort-dir="onSort('title', $event)"
                />
              </th>
              <th style="width:110px; text-align:center; position:relative;">
                <ColumnHeader
                  label="Priority"
                  :sortable="true"
                  :sort-dir="sortCol === 'severity' ? sortDir : null"
                  sort-asc-label="Most urgent first"
                  sort-desc-label="Least urgent first"
                  :filter-options="severityOptions"
                  :filter-value="severityFilter"
                  popup-align="left"
                  @update:sort-dir="onSort('severity', $event)"
                  @update:filter-value="severityFilter = $event; onFilter()"
                />
              </th>
              <th style="width:150px; text-align:center; position:relative;">
                <ColumnHeader
                  label="Status"
                  :filter-options="statusOptions"
                  :filter-value="statusFilter"
                  popup-align="left"
                  @update:filter-value="statusFilter = $event; onFilter()"
                />
              </th>
              <th style="width:100px; position:relative;">
                <ColumnHeader
                  label="Due date"
                  :sortable="true"
                  :sort-dir="sortCol === 'dueDate' ? sortDir : null"
                  sort-asc-label="Earliest first"
                  sort-desc-label="Latest first"
                  popup-align="right"
                  @update:sort-dir="onSort('dueDate', $event)"
                />
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="f in items"
              :key="f.id"
              @click="rowClick($event, findingRoute(f.id))"
            >
              <td v-if="!auth.isClient" data-cell="select" @click.stop><input v-model="selected" type="checkbox" :value="f.id" :aria-label="`Select ${f.title}`" /></td>
              <td data-cell="meta">
                <code v-if="f.code" style="font-size:max(var(--ares-min-text), 0.72rem); color:var(--ares-accent);">{{ f.code }}</code>
                <span v-else style="color:var(--ares-text-muted);">—</span>
              </td>
              <td data-cell="meta" class="col-project" style="font-size:0.8rem; color:var(--ares-text-muted);">{{ projectNameById[f.projectId] ?? '—' }}</td>
              <td data-cell="title"><RouterLink class="row-link" :to="findingRoute(f.id)">{{ f.title }}</RouterLink></td>
              <td data-cell="priority" style="text-align:center;"><SeverityTag :level="f.severity" scale="priority" /></td>
              <td data-cell="status" style="text-align:center;">
                <FindingStatusBadges :finding="f" />
              </td>
              <td data-cell="meta" data-label="Due" style="font-size:0.8rem;"
                :style="{ color: isOverdue(f) ? 'var(--ares-error)' : 'var(--ares-text-muted)' }">
                {{ f.dueDate ? fmtDate(f.dueDate) : '—' }}
                <span v-if="isOverdue(f)" class="overdue-mark">Overdue</span>
              </td>
            </tr>
            <tr v-if="!items.length">
              <td colspan="7" class="ares-table-empty">No findings match the selected filters.</td>
            </tr>
          </tbody>
        </table>
      </div>
        <FindingBulkBar :selected="selected" :statuses="statusChoices" @done="onBulkDone" @clear="selected = []" />
      <AppPagination :page="page" :total-pages="totalPages" :total="total" @prev="page--" @next="page++" @go="page = $event" :page-size="pageSize" @update:page-size="pageSize = $event" />
    </template>
  </div>
</template>
