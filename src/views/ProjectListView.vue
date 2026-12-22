<script setup lang="ts">
import ColumnHeader from '@/components/ColumnHeader.vue';
import { ALL_ROWS, matchesSearch } from '@/utils/search';
import ListSearch from '@/components/ListSearch.vue';
import { fmtDate } from '@/utils/date';
import { useUrlState, useScrollMemory, usePageSize } from '@/composables/useUrlState';
import { useRowLink } from '@/composables/useRowLink';
import AresErrorState from '@/components/AresErrorState.vue';
import { toLoadError, type LoadError } from '@/utils/loadError';
import { projectRef } from '@/api/project-refs';
import { orgIdFromSlug, orgSlug } from '@/api/org-refs';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import AresBadge from '@/components/AresBadge.vue';
import Select from 'primevue/select';
import { projectsApi, STATUS_OPTIONS, statusSeverity, statusLabel, type Project, type ProjectStatus } from '@/api/projects';
import { useAuthStore } from '@/stores/auth';
import ProjectCreateDialog from '@/components/ProjectCreateDialog.vue';
import AppPagination from '@/components/AppPagination.vue';

const auth = useAuthStore();

const route = useRoute();
const router = useRouter();

const orgId = computed(() => orgIdFromSlug(route.params.orgSlug)!);

const pageSize = usePageSize();
const items = ref<Project[]>([]);
const loading = ref(false);
const loadError = ref<LoadError | null>(null);
const page = ref(0);
const totalPages = ref(0);
const total = ref(0);
const statusFilter = ref<ProjectStatus | null>(null);
const showCreateDialog = ref(false);
const search = ref('');
const sortCol = ref<string | null>(null);
const sortDir = ref<'asc' | 'desc' | null>(null);
const everything = computed(() => !!search.value || !!sortCol.value);

function onSort(col: string, dir: 'asc' | 'desc' | null) {
  sortDir.value = dir;
  sortCol.value = dir ? col : null;
}

const rows = computed(() => {
  let data = items.value.filter((p) => !search.value || matchesSearch(search.value, p.name, p.code, p.typeName));
  if (sortCol.value && sortDir.value) {
    const dir = sortDir.value === 'asc' ? 1 : -1;
    data = [...data].sort((a, b) => dir * String((a as any)[sortCol.value!] ?? '').localeCompare(String((b as any)[sortCol.value!] ?? ''), undefined, { numeric: true }));
  }
  return data;
});

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    const res = await projectsApi.list({
      organizationId: orgId.value,
      status: statusFilter.value ?? undefined,
      page: everything.value ? 0 : page.value,
      size: everything.value ? ALL_ROWS : pageSize.value,
    });
    items.value = res.items;
    total.value = res.total;
    totalPages.value = res.totalPages;
    // a shared or restored link can point past the end
    if (!res.items.length && page.value > 0) page.value = Math.max(0, res.totalPages - 1);
  } catch (e) {
    loadError.value = toLoadError(e);
  } finally {
    loading.value = false;
  }
}

useUrlState({ status: statusFilter, sort: sortCol, dir: sortDir, page, size: pageSize });
watch(everything, () => { page.value = 0; load(); });
useScrollMemory(loading);
const rowClick = useRowLink();
watch(pageSize, () => { if (page.value === 0) load(); else page.value = 0; });

function onFilter() { page.value = 0; load(); }
watch(page, load);

function projectRoute(eng: Project) {
  return { name: 'organization-project-dashboard-detail', params: { orgSlug: orgSlug(orgId.value), projectRef: projectRef(eng.id) } };
}

onMounted(load);
</script>

