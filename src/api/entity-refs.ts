/**
 * Findings, affections and assets are addressed by code, in the API and in the UI
 * (ares-core/docs/API_CONVENTIONS.md), while most responses still reference them by numeric id.
 * The /refs endpoint translates both ways.
 */
import { apiClient } from './client';

export type RefKind = 'findings' | 'affections' | 'assets';
interface Ref { id: number; path: string; code: string }

const paths = new Map<string, string>();
const codes = new Map<string, string>();
const routeIds = new Map<string, number>();

/** Forgets the API paths, after something that changes codes. */
export function forgetEntityPaths() {
  paths.clear();
  codes.clear();
}

export function forgetEntityRefs() {
  paths.clear();
  codes.clear();
  routeIds.clear();
}

async function load(kind: RefKind, id: number) {
  const key = `${kind}/${id}`;
  if (!paths.has(key) || !codes.has(key)) {
    const { data } = await apiClient.get<Ref>(`/refs/${kind}/${id}`);
    paths.set(key, data.path);
    codes.set(key, data.code);
  }
  return key;
}

/** The API path of a resource known by id. */
export async function entityPath(kind: RefKind, id: number): Promise<string> {
  const key = await load(kind, id);
  return paths.get(key)!;
}

/** The complete code, as query filters name a resource. */
export async function entityCode(kind: RefKind, id: number): Promise<string> {
  const key = await load(kind, id);
  return codes.get(key)!;
}

/** Just the reference, for paths that name a second resource. */
export async function entityRef(kind: RefKind, id: number): Promise<string> {
  return (await entityPath(kind, id)).split('/').pop()!;
}

/** Route parameter for a resource known only by id; the router turns it into its code. */
export function byId(id: number | string): string {
  return `~${id}`;
}

const routeKey = (kind: RefKind, org: unknown, project: unknown, ref: unknown) =>
  `${kind}/${String(org)}/${String(project ?? '')}/${String(ref)}`.toLowerCase();

/** The id behind the current route, resolved by the router before the page is created. */
export function entityIdFromRoute(kind: RefKind, params: Record<string, unknown>): number {
  const ref = kind === 'assets' ? params.assetRef : params.findingRef;
  return routeIds.get(routeKey(kind, params.orgSlug, params.projectRef, ref))!;
}

/**
 * Resolves a route reference (a code, or {@code ~id}) and returns how the route should spell it.
 * Inside a project, a finding of that project is named by its own part of the code; one of
 * another project (a retest) by the whole code relative to the organization.
 */
export async function resolveRouteRef(kind: RefKind, org: string, project: string | undefined, ref: string): Promise<string> {
  const key = routeKey(kind, org, project, ref);
  if (routeIds.has(key)) return ref;
  const found = ref.startsWith('~')
    ? (await apiClient.get<Ref>(`/refs/${kind}/${ref.slice(1)}`)).data
    : (await apiClient.get<Ref>(`/refs/${kind}`, { params: { organization: org, project, ref } })).data;
  paths.set(`${kind}/${found.id}`, found.path);
  codes.set(`${kind}/${found.id}`, found.code);

  const segments = found.path.split('/'); // '', organizations, slug, ('projects', ref,) kind, ref
  const own = segments[segments.length - 1]!;
  let canonical = own;
  if (kind === 'findings') {
    const itsProject = segments[4]!;
    if (itsProject.toLowerCase() !== project?.toLowerCase()) canonical = `${itsProject}-${own}`;
  }
  routeIds.set(routeKey(kind, org, project, canonical), found.id);
  return canonical;
}
