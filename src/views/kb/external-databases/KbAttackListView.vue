<script setup lang="ts">
import { fmtDate, fmtDateTime } from '@/utils/date';
import { ref, computed, reactive, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  attackApi,
  type AttackTactic,
  type AttackTechnique,
  type AttackMatrix,
  type AttackSyncStats,
} from '@/api/kb';
import KbSingleSyncDialog from '@/components/KbSingleSyncDialog.vue';
import QueryBar from '@/components/QueryBar.vue';
import AresLoadingState from '@/components/AresLoadingState.vue';
import Button from 'primevue/button';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const router = useRouter();
const showSyncManager = ref(false);

const stats       = ref<AttackSyncStats | null>(null);
const loadingMatrix     = ref(false);
const syncing  = ref(false);
const errMatrix = ref<string | null>(null);
const syncMsg   = ref<string | null>(null);

const matrix = ref<AttackMatrix>('enterprise-attack');

// ── Search (filters the matrix itself) ────────────────────────────────────
const searchState = ref<{ mode: 'basic' | 'aql'; value: string }>({ mode: 'basic', value: '' });
/** ATT&CK ids matching the search; null when there is no search. */
const matches     = ref<Set<string> | null>(null);
const searching   = ref(false);
const errSearch   = ref<string | null>(null);
let searchSeq = 0;

const matrices: { value: AttackMatrix; label: string }[] = [
  { value: 'enterprise-attack', label: 'Enterprise' },
  { value: 'mobile-attack',     label: 'Mobile'     },
  { value: 'ics-attack',        label: 'ICS'        },
];

// ── Matrix structure (reactive ref, never computed) ───────────────────────

interface TechGroup {
  parent: AttackTechnique;
  subs: AttackTechnique[];
  expanded: boolean;
}
interface TacticCol {
  tactic: AttackTactic;
  groups: TechGroup[];
}

const columns = ref<TacticCol[]>([]);

function buildColumns(tactics: AttackTactic[], techniques: AttackTechnique[]) {
  const parents = techniques.filter(t => !t.subtechnique);
  const subs    = techniques.filter(t =>  t.subtechnique);

  const subsByParent = new Map<string, AttackTechnique[]>();
  for (const s of subs) {
    const pid = s.attackId?.split('.')[0];
    if (!pid) continue;
    if (!subsByParent.has(pid)) subsByParent.set(pid, []);
    subsByParent.get(pid)!.push(s);
  }

  columns.value = tactics.map(tactic => {
    const tacticParents = parents
      .filter(t => (t.tactics ?? []).includes(tactic.shortName))
      .sort((a, b) => (a.attackId ?? '').localeCompare(b.attackId ?? ''));
    return {
      tactic,
      groups: tacticParents.map(p => ({
        parent: p,
        subs: (subsByParent.get(p.attackId) ?? [])
          .sort((a, b) => (a.attackId ?? '').localeCompare(b.attackId ?? '')),
        expanded: false,
      })),
    };
  });
}

// While searching, a technique shows if it or one of its subtechniques matches, and tactics
// without a match are hidden so the hits don't sit off-screen.
const visibleColumns = computed<TacticCol[]>(() => {
  const found = matches.value;
  if (!found) return columns.value;
  return columns.value.map(col => ({
    tactic: col.tactic,
    groups: col.groups.flatMap(g => {
      const subs = g.subs.filter(s => found.has(s.attackId));
      if (!found.has(g.parent.attackId) && !subs.length) return [];
      return [reactive({ parent: g.parent, subs, expanded: subs.length > 0 })];
    }),
  })).filter(col => col.groups.length);
});

const matchCount = computed(() => new Set(visibleColumns.value.flatMap(col => col.groups.flatMap(g =>
  [g.parent, ...g.subs].map(t => t.attackId).filter(id => matches.value?.has(id))))).size);

// ── Loaders ───────────────────────────────────────────────────────────────

async function loadMatrix() {
  loadingMatrix.value = true;
  errMatrix.value = null;
  columns.value = [];
  try {
    const [tactics, techniques] = await Promise.all([
      attackApi.tactics(matrix.value),
      attackApi.allTechniques(matrix.value),
    ]);
    buildColumns(tactics, techniques);
  } catch (e: any) {
    errMatrix.value = e?.response?.data?.detail ?? 'Failed to load ATT&CK matrix.';
  } finally {
    loadingMatrix.value = false;
  }
}

