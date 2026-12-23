<script setup lang="ts">
/**
 * Editor for one dashboard template — a template IS a Dashboard row (isTemplate=true,
 * scopeId=null), so the entire widget-editing surface (drag/resize/add/configure/save) is
 * DashboardHost.vue's existing `dashboardId`-pinned mode (built for the presentation player),
 * reused here unmodified. Only the header (name/level/description, a trimmed control row with
 * no switcher/new-dashboard/set-default — none of those make sense for a single fixed template)
 * is specific to this page.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import ProgressSpinner from 'primevue/progressspinner';
import AresBadge from '@/components/AresBadge.vue';
import { dashboardsApi, type DashboardDto } from '@/api/dashboards';
import MultiSelect from 'primevue/multiselect';
import ToggleSwitch from 'primevue/toggleswitch';
import { projectTypesApi } from '@/api/project-types';
import DashboardHost from '@/components/dashboard/DashboardHost.vue';

const route = useRoute();
const router = useRouter();
const id = computed(() => Number(route.params.templateId));

const template = ref<DashboardDto | null>(null);
const loading = ref(true);
const err = ref<string | null>(null);

const hostRef = ref<InstanceType<typeof DashboardHost> | null>(null);
const host = computed(() => hostRef.value as unknown as Record<string, any> | null);

async function load() {
  loading.value = true;
  err.value = null;
  try {
    template.value = await dashboardsApi.get(id.value);
  } catch {
    err.value = 'Failed to load this template.';
  } finally {
    loading.value = false;
  }
}
onMounted(load);

// ── Default for — which new scopes start with a copy of this template ────────
// '' stands for "project types with no default of their own", which the API writes as null.
const typeOptions = ref<{ label: string; value: string }[]>([]);
const types = ref<string[]>([]);
const isDefault = ref(false);
const primary = ref(false);

async function loadDefaults() {
  const t = template.value;
  if (!t) return;
  const [all, projectTypes] = await Promise.all([
    dashboardsApi.templateDefaults(t.level),
    t.level === 'PROJECT' ? projectTypesApi.list() : Promise.resolve([]),
  ]);
  const mine = all.filter((d) => d.templateId === t.id);
  typeOptions.value = [{ label: 'Any other type', value: '' },
    ...projectTypes.filter((p) => !p.disabled).map((p) => ({ label: p.name, value: p.code }))];
  types.value = mine.map((d) => d.projectType ?? '');
  isDefault.value = mine.length > 0;
  primary.value = mine.some((d) => d.primary);
}
watch(() => template.value?.id, () => { loadDefaults().catch(() => { err.value = 'Failed to load what this template is a default for.'; }); });

async function saveDefaults() {
  const t = template.value;
  if (!t) return;
  const chosen = t.level === 'PROJECT' ? types.value : isDefault.value ? [''] : [];
  try {
    await dashboardsApi.setTemplateDefaults(t.id, chosen.map((v) => ({ projectType: v || null, primary: primary.value })));
  } catch {
    err.value = 'Failed to save the defaults.';
    await loadDefaults();
  }
}

// ── Description — edited inline here, independently of DashboardHost's own name/widget save ──
const editingDescription = ref(false);
const descriptionDraft = ref('');
const savingDescription = ref(false);

function startEditDescription() {
  descriptionDraft.value = template.value?.description ?? '';
  editingDescription.value = true;
}

async function saveDescription() {
  if (!template.value) return;
  savingDescription.value = true;
  try {
    await dashboardsApi.update(template.value.id, { description: descriptionDraft.value.trim() });
    template.value.description = descriptionDraft.value.trim() || null;
    editingDescription.value = false;
  } catch {
    err.value = 'Failed to save description.';
  } finally {
    savingDescription.value = false;
  }
}

// DashboardHost's own saveLayout() persists a name change together with the widget layout —
// re-fetch afterward so this page's own header (name/level badge) reflects a rename too.
async function onSaved() {
  template.value = await dashboardsApi.get(id.value).catch(() => template.value);
}
</script>

<template>
  <div>
    <div v-if="loading" style="display:flex; justify-content:center; padding:4rem;">
      <ProgressSpinner />
    </div>
    <div v-else-if="err" class="ares-alert ares-alert--error">{{ err }}</div>

    <template v-else-if="template">
      <div class="ares-page-header" style="margin-bottom:0.75rem;">
        <div style="display:flex; align-items:center; gap:0.6rem; min-width:0;">
          <Button icon="pi pi-arrow-left" text size="small" @click="router.push({ name: 'kb-dashboard-template-list' })" aria-label="Back" />
          <InputText v-if="host?.editMode" v-model="host.editingName" style="min-width:180px; max-width:320px;" placeholder="Template name" />
          <h1 v-else class="ares-page-title" style="margin:0;">{{ template.name }}</h1>
          <AresBadge :value="template.level" severity="secondary" />
        </div>
        <div style="display:flex; gap:0.4rem; align-items:center;">
          <template v-if="host?.canEdit">
            <template v-if="host.editMode">
              <Button icon="pi pi-plus" severity="secondary" @click="host.showAddDialog = true" text size="small" v-tooltip.top="'Add widget'" aria-label="Add widget" />
              <Button icon="pi pi-check" text size="small" :loading="host.saving" v-tooltip.top="'Save'" @click="host.saveLayout().then(onSaved)" aria-label="Save" />
              <Button icon="pi pi-times" text size="small" severity="danger" v-tooltip.top="'Cancel'" @click="host.toggleEditMode()" aria-label="Cancel" />
            </template>
            <Button v-else icon="pi pi-pencil" text size="small" severity="secondary" v-tooltip.top="'Edit template'" @click="host.toggleEditMode()" aria-label="Edit template" />
          </template>
        </div>
      </div>

      <div style="margin-bottom:1.25rem;">
        <div v-if="!editingDescription" style="display:flex; align-items:flex-start; gap:0.4rem;">
          <p style="margin:0; font-size:0.85rem; color:var(--ares-text-muted); flex:1;">
            {{ template.description || 'No description yet.' }}
          </p>
          <Button icon="pi pi-pencil" text rounded size="small" v-tooltip.top="'Edit description'" @click="startEditDescription" aria-label="Edit description" />
        </div>
        <div v-else style="display:flex; flex-direction:column; gap:0.5rem; max-width:520px;">
          <Textarea v-model="descriptionDraft" rows="2" style="width:100%;" placeholder="What this template is for…" />
          <div style="display:flex; gap:0.4rem; justify-content:flex-end;">
            <Button label="Cancel" size="small" text severity="secondary" @click="editingDescription = false" />
            <Button label="Save" size="small" :loading="savingDescription" @click="saveDescription" />
          </div>
        </div>
      </div>

      <div class="template-defaults">
        <template v-if="template.level === 'PROJECT'">
          <label for="default-types">Default for new projects of type</label>
          <MultiSelect input-id="default-types" v-model="types" :options="typeOptions" option-label="label" option-value="value"
            placeholder="None" display="chip" style="min-width:280px;" @change="saveDefaults" />
        </template>
        <template v-else>
          <label for="default-scope">Default for new {{ template.level === 'PLATFORM' ? 'platform dashboards' : 'organizations' }}</label>
          <ToggleSwitch input-id="default-scope" v-model="isDefault" @change="saveDefaults" />
        </template>
        <template v-if="template.level === 'PROJECT' ? types.length : isDefault">
          <span class="template-defaults__pair">
            <label for="default-primary">Opens first</label>
            <ToggleSwitch input-id="default-primary" v-model="primary" @change="saveDefaults" />
          </span>
        </template>
      </div>

      <DashboardHost ref="hostRef" :level="template.level" :scope-id="null" :dashboard-id="template.id" />
    </template>
  </div>
</template>

<style scoped>
.template-defaults { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 0.9rem; margin-bottom: 1rem; font-size: 0.85rem; }
.template-defaults__pair { display: inline-flex; align-items: center; gap: 0.6rem; }
</style>
