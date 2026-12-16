/**
 * Query filters and request bodies name things by their complete code (ares-core/docs/API_CONVENTIONS.md), while the
 * pages work with ids. This renames and translates them; anything else passes through.
 */
import { entityCode } from './entity-refs';
import { resolveOrgSlug } from './org-refs';
import { projectCode } from './project-refs';

const FILTERS: Record<string, { name: string; code: (id: number) => Promise<string> }> = {
  organizationId: { name: 'organization', code: resolveOrgSlug },
  orgId: { name: 'organization', code: resolveOrgSlug },
  projectId: { name: 'project', code: projectCode },
  projectIds: { name: 'project', code: projectCode },
  assetId: { name: 'asset', code: (id) => entityCode('assets', id) },
  findingId: { name: 'finding', code: (id) => entityCode('findings', id) },
  assetIds: { name: 'assets', code: (id) => entityCode('assets', id) },
  findingIds: { name: 'findings', code: (id) => entityCode('findings', id) },
  affectsIds: { name: 'affects', code: (id) => entityCode('assets', id) },
  detectedAtIds: { name: 'detectedAt', code: (id) => entityCode('assets', id) },
  fromAssetId: { name: 'from', code: (id) => entityCode('assets', id) },
  fromIds: { name: 'from', code: (id) => entityCode('assets', id) },
  toAssetId: { name: 'to', code: (id) => entityCode('assets', id) },
};

export async function scoped(params: object): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  await Promise.all(Object.entries(params).map(async ([key, value]) => {
    const filter = FILTERS[key];
    if (!filter) out[key] = value;
    else if (value === null || value === undefined) return;
    else if (Array.isArray(value)) out[filter.name] = await Promise.all(value.map((v) => filter.code(Number(v))));
    else out[filter.name] = await filter.code(Number(value));
  }));
  return out;
}

/** Parts of a request body that hold references of their own. Anything else is left as it is. */
const NESTED = ['affection', 'findingSections'];

export async function scopedBody(body: object): Promise<Record<string, unknown>> {
  const out = await scoped(body);
  for (const key of NESTED) {
    const value = out[key];
    if (Array.isArray(value)) out[key] = await Promise.all(value.map((v) => scoped(v)));
    else if (value && typeof value === 'object') out[key] = await scoped(value);
  }
  return out;
}
