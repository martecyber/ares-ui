<script setup lang="ts">
import { computed } from 'vue';
import { PAGE_SIZES } from '@/composables/useUrlState';

const props = defineProps<{ page: number; totalPages: number; total: number; pageSize?: number }>();
const emit = defineEmits<{ prev: []; next: []; go: [page: number]; 'update:pageSize': [size: number] }>();

const sizable = computed(() => props.pageSize !== undefined && props.total > PAGE_SIZES[0]);

function jump(e: Event) {
  const input = e.target as HTMLInputElement;
  const typed = Math.round(Number(input.value));
  if (input.value.trim() === '' || !Number.isFinite(typed)) { input.value = String(props.page + 1); return; }
  const page = Math.min(Math.max(typed, 1), props.totalPages) - 1;
  input.value = String(page + 1);
  if (page !== props.page) emit('go', page);
}
</script>

<template>
  <nav v-if="totalPages > 0" class="app-pagination" aria-label="Pagination">
    <button type="button" class="app-pagination__btn" aria-label="First page" :disabled="page === 0" @click="$emit('go', 0)">
      <i class="pi pi-angle-double-left" aria-hidden="true" />
    </button>
    <button type="button" class="app-pagination__btn" aria-label="Previous page" :disabled="page === 0" @click="$emit('prev')">
      <i class="pi pi-chevron-left" aria-hidden="true" />
    </button>
    <span class="app-pagination__info">
      Page
      <input
        class="app-pagination__input"
        type="text"
        inputmode="numeric"
        aria-label="Page number"
        :value="page + 1"
        :size="String(totalPages).length"
        :disabled="totalPages < 2"
        @keydown.enter="jump"
        @change="jump"
        @focus="($event.target as HTMLInputElement).select()"
      />
      of {{ totalPages.toLocaleString() }}
      <span class="app-pagination__total">({{ total.toLocaleString() }} total)</span>
    </span>
    <button type="button" class="app-pagination__btn" aria-label="Next page" :disabled="page >= totalPages - 1" @click="$emit('next')">
      <i class="pi pi-chevron-right" aria-hidden="true" />
    </button>
    <button type="button" class="app-pagination__btn" aria-label="Last page" :disabled="page >= totalPages - 1" @click="$emit('go', totalPages - 1)">
      <i class="pi pi-angle-double-right" aria-hidden="true" />
    </button>
    <label v-if="sizable" class="app-pagination__size">
      Rows
      <select :value="pageSize" @change="$emit('update:pageSize', Number(($event.target as HTMLSelectElement).value))">
        <option v-for="s in PAGE_SIZES" :key="s" :value="s">{{ s }}</option>
      </select>
    </label>
  </nav>
</template>

<style scoped>
.app-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.4rem 0.5rem;
  padding: 0.75rem 0.25rem;
  font-size: 0.82rem;
  color: var(--ares-text-muted);
}
.app-pagination__btn,
.app-pagination__input,
.app-pagination__size select {
  border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius);
  background: var(--ares-surface);
  color: var(--ares-text);
  font: inherit;
}
.app-pagination__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  cursor: pointer;
}
.app-pagination__btn:hover:not(:disabled) { border-color: var(--ares-accent); }
.app-pagination__btn:disabled { opacity: 0.4; cursor: default; }
.app-pagination__info { display: inline-flex; align-items: center; gap: 0.35rem; font-variant-numeric: tabular-nums; }
.app-pagination__input { height: 2rem; min-width: 3rem; padding: 0 0.35rem; text-align: center; box-sizing: content-box; width: auto; }
.app-pagination__size { display: inline-flex; align-items: center; gap: 0.35rem; margin-left: 0.5rem; }
.app-pagination__size select { height: 2rem; padding: 0 0.35rem; }
.app-pagination__btn:focus-visible,
.app-pagination__input:focus-visible,
.app-pagination__size select:focus-visible { outline: 2px solid var(--ares-accent); outline-offset: 1px; }
@media (max-width: 640px) {
  /* the position gets its own line, so the four arrows stay together */
  .app-pagination__info { order: -1; flex-basis: 100%; justify-content: center; }
}
@media (pointer: coarse) {
  .app-pagination__btn { width: 2.75rem; height: 2.75rem; }
  .app-pagination__input, .app-pagination__size select { height: 2.75rem; font-size: 16px; }
}
</style>
