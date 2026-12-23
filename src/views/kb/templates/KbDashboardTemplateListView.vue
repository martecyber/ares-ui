<script setup lang="ts">
import AresEmptyState from '@/components/AresEmptyState.vue';
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Dialog from 'primevue/dialog';
import Textarea from 'primevue/textarea';
import AresLoadingState from '@/components/AresLoadingState.vue';
import { dashboardsApi, type DashboardSummary, type DashboardLevel, type TemplateDefault } from '@/api/dashboards';
import { confirmDialog } from '@/composables/useConfirmDialog';

const router = useRouter();

const LEVEL_OPTIONS: { label: string; value: DashboardLevel }[] = [
  { label: 'Project', value: 'PROJECT' },
  { label: 'Organization', value: 'ORGANIZATION' },
  { label: 'Platform', value: 'PLATFORM' },
];

const level = ref<DashboardLevel>('PROJECT');
const templates = ref<DashboardSummary[]>([]);
const defaults = ref<TemplateDefault[]>([]);
const defaultFor = (id: number) => {
  const mine = defaults.value.filter((d) => d.templateId === id);
  if (!mine.length) return '—';
  if (level.value !== 'PROJECT') return level.value === 'PLATFORM' ? 'Platform' : 'Organizations';
  return mine.map((d) => d.projectType ?? 'Any other type').join(', ');
};
const loading = ref(true);
const err = ref<string | null>(null);
const q = ref('');
const deleting = ref<number | null>(null);

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase();
  if (!needle) return templates.value;
  return templates.value.filter((t) =>
    t.name.toLowerCase().includes(needle) || (t.description ?? '').toLowerCase().includes(needle));
});

async function load() {
  loading.value = true;
  err.value = null;
  try {
    [templates.value, defaults.value] = await Promise.all([
      dashboardsApi.listTemplates(level.value), dashboardsApi.templateDefaults(level.value),
    ]);
  } catch {
    err.value = 'Failed to load dashboard templates.';
  } finally {
    loading.value = false;
  }
}
watch(level, load);
onMounted(load);

// ── Create dialog ────────────────────────────────────────────────────────────
const showCreate = ref(false);
const creating = ref(false);
const newName = ref('');
const newLevel = ref<DashboardLevel>('PROJECT');
const newDescription = ref('');

function openCreate() {
  newName.value = '';
  newLevel.value = level.value;
  newDescription.value = '';
  showCreate.value = true;
}

async function createTemplate() {
  if (!newName.value.trim()) return;
  creating.value = true;
  try {
    const created = await dashboardsApi.createTemplate({
      level: newLevel.value, name: newName.value.trim(), description: newDescription.value.trim() || undefined,
    });
    showCreate.value = false;
    router.push({ name: 'kb-dashboard-template-detail', params: { templateId: created.id } });
  } catch {
    err.value = 'Failed to create template.';
  } finally {
    creating.value = false;
  }
}

async function remove(e: Event, id: number) {
  e.stopPropagation();
  const ok = await confirmDialog({ header: 'Delete dashboard template', message: 'Delete this template? This can\'t be undone.' });
  if (!ok) return;
  deleting.value = id;
  try {
    await dashboardsApi.remove(id);
    templates.value = templates.value.filter((t) => t.id !== id);
  } catch {
    err.value = 'Failed to delete.';
  } finally {
    deleting.value = null;
  }
}
</script>

<template>
  <div>
    <div class="ares-page-header">
      <div>
        <h1 class="ares-page-title">Dashboard Templates</h1>
      </div>
      <Button icon="pi pi-plus" @click="openCreate" text size="small" v-tooltip.top="'New template'" aria-label="New template" />
    </div>

    <div style="display:flex; gap:0.6rem; margin-bottom:0.85rem; flex-wrap:wrap;">
      <Select aria-label="Level" v-model="level" :options="LEVEL_OPTIONS" option-label="label" option-value="value" style="width:160px;" />
      <InputText aria-label="Search templates" v-model="q" placeholder="Search templates…" style="max-width:280px;" />
    </div>

    <div v-if="err" class="ares-alert ares-alert--error" style="margin-bottom:0.75rem;">{{ err }}</div>

    <AresLoadingState v-if="loading" />
    <template v-else>
      <div class="ares-table-wrap">
        <table class="ares-table ares-table--rows ares-table--clickable">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th style="width:220px;">Default for</th>
              <th style="width:60px;"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in filtered" :key="t.id"
              @click="router.push({ name: 'kb-dashboard-template-detail', params: { templateId: t.id } })">
              <td data-cell="title" style="font-weight:500;">{{ t.name }}</td>
              <td data-cell="meta" data-label="Description" style="color:var(--ares-text-muted); font-size:0.85rem;">{{ t.description || '—' }}</td>
              <td data-cell="meta" data-label="Default for" style="font-size:0.85rem;">{{ defaultFor(t.id) }}</td>
              <td data-cell="actions" @click.stop style="text-align:right; padding-right:0.5rem;">
                <Button icon="pi pi-trash" text severity="danger" size="small"
                  :loading="deleting === t.id" @click="remove($event, t.id)" aria-label="Delete" />
              </td>
            </tr>
          </tbody>
        </table>
        <AresEmptyState v-if="!filtered.length"
          :message="`No ${LEVEL_OPTIONS.find(o => o.value === level)?.label.toLowerCase()} dashboard templates yet.`"
          action-label="New template" @action="openCreate" />
      </div>
    </template>

    <Dialog v-model:visible="showCreate" modal header="New dashboard template" style="width: 440px;">
      <div style="display:flex; flex-direction:column; gap:0.85rem;">
        <div class="ares-form-field">
          <label class="ares-form-label">Level</label>
          <Select aria-label="Level" v-model="newLevel" :options="LEVEL_OPTIONS" option-label="label" option-value="value" style="width:100%;" />
        </div>
        <div class="ares-form-field">
          <label class="ares-form-label">Name</label>
          <InputText aria-label="Name" v-model="newName" style="width:100%;" placeholder="Template name" @keyup.enter="createTemplate" />
        </div>
        <div class="ares-form-field">
          <label class="ares-form-label">Description (optional)</label>
          <Textarea aria-label="Description (optional)" v-model="newDescription" rows="2" style="width:100%;" placeholder="What this template is for…" />
        </div>
      </div>
      <template #footer>
        <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
        <Button label="Create" :disabled="!newName.trim()" :loading="creating" @click="createTemplate" />
      </template>
    </Dialog>
  </div>
</template>
