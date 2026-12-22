<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { organizationsApi } from '@/api/organizations';
import { findingsApi } from '@/api/findings';
import { orgSlug } from '@/api/org-refs';
import AresErrorState from '@/components/AresErrorState.vue';
import { toLoadError, type LoadError } from '@/utils/loadError';

// "Open" means not closed yet, as on the organization dashboards.
const UNCLOSED = 'isDraft == false AND status IN [open, in_review]';
const COLUMNS = [
  { key: 'p0', label: 'P0', aql: `priority == "P0" AND ${UNCLOSED}` },
  { key: 'p1', label: 'P1', aql: `priority == "P1" AND ${UNCLOSED}` },
  { key: 'late', label: 'SLA exceeded', aql: `slaDeadline != null AND slaDeadline < now AND ${UNCLOSED}` },
] as const;

interface Row { id: number; name: string; counts: number[] | null }

const rows = ref<Row[]>([]);
const loading = ref(true);
const error = ref<LoadError | null>(null);

// only clients with something to do, most overdue and most urgent first; unknown counts stay visible
const shown = computed(() => rows.value
  .filter((r) => !r.counts || r.counts.some((n) => n > 0))
  .sort((a, b) => weight(b) - weight(a)));
const weight = (r: Row) => (r.counts ? r.counts[2]! * 1e6 + r.counts[0]! * 1e3 + r.counts[1]! : -1);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    const { items } = await organizationsApi.list({ status: 'active', size: 200 });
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
  <section v-else class="attention" aria-labelledby="attention-title">
    <h2 id="attention-title">Needs attention</h2>
    <p v-if="loading" class="attention-empty" role="status">Checking every client…</p>
    <p v-else-if="!shown.length" class="attention-empty">No client has open P0 or P1 findings, or findings past their SLA.</p>
    <table v-else class="ares-table">
      <thead>
        <tr><th>Client</th><th v-for="c in COLUMNS" :key="c.key" class="attention-col">{{ c.label }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="r in shown" :key="r.id">
          <td><RouterLink class="row-link" :to="{ name: 'organization-detail', params: { orgSlug: orgSlug(r.id) } }">{{ r.name }}</RouterLink></td>
          <td v-for="(c, i) in COLUMNS" :key="c.key">
            <span v-if="!r.counts" title="Couldn’t load">?</span>
            <RouterLink v-else-if="r.counts[i]" class="row-link attention-count" :to="link(r, c.aql)"
              :aria-label="`${r.counts[i]} ${c.label} for ${r.name}`">{{ r.counts[i] }}</RouterLink>
            <span v-else class="attention-zero">0</span>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
/* fills its grid cell and scrolls inside it */
.attention { height: 100%; overflow: auto; padding: 0.75rem 1rem; background: var(--ares-surface); border: 1px solid var(--ares-border); border-radius: var(--ares-radius); }
.attention h2 { font-size: 0.95rem; margin: 0 0 0.5rem; }
.attention-empty, .attention-zero { color: var(--ares-text-muted); }
.attention-empty { margin: 0; font-size: 0.85rem; }
.attention-col { width: 110px; }
@media (max-width: 767px) { .attention-col { width: auto; } .attention { padding: 0.75rem 0.5rem; } }
.attention-count { font-weight: 700; color: var(--ares-tone-red); }
</style>