async function runSearch() {
  const seq = ++searchSeq;
  const { mode, value } = searchState.value;
  errSearch.value = null;
  if (!value) {
    matches.value = null;
    searching.value = false;
    return;
  }
  searching.value = true;
  try {
    const ids = new Set<string>();
    let page = 0, totalPages = 1;
    // The server caps a page at 200, and the matrix needs every match.
    while (page < totalPages && seq === searchSeq) {
      const result = await attackApi.techniques({
        matrix: matrix.value,
        [mode === 'aql' ? 'aql' : 'q']: value,
        page: page++,
        size: 200,
      });
      result.items.forEach(t => ids.add(t.attackId));
      totalPages = result.totalPages;
    }
    if (seq === searchSeq) matches.value = ids;
  } catch (e: any) {
    if (seq === searchSeq) errSearch.value = e?.response?.data?.detail ?? 'Search failed.';
  } finally {
    if (seq === searchSeq) searching.value = false;
  }
}

function onSearch(payload: { mode: 'basic' | 'aql'; value: string }) {
  searchState.value = payload;
  runSearch();
}

async function loadStats() {
  try { stats.value = await attackApi.stats(); } catch { /* ignore */ }
}

const statsText = computed(() => {
  if (!stats.value) return null;
  const parts = [
    `${stats.value.tactics.toLocaleString()} tactics`,
    `${stats.value.techniques.toLocaleString()} techniques`,
    `${stats.value.mitigations.toLocaleString()} mitigations`,
  ];
  if (stats.value.lastSync) parts.push(`Last sync ${fmtDateTime(stats.value.lastSync)}`);
  return parts.join(' · ');
});

async function triggerSync() {
  syncing.value = true;
  syncMsg.value = null;
  try {
    const r = await attackApi.sync();
    syncMsg.value = `Sync queued (job #${r.jobId}). This may take several minutes.`;
    setTimeout(loadStats, 10000);
  } catch {
    syncMsg.value = 'Failed to trigger sync.';
  } finally {
    syncing.value = false;
  }
}

// ── Actions ───────────────────────────────────────────────────────────────

function goTechnique(t: AttackTechnique) {
  router.push({ name: 'kb-attack-technique-detail', params: { techniqueId: t.attackId }, query: { matrix: t.matrix } });
}

function handleParentClick(grp: TechGroup) {
  if (grp.subs.length === 0) {
    goTechnique(grp.parent);
  } else {
    grp.expanded = !grp.expanded;
  }
}

// ── Watchers ──────────────────────────────────────────────────────────────

watch(matrix, () => {
  matches.value = null;
  loadMatrix();
  runSearch();
});

watch(showSyncManager, (open) => {
  if (open) return;
  loadStats();
});

onMounted(() => {
  loadStats();
  loadMatrix();
});
</script>

