<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import { organizationsApi, type Organization } from '@/api/organizations';
import { projectsApi, type Project } from '@/api/projects';
import { orgSlug } from '@/api/org-refs';
import { projectRef } from '@/api/project-refs';
import { jumpTarget } from '@/utils/jumpTarget';

interface Entry { label: string; hint: string; to: string }

const props = defineProps<{ pages: { label: string; to: object }[] }>();
const visible = defineModel<boolean>('visible', { required: true });

const router = useRouter();
const query = ref('');
const active = ref(0);
const organizations = ref<Organization[]>([]);
const projects = ref<Project[]>([]);
const failed = ref(false);

watch(visible, async (open) => {
  if (!open) return;
  query.value = '';
  failed.value = false;
  try {
    const [o, p] = await Promise.all([organizationsApi.list({ size: 200 }), projectsApi.list({ size: 200 })]);
    organizations.value = o.items;
    projects.value = p.items;
  } catch {
    failed.value = true;
  }
});

const results = computed<Entry[]>(() => {
  const q = query.value.trim().toLowerCase();
  const matches = (...values: (string | null | undefined)[]) => values.some((v) => v?.toLowerCase().includes(q));
  const code = jumpTarget(query.value, projects.value.map((p) => p.code ?? '').filter(Boolean));
  return [
    ...(code ? [{ label: query.value.trim().toUpperCase(), hint: 'Go to code', to: code }] : []),
    ...props.pages.filter((p) => matches(p.label))
      .map((p) => ({ label: p.label, hint: 'Page', to: router.resolve(p.to).fullPath })),
    ...organizations.value.filter((o) => matches(o.name, o.slug))
      .map((o) => ({ label: o.name, hint: 'Organization', to: `/organizations/${orgSlug(o.id)}` })),
    ...projects.value.filter((p) => matches(p.name, p.code))
      .map((p) => ({ label: p.name, hint: p.code ?? 'Project', to: `/organizations/${orgSlug(p.organizationId)}/projects/${projectRef(p.id)}` })),
  ].slice(0, 12);
});

watch(query, () => { active.value = 0; });

function go(entry: Entry | undefined) {
  if (!entry) return;
  visible.value = false;
  router.push(entry.to);
}

function move(step: number) {
  const n = results.value.length;
  if (n) active.value = (active.value + step + n) % n;
}

function onShortcut(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    visible.value = !visible.value;
  }
}
onMounted(() => window.addEventListener('keydown', onShortcut));
onBeforeUnmount(() => window.removeEventListener('keydown', onShortcut));
</script>

<template>
  <Dialog v-model:visible="visible" modal header="Go to" position="top" dismissable-mask
    :style="{ width: '34rem', maxWidth: 'calc(100vw - 1rem)' }">
    <InputText v-model="query" autofocus class="w-full" role="combobox" aria-controls="palette-results" aria-expanded="true"
      :aria-activedescendant="results.length ? `palette-${active}` : undefined"
      aria-label="Organization, project, page or finding code" placeholder="Organization, project, page or finding code…"
      @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="go(results[active])" />
    <p v-if="failed" class="palette-empty">Couldn’t load organizations and projects. Pages still work.</p>
    <ul id="palette-results" role="listbox" class="palette-list">
      <li v-for="(r, i) in results" :id="`palette-${i}`" :key="r.to + r.label" role="option" :aria-selected="i === active"
        :class="{ 'palette-item--active': i === active }" class="palette-item" @mousemove="active = i" @click="go(r)">
        <span>{{ r.label }}</span><span class="palette-hint">{{ r.hint }}</span>
      </li>
    </ul>
    <p v-if="!results.length" class="palette-empty">Nothing matches “{{ query }}”.</p>
  </Dialog>
</template>

<style scoped>
.palette-list { list-style: none; margin: 0.75rem 0 0; padding: 0; max-height: 50vh; overflow-y: auto; }
.palette-item { display: flex; justify-content: space-between; gap: 1rem; padding: 0.55rem 0.6rem; cursor: pointer; border-radius: var(--ares-radius); }
.palette-item--active { background: var(--ares-surface-2); }
.palette-hint { color: var(--ares-text-muted); font-size: 0.78rem; white-space: nowrap; }
.palette-empty { color: var(--ares-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
</style>
