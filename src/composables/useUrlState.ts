import { nextTick, ref, watch, type Ref } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { readParam, writeParam } from '@/utils/urlState';

/**
 * Keeps a list's page, sort, filters and search in the URL, so Back, reload and a shared link land on the same rows.
 * The refs are filled from the URL at once: call it before registering watchers on them. It replaces the current
 * history entry, so Back leaves the list instead of stepping through filter changes.
 */
export function useUrlState(state: Record<string, Ref<any>>) {
  const route = useRoute();
  const router = useRouter();
  const path = route.path;
  const defaults: Record<string, unknown> = {};

  for (const [key, r] of Object.entries(state)) {
    defaults[key] = r.value;
    const restored = readParam(route.query, key, r.value);
    if (restored !== undefined) r.value = restored;
  }

  function write() {
    if (route.path !== path) return; // leaving: the next page's query is not ours to edit
    let query: Record<string, unknown> = { ...route.query };
    for (const [key, r] of Object.entries(state)) query = writeParam(query, key, r.value, defaults[key]);
    const next = { path, query: query as Record<string, string | string[]>, hash: route.hash };
    if (router.resolve(next).fullPath !== route.fullPath) router.replace(next);
  }
  watch(Object.values(state), write, { deep: true });
  watch(() => route.query, write); // e.g. the sidebar link to this same list: keep the URL true to what's shown
}

const scrollPositions = new Map<string, number>();
const scroller = () => document.querySelector<HTMLElement>('main.ares-page');

/** Coming Back to a list returns to the same scroll position, once its rows are there again. */
export function useScrollMemory(loading: Ref<boolean>) {
  const route = useRoute();
  onBeforeRouteLeave((_to, from) => {
    const el = scroller();
    if (el) scrollPositions.set(from.fullPath, el.scrollTop);
  });
  const top = window.history.state?.forward ? scrollPositions.get(route.fullPath) : undefined;
  if (!top) return;
  let started = false;
  const stop = watch(loading, (busy) => {
    if (busy) started = true;
    else if (started) {
      stop();
      nextTick(() => requestAnimationFrame(() => scroller()?.scrollTo({ top })));
    }
  });
  started = loading.value;
}

const PAGE_SIZE_KEY = 'ares.list.pageSize';
export const PAGE_SIZES = [25, 50, 100, 200];

/** Rows per page: one preference for every list, overridable by the URL. */
export function usePageSize() {
  const stored = Number(localStorage.getItem(PAGE_SIZE_KEY));
  const size = ref(PAGE_SIZES.includes(stored) ? stored : 50);
  watch(size, (v) => { if (PAGE_SIZES.includes(v)) localStorage.setItem(PAGE_SIZE_KEY, String(v)); });
  return size;
}
