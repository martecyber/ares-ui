/**
 * Organization id <-> slug. Paths are addressed by slug (ares-core/docs/API_CONVENTIONS.md) while
 * the APIs not migrated yet still take numeric ids, so both directions are needed. The router loads
 * this before any page renders.
 */
import { reactive } from 'vue';
import { apiClient } from './client';

interface OrgRef { id: number; slug: string }

const slugs = reactive(new Map<number, string>());
let loading: Promise<void> | null = null;

export function rememberOrganization(org: OrgRef) {
  slugs.set(org.id, org.slug);
}

export function forgetOrganizations() {
  slugs.clear();
  loading = null;
}

async function fetchAll() {
  for (let page = 0; ; page++) {
    const { data } = await apiClient.get<{ items: OrgRef[]; hasMore: boolean }>('/organizations', { params: { page, size: 200 } });
    data.items.forEach(rememberOrganization);
    if (!data.hasMore) return;
  }
}

/** Loads the organizations the user can see, once. {@code refresh} fetches them again. */
export function loadOrganizationRefs(refresh = false): Promise<void> {
  if (!loading || refresh) {
    loading = fetchAll().catch((err) => { loading = null; throw err; });
  }
  return loading;
}

/** For link building, where the organization is already known to the page. */
export function orgSlug(id: number | string | null | undefined): string {
  return slugs.get(Number(id)) ?? String(id ?? '');
}

export function orgIdFromSlug(slug: unknown): number | undefined {
  const wanted = String(slug ?? '').toLowerCase();
  for (const [id, s] of slugs) if (s === wanted) return id;
  return undefined;
}

/** For API calls: fetches the list again if the organization is not there yet. */
export async function resolveOrgSlug(id: number): Promise<string> {
  await loadOrganizationRefs();
  if (!slugs.has(id)) await loadOrganizationRefs(true);
  return orgSlug(id);
}
