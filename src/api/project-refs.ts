/**
 * Project id <-> path reference. A project is addressed as
 * /organizations/{orgSlug}/projects/{ref}, the reference being its code without the organization
 * prefix (ares-core/docs/API_CONVENTIONS.md). The APIs not migrated yet still take numeric ids.
 */
import { reactive } from 'vue';
import { apiClient } from './client';
import { loadOrganizationRefs, orgSlug } from './org-refs';

interface ProjectLike { id: number; organizationId: number; code: string | null }

const projects = reactive(new Map<number, ProjectLike>());
let loading: Promise<void> | null = null;

export function rememberProject(p: ProjectLike) {
  projects.set(p.id, { id: p.id, organizationId: p.organizationId, code: p.code });
}

export function forgetProjects() {
  projects.clear();
  loading = null;
}

async function fetchAll() {
  await loadOrganizationRefs();
  for (let page = 0; ; page++) {
    const { data } = await apiClient.get<{ items: ProjectLike[]; hasMore: boolean }>('/projects', { params: { page, size: 200 } });
    data.items.forEach(rememberProject);
    if (!data.hasMore) return;
  }
}

/** Loads the projects the user can see, once. {@code refresh} fetches them again. */
export function loadProjectRefs(refresh = false): Promise<void> {
  if (!loading || refresh) {
    loading = fetchAll().catch((err) => { loading = null; throw err; });
  }
  return loading;
}

function refOf(p: ProjectLike): string {
  if (!p.code) return String(p.id);
  const prefix = `${orgSlug(p.organizationId)}-`.toLowerCase();
  const code = p.code.toLowerCase();
  return code.startsWith(prefix) ? code.slice(prefix.length) : code;
}

/** For link building, where the project is already known to the page. */
export function projectRef(id: number | string | null | undefined): string {
  const p = projects.get(Number(id));
  return p ? refOf(p) : String(id ?? '');
}

export function projectIdFromRef(slug: unknown, ref: unknown): number | undefined {
  const org = String(slug ?? '').toLowerCase();
  const wanted = String(ref ?? '').toLowerCase();
  if (!wanted) return undefined;
  for (const p of projects.values()) {
    if (orgSlug(p.organizationId).toLowerCase() !== org) continue;
    if (refOf(p) === wanted || String(p.code ?? '').toLowerCase() === wanted) return p.id;
  }
  return undefined;
}

async function known(id: number): Promise<ProjectLike> {
  await loadProjectRefs();
  if (!projects.has(id)) await loadProjectRefs(true);
  const p = projects.get(id);
  if (!p) throw new Error(`Unknown project ${id}`);
  return p;
}

/** The complete code, as query filters name a project. */
export async function projectCode(id: number): Promise<string> {
  return (await known(id)).code ?? String(id);
}

/** For API calls: fetches the list again if the project is not there yet. */
export async function projectPath(id: number): Promise<string> {
  const p = await known(id);
  return `/organizations/${orgSlug(p.organizationId)}/projects/${refOf(p)}`;
}
