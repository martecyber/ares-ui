<script setup lang="ts">
import { ref } from 'vue';
import Button from 'primevue/button';
import Select from 'primevue/select';
import { useToast } from 'primevue/usetoast';
import { findingsApi } from '@/api/findings';
import { confirmDialog } from '@/composables/useConfirmDialog';

/** Changes the status of the selected findings. The server still checks each transition. */
const props = defineProps<{ selected: number[]; statuses: { label: string; value: number }[] }>();
const emit = defineEmits<{ done: []; clear: [] }>();

const toast = useToast();
const status = ref<number | null>(null);
const applying = ref(false);

async function apply() {
  const target = props.statuses.find((s) => s.value === status.value);
  if (!target) return;
  const count = props.selected.length;
  if (!(await confirmDialog({
    header: 'Change status',
    message: `Set ${count} finding${count === 1 ? '' : 's'} to “${target.label}”?`,
    acceptLabel: 'Change status',
    acceptSeverity: 'primary',
    acceptIcon: 'pi pi-check',
  }))) return;
  applying.value = true;
  const results = await Promise.allSettled(props.selected.map((id) => findingsApi.update(id, { statusId: target.value })));
  applying.value = false;
  const failed = results.filter((r) => r.status === 'rejected').length;
  toast.add(failed
    ? { severity: 'warn', summary: `${count - failed} changed, ${failed} not allowed`, detail: 'Some findings cannot move to that status from where they are.', life: 6000 }
    : { severity: 'success', summary: `${count} changed`, life: 3000 });
  status.value = null;
  emit('done');
}
</script>

<template>
  <div v-if="selected.length" class="finding-bulk" role="region" aria-label="Selected findings">
    <span class="finding-bulk__count">{{ selected.length }} selected</span>
    <Select v-model="status" :options="statuses" option-label="label" option-value="value" placeholder="New status"
      aria-label="New status" size="small" style="min-width:180px;" />
    <Button label="Apply" size="small" :disabled="status === null" :loading="applying" @click="apply" />
    <Button icon="pi pi-times" text size="small" severity="secondary" aria-label="Clear selection" v-tooltip.top="'Clear selection'" @click="emit('clear')" />
  </div>
</template>

<style scoped>
.finding-bulk {
  position: sticky; bottom: 0.75rem; z-index: 20; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.6rem;
  width: fit-content; max-width: 100%; margin: 0.75rem auto 0; padding: 0.6rem 0.9rem; background: var(--ares-surface-raised);
  border: 1px solid var(--ares-border); border-radius: var(--ares-radius); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
}
.finding-bulk__count { font-weight: 600; font-size: 0.85rem; }
</style>
