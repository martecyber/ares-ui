<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Select from 'primevue/select';
import InputText from 'primevue/inputtext';
import { adminSettingsApi } from '@/api/admin-settings';
import { TIMEZONES } from '@/constants/timezones';

const timezone = ref('');
const publicUrl = ref('');
const saving = ref(false);
const loading = ref(true);
const successMsg = ref<string | null>(null);
const err = ref<string | null>(null);

async function load() {
  loading.value = true;
  err.value = null;
  try {
    const s = await adminSettingsApi.get();
    timezone.value = s.timezone;
    publicUrl.value = s.publicUrl ?? '';
  } catch (e: any) {
    err.value = e?.response?.data?.message ?? e.message ?? 'Failed to load settings.';
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  err.value = null;
  successMsg.value = null;
  try {
    const s = await adminSettingsApi.update({ timezone: timezone.value, publicUrl: publicUrl.value.trim() });
    timezone.value = s.timezone;
    publicUrl.value = s.publicUrl ?? '';
    successMsg.value = 'Settings saved.';
  } catch (e: any) {
    err.value = e?.response?.data?.message ?? e.message ?? 'Failed to save settings.';
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="ares-page-header" style="margin-bottom:1.5rem;">
      <div>
        <h1 class="ares-page-title">Platform Configuration</h1>
        <p class="ares-page-subtitle">
          Global settings that affect all projects and scheduled tasks.
        </p>
      </div>
    </div>

    <div v-if="loading" class="ares-table-empty">Loading…</div>

    <div v-else style="max-width:480px; display:flex; flex-direction:column; gap:1.25rem;">
      <div>
        <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.4rem; color:var(--ares-text-muted);">
          Platform Timezone
        </label>
        <Select aria-label="Platform timezone"
          v-model="timezone"
          :options="TIMEZONES"
          filter
          filterPlaceholder="Search timezone…"
          placeholder="Select timezone…"
          style="width:100%;"
        />
        <p style="font-size:0.75rem; color:var(--ares-text-muted); margin-top:0.35rem;">
          Used for scheduled task time windows and cron expressions across all projects.
        </p>
      </div>

      <div>
        <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.4rem; color:var(--ares-text-muted);">
          Public URL
        </label>
        <InputText aria-label="Public URL" v-model="publicUrl" placeholder="https://ares.example.com" style="width:100%;" />
        <p style="font-size:0.75rem; color:var(--ares-text-muted); margin-top:0.35rem;">
          Address users reach Ares at. Used to build links to findings, detections, assets, etc. in
          workflow notifications (<code v-pre>{{trigger.url}}</code>) and in agent installers. Leave empty to
          use the ARES_PUBLIC_URL environment value.
        </p>
      </div>

      <p v-if="err" style="color:var(--ares-error); font-size:0.85rem;">{{ err }}</p>
      <p v-if="successMsg" style="color:var(--ares-success,#22c55e); font-size:0.85rem;">{{ successMsg }}</p>

      <div>
        <Button label="Save" icon="pi pi-check" :loading="saving" :disabled="!timezone" @click="save" />
      </div>
    </div>
  </div>
</template>
