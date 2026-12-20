<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Message from 'primevue/message';
import { pluginsApi, type BrowsePlugin } from '@/api/plugins';
import { installPlugins, type PluginInstallState } from '@/utils/installPlugins';

const emit = defineEmits<{ (e: 'done'): void }>();

const loading = ref(true);
const loadError = ref(false);
const available = ref<BrowsePlugin[]>([]);
const selected = ref<string[]>([]);
const states = ref<Record<string, PluginInstallState>>({});
const installing = ref(false);
const finished = ref(false);

const choosable = (p: BrowsePlugin) => p.installable && !p.installedVersion && !!p.latestCompatibleVersion;

onMounted(async () => {
  try {
    available.value = (await pluginsApi.browse()).filter(choosable).sort((a, b) => a.displayName.localeCompare(b.displayName));
  } catch {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
});

const failedCount = computed(() => Object.values(states.value).filter((s) => s.status === 'failed').length);

async function install() {
  installing.value = true;
  const chosen = available.value.filter((p) => selected.value.includes(p.pluginId));
  await installPlugins(
    chosen,
    (p) => pluginsApi.installFromRepository(p.repositorySourceId, p.pluginId, p.latestCompatibleVersion!),
    (id, state) => { states.value = { ...states.value, [id]: state }; },
  );
  installing.value = false;
  finished.value = true;
}
</script>

<template>
  <div class="plugins-step">
    <p class="hint">
      Plugins add integrations and scanners (import formats, enrichment, tool dispatch). Pick the ones you
      want now; you can add or remove more later in Administration → Plugins. Optional.
    </p>

    <div v-if="loading" class="note">Loading the plugin catalog…</div>
    <Message v-else-if="loadError" severity="warn" :closable="false">
      The plugin catalog could not be reached. You can install plugins later from Administration → Plugins.
    </Message>
    <div v-else-if="available.length === 0" class="note">No additional plugins are available to install.</div>

    <ul v-else class="plugin-list">
      <li v-for="p in available" :key="p.pluginId">
        <input :id="`pl-${p.pluginId}`" v-model="selected" type="checkbox" class="plugin-check" :value="p.pluginId" :disabled="installing || finished" />
        <label :for="`pl-${p.pluginId}`" class="plugin-body">
          <span class="plugin-name">{{ p.displayName }}
            <span class="plugin-version">v{{ p.latestCompatibleVersion }}</span>
          </span>
          <span v-if="p.vendor" class="note">{{ p.vendor }}</span>
          <span v-if="p.description" class="note plugin-desc">{{ p.description }}</span>
        </label>
        <span class="plugin-state">
          <i v-if="states[p.pluginId]?.status === 'installing'" class="pi pi-spin pi-spinner" />
          <i v-else-if="states[p.pluginId]?.status === 'done'" class="pi pi-check ok" />
          <i v-else-if="states[p.pluginId]?.status === 'failed'" class="pi pi-times bad"
             :title="(states[p.pluginId] as any).message" />
        </span>
      </li>
    </ul>

    <template v-for="(s, id) in states" :key="id">
      <Message v-if="s.status === 'failed'" severity="error" :closable="false">{{ id }}: {{ s.message }}</Message>
    </template>
    <Message v-if="finished && failedCount === 0" severity="success" :closable="false">
      Selected plugins installed.
    </Message>

    <div class="actions">
      <Button v-if="!finished && selected.length > 0" label="Install selected" icon="pi pi-download"
              :loading="installing" @click="install" />
      <Button :label="finished || selected.length === 0 ? 'Go to dashboard' : 'Skip'"
              :severity="finished || selected.length === 0 ? undefined : 'secondary'"
              :disabled="installing" @click="emit('done')" />
    </div>
  </div>
</template>

<style scoped>
.plugins-step { display: flex; flex-direction: column; gap: 1rem; padding-top: 1rem; }
.hint { font-size: 0.85rem; line-height: 1.5; color: var(--ares-text-2); margin: 0; }
.note { font-size: 0.75rem; color: var(--ares-text-muted); }
.plugin-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; max-height: 22rem; overflow-y: auto; }
.plugin-list li { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.6rem 0; border-bottom: 1px solid var(--ares-border); }
.plugin-check { width: 1.1rem; height: 1.1rem; margin-top: 0.15rem; accent-color: #4141a2; cursor: pointer; }
.plugin-body { display: flex; flex-direction: column; gap: 0.15rem; flex: 1; cursor: pointer; min-width: 0; }
.plugin-name { font-weight: 600; color: var(--ares-text); font-size: 0.9rem; }
.plugin-version { font-weight: 400; color: var(--ares-text-muted); font-size: 0.75rem; margin-left: 0.35rem; }
.plugin-desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.plugin-state { width: 1.25rem; text-align: center; padding-top: 0.15rem; }
.ok { color: var(--ares-success, #22c55e); }
.bad { color: var(--ares-error); }
.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
</style>