<template>
  <div>
    <div class="ares-page-header">
      <div>
        <h1 class="ares-page-title">Projects</h1>
      </div>
      <Button v-if="auth.isAdmin" icon="pi pi-plus" @click="showCreateDialog = true" text size="small" v-tooltip.top="'New project'" aria-label="New project" />
    </div>

    <div style="display:flex; gap:0.75rem; margin-bottom:1rem; align-items:center;">
      <ListSearch v-model="search" label="Search projects" />
      <Select
        v-model="statusFilter"
        :options="STATUS_OPTIONS"
        option-label="label"
        option-value="value"
        placeholder="All statuses"
        show-clear
        style="width:180px;"
        @change="onFilter"
      />
      <span v-if="!loading && !loadError" style="font-size:0.8rem; color:var(--ares-text-muted);">{{ total }} project{{ total !== 1 ? 's' : '' }}</span>
    </div>

    <div v-if="loading" class="ares-table-empty">Loading…</div>
    <AresErrorState v-else-if="loadError" :error="loadError" what="projects" @retry="load" />
    <template v-else>
      <div class="ares-table-wrap">
        <table class="ares-table ares-table--clickable ares-table--rows">
          <thead>
            <tr>
              <th style="width:190px;">Code</th>
              <th><ColumnHeader label="Name" :sortable="true" :sort-dir="sortCol === 'name' ? sortDir : null" popup-align="left" @update:sort-dir="onSort('name', $event)" /></th>
              <th style="width:160px;">Type</th>
              <th style="width:120px;">Status</th>
              <th style="width:130px;"><ColumnHeader label="Start" :sortable="true" :sort-dir="sortCol === 'startDate' ? sortDir : null" popup-align="left" @update:sort-dir="onSort('startDate', $event)" /></th>
              <th style="width:130px;"><ColumnHeader label="End" :sortable="true" :sort-dir="sortCol === 'endDate' ? sortDir : null" popup-align="left" @update:sort-dir="onSort('endDate', $event)" /></th>
              <th style="width:75px;">Members</th>
              <th style="width:130px;"><ColumnHeader label="Created" :sortable="true" :sort-dir="sortCol === 'createdAt' ? sortDir : null" popup-align="left" @update:sort-dir="onSort('createdAt', $event)" /></th>
              <th style="width:48px;"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="eng in rows" :key="eng.id" @click="rowClick($event, projectRoute(eng))">
              <td data-cell="meta">
                <code v-if="eng.code" style="font-size:0.75rem; color:var(--ares-accent);">{{ eng.code }}</code>
                <span v-else style="color:var(--ares-text-muted);">—</span>
              </td>
              <td data-cell="title" style="font-weight:500;"><RouterLink class="row-link" :to="projectRoute(eng)">{{ eng.name }}</RouterLink></td>
              <td data-cell="meta" style="color:var(--ares-text-muted); font-size:0.8rem;">{{ eng.typeName ?? '—' }}</td>
              <td data-cell="status"><AresBadge :value="statusLabel(eng.status)" :severity="statusSeverity(eng.status)" /></td>
              <td data-cell="meta" data-label="Start">{{ fmtDate(eng.startDate) }}</td>
              <td data-cell="meta" data-label="End">{{ fmtDate(eng.endDate) }}</td>
              <td data-cell="meta" data-label="Members">{{ eng.members.length }}</td>
              <td data-cell="extra">{{ fmtDate(eng.createdAt) }}</td>
              <td data-cell="actions" @click.stop>
                <Button
                  v-if="auth.isAdmin"
                  icon="pi pi-pencil"
                  size="small"
                  severity="secondary"
                  text
                  style="padding:0.25rem;"
                  v-tooltip.left="'Settings'"
                  @click="router.push({ name: 'organization-project-settings', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(eng.id) } })" aria-label="Settings" />
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="9" class="ares-table-empty">{{ search ? 'No projects match the search.' : 'No projects yet.' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <AppPagination v-if="!everything" :page="page" :total-pages="totalPages" :total="total" @prev="page--" @next="page++" @go="page = $event" :page-size="pageSize" @update:page-size="pageSize = $event" />
    </template>

    <ProjectCreateDialog
      v-model:visible="showCreateDialog"
      :org-id="orgId"
      @created="(eng) => { items.unshift(eng); total++; }"
    />

  </div>
</template>