<template>
  <div>
    <!-- Header -->
    <div class="ares-page-header">
      <div>
        <h1 class="ares-page-title">
          <i class="pi pi-sitemap" style="margin-right:0.4rem;" />MITRE ATT&amp;CK
        </h1>
        <p class="ares-page-subtitle">Adversarial tactics, techniques, and common knowledge framework.</p>
      </div>
      <div v-if="auth.isAdmin" style="display:flex; gap:0.5rem; align-self:center;">
        <Button size="small" icon="pi pi-sync" text v-tooltip.top="'Sync'" @click="showSyncManager = true" aria-label="Sync" />
      </div>
    </div>

    <!-- Stats -->
    <div v-if="stats" class="stats-row">
      <div class="stat-chip"><span class="lbl">Tactics</span><span class="val">{{ stats.tactics.toLocaleString() }}</span></div>
      <div class="stat-chip"><span class="lbl">Techniques</span><span class="val">{{ stats.techniques.toLocaleString() }}</span></div>
      <div class="stat-chip"><span class="lbl">Mitigations</span><span class="val">{{ stats.mitigations.toLocaleString() }}</span></div>
      <div v-if="stats.lastSync" class="stat-chip">
        <span class="lbl">Last sync</span>
        <span class="val">{{ fmtDate(stats.lastSync) }}</span>
      </div>
    </div>

    <!-- Controls -->
    <div class="controls-row">
      <!-- Matrix selector -->
      <div class="pill-group">
        <button
          v-for="m in matrices" :key="m.value"
          type="button"
          class="pill-btn" :class="{ active: matrix === m.value }"
          @click="matrix = m.value"
        >{{ m.label }}</button>
      </div>
      <div class="matrix-search">
        <QueryBar entity="attackTechnique" placeholder="Search techniques by ID, name, description…" @search="onSearch" />
      </div>
      <span v-if="matches && !searching" class="match-count" role="status">
        {{ matchCount.toLocaleString() }} {{ matchCount === 1 ? 'match' : 'matches' }}
      </span>
    </div>

    <!-- Matrix -->
    <div>
      <div v-if="errSearch" class="err-msg">{{ errSearch }}</div>
      <div v-if="errMatrix" class="err-msg">{{ errMatrix }}</div>
      <AresLoadingState v-if="loadingMatrix" label="Loading matrix…" />
      <div v-else-if="!columns.length && !errMatrix" class="ares-table-empty">
        No data. {{ !stats?.techniques ? 'Run Sync to import ATT&CK.' : 'Select a different matrix.' }}
      </div>

      <div v-else-if="columns.length && !visibleColumns.length" class="ares-table-empty">
        No techniques in this matrix match your search.
      </div>

      <div v-else-if="columns.length" class="matrix-scroll">
        <div
          class="matrix-grid"
          :style="{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(158px, ${matches ? '240px' : '1fr'}))` }"
        >
          <!-- Tactic headers -->
          <div
            v-for="col in visibleColumns"
            :key="col.tactic.attackId"
            class="tactic-header"
          >
            <span class="tactic-id">{{ col.tactic.attackId }}</span>
            <span class="tactic-name">{{ col.tactic.name }}</span>
            <span class="tactic-count">{{ col.groups.length }} {{ col.groups.length === 1 ? 'technique' : 'techniques' }}</span>
          </div>

          <!-- Technique columns -->
          <div
            v-for="col in visibleColumns"
            :key="col.tactic.attackId + '-body'"
            class="tactic-body"
          >
            <div v-if="!col.groups.length" class="tech-empty">—</div>

            <template v-for="grp in col.groups" :key="grp.parent.attackId">
              <!-- Parent technique cell -->
              <div v-press
                class="tech-cell"
                :class="{ 'has-subs': grp.subs.length > 0, 'is-expanded': grp.expanded }"
                @click="handleParentClick(grp)"
              >
                <div class="cell-main">
                  <span class="tech-id">{{ grp.parent.attackId }}</span>
                  <span class="tech-name">{{ grp.parent.name }}</span>
                </div>
                <div class="cell-actions">
                  <button
                    type="button"
                    class="act-btn nav-btn"
                    title="Open technique detail"
                    @click.stop="goTechnique(grp.parent)"
                   aria-label="Open technique detail"><i class="pi pi-arrow-right" /></button>
                  <button
                    v-if="grp.subs.length > 0"
                    type="button"
                    class="act-btn toggle-btn"
                    :title="grp.expanded ? 'Collapse subtechniques' : `${grp.subs.length} subtechniques`"
                    @click.stop="grp.expanded = !grp.expanded"
                  >
                    {{ grp.subs.length }}<i class="pi" :class="grp.expanded ? 'pi-chevron-up' : 'pi-chevron-down'" />
                  </button>
                </div>
              </div>

              <!-- Subtechniques (expand/collapse) -->
              <template v-if="grp.expanded">
                <div v-press
                  v-for="sub in grp.subs"
                  :key="sub.attackId"
                  class="tech-cell sub-cell"
                  @click="goTechnique(sub)"
                >
                  <div class="cell-main">
                    <span class="tech-id">{{ sub.attackId }}</span>
                    <span class="tech-name">{{ sub.name }}</span>
                  </div>
                  <div class="cell-actions">
                    <button
                      type="button"
                      class="act-btn nav-btn"
                      title="Open subtechnique detail"
                      @click.stop="goTechnique(sub)"
                     aria-label="Open subtechnique detail"><i class="pi pi-arrow-right" /></button>
                  </div>
                </div>
              </template>
            </template>
          </div>
        </div>
      </div>
    </div>

  </div>

  <KbSingleSyncDialog
    v-model:visible="showSyncManager"
    title="ATT&CK Sync"
    label="ATT&CK"
    sync-type="attack"
    :stats-text="statsText"
    :synced="stats?.synced ?? false"
    :syncing="syncing"
    :message="syncMsg"
    sync-label="Sync all matrices"
    @sync="triggerSync"
  />
</template>

<style scoped>
/* ── shared ── */
.stats-row { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1rem; }
.stat-chip {
  display: flex; gap: 0.4rem; align-items: center;
  background: var(--ares-surface); border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius); padding: 0.3rem 0.7rem; font-size: 0.78rem;
}
.stat-chip .lbl { color: var(--ares-text-muted); }
.stat-chip .val { font-weight: 600; }
.stat-chip.warn { color: var(--ares-warning); gap: 0.35rem; }
.err-msg  { color: var(--ares-error); font-size: 0.82rem; margin-bottom: 0.75rem;
            background: color-mix(in srgb, var(--ares-error) 8%, transparent);
            border: 1px solid color-mix(in srgb, var(--ares-error) 30%, transparent);
            padding: 0.5rem 0.75rem; border-radius: var(--ares-radius); }

.controls-row { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
.pill-group {
  display: flex; gap: 2px;
  background: var(--ares-surface); border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius); padding: 3px;
}
.pill-btn {
  background: transparent; border: none; cursor: pointer;
  color: var(--ares-text-muted); padding: 0.3rem 0.9rem; border-radius: var(--ares-radius);
  font-size: 0.8rem; display: flex; align-items: center; gap: 0.35rem;
  transition: background 0.12s, color 0.12s; white-space: nowrap;
}
.pill-btn.active { background: var(--ares-accent-bg); color: #fff; }
.pill-btn:not(.active):hover { background: var(--ares-border); color: var(--ares-text); }

/* ── Matrix ── */
.matrix-scroll { overflow-x: auto; padding-bottom: 1.5rem; }
.matrix-grid { display: grid; gap: 3px; min-width: max-content; align-items: start; }

.tactic-header {
  background: var(--ares-accent-bg); color: #fff;
  border-radius: var(--ares-radius) var(--ares-radius) 0 0; padding: 0.55rem 0.65rem;
  display: flex; flex-direction: column; gap: 3px;
}
.tactic-id   { font-family: monospace; font-size: max(var(--ares-min-text), 0.6rem); opacity: 0.7; }
.tactic-name { font-size: max(var(--ares-min-text), 0.72rem); font-weight: 700; line-height: 1.25; }
.tactic-count {
  font-size: max(var(--ares-min-text), 0.58rem); background: rgba(255,255,255,0.18);
  border-radius: var(--ares-radius); padding: 1px 6px; align-self: flex-start; white-space: nowrap;
}

.tactic-body { display: flex; flex-direction: column; gap: 2px; }
.tech-empty  { font-size: max(var(--ares-min-text), 0.72rem); color: var(--ares-text-muted); padding: 0.5rem; text-align: center; }

.tech-cell {
  background: var(--ares-surface); border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius); padding: 0.3rem 0.4rem;
  cursor: pointer; display: flex; align-items: flex-start; gap: 4px;
  transition: border-color 0.12s, background 0.12s;
}
.tech-cell:hover {
  border-color: var(--ares-accent);
  background: color-mix(in srgb, var(--ares-accent) 7%, var(--ares-surface));
}
.tech-cell.has-subs   { border-left: 3px solid var(--ares-accent); }
.tech-cell.is-expanded {
  background: color-mix(in srgb, var(--ares-accent) 10%, var(--ares-surface));
  border-color: var(--ares-accent);
}

.cell-main { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tech-id   { font-family: monospace; font-size: max(var(--ares-min-text), 0.58rem); color: var(--ares-text-muted); white-space: nowrap; }
.tech-name { font-size: max(var(--ares-min-text), 0.68rem); font-weight: 500; line-height: 1.3; word-break: break-word; }

.cell-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex-shrink: 0; }
.act-btn {
  background: none; border: none; cursor: pointer;
  border-radius: var(--ares-radius); padding: 2px 3px; font-size: max(var(--ares-min-text), 0.6rem); line-height: 1;
  transition: background 0.1s, color 0.1s; white-space: nowrap;
}
.nav-btn { color: var(--ares-text-muted); opacity: 0; transition: opacity 0.12s, color 0.12s; }
.tech-cell:hover .nav-btn { opacity: 1; color: var(--ares-accent); }
.toggle-btn {
  color: var(--ares-accent); display: flex; align-items: center; gap: 2px; font-weight: 600;
}
.toggle-btn:hover { background: color-mix(in srgb, var(--ares-accent) 15%, transparent); }

.sub-cell {
  margin-left: 10px; border-left: 2px solid var(--ares-accent);
  background: color-mix(in srgb, var(--ares-accent) 4%, var(--ares-surface));
}
.sub-cell .tech-name { font-weight: 400; font-style: italic; }

.matrix-search { flex: 1 1 320px; min-width: 0; }
.match-count   { font-size: 0.78rem; color: var(--ares-text-muted); white-space: nowrap; }

@media (max-width: 767px) {
  .pill-group { flex-wrap: wrap; max-width: 100%; }
}
</style>
