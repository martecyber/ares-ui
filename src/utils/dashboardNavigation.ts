import { byId } from '@/api/entity-refs';
import { projectRef } from '@/api/project-refs';
import { orgSlug } from '@/api/org-refs';
import type { DashboardLevel } from '@/api/dashboards';
import type { RouteLocationRaw } from 'vue-router';

/**
 * Where an AQL_COUNT/AQL_CHART widget's click should land — the entity's list view, scoped to the
 * dashboard's own context, with the widget's AQL applied via QueryBar's `initialAql` deep link.
 * Returns null when no such list view exists for that (entity, level) pair — finding/asset have
 * no platform-wide list view (every browsing surface in the app is org- or project-scoped), and
 * detection has no organization-wide one either (only project-scoped) — those combinations render
 * as a static, non-clickable widget instead of a dead link.
 */
export function dashboardEntityListRoute(
  entity: string,
  level: DashboardLevel,
  scopeId: number | null,
  orgId: number | null,
  aql: string,
): RouteLocationRaw | null {
  const query = { aql };
  if (level === 'ORGANIZATION' && scopeId != null) {
    if (entity === 'finding') return { name: 'organization-finding-list', params: { orgSlug: orgSlug(scopeId) }, query };
    if (entity === 'asset') return { name: 'organization-asset-list', params: { orgSlug: orgSlug(scopeId) }, query };
    return null;
  }
  if (level === 'PROJECT' && scopeId != null && orgId != null) {
    if (entity === 'finding') return { name: 'organization-project-finding-list', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(scopeId) }, query };
    if (entity === 'asset') return { name: 'organization-project-asset-list', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(scopeId) }, query };
    if (entity === 'detection') return { name: 'organization-project-detection-list', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(scopeId) }, query };
    return null;
  }
  return null;
}

/**
 * Where an AQL_LIST widget's row click should land — that specific record's detail view, mirroring
 * dashboardEntityListRoute's scoping rules but without the `aql` deep-link query (a single record
 * has nothing left to filter). Same null-for-unsupported-combination contract.
 */
export function dashboardEntityDetailRoute(
  entity: string,
  level: DashboardLevel,
  scopeId: number | null,
  orgId: number | null,
  recordId: number | string,
): RouteLocationRaw | null {
  if (level === 'ORGANIZATION' && scopeId != null) {
    if (entity === 'finding') return { name: 'organization-finding-detail', params: { orgSlug: orgSlug(scopeId), findingRef: byId(recordId) } };
    if (entity === 'asset') return { name: 'organization-asset-detail', params: { orgSlug: orgSlug(scopeId), assetRef: byId(recordId) } };
    return null;
  }
  if (level === 'PROJECT' && scopeId != null && orgId != null) {
    if (entity === 'finding') {
      return { name: 'organization-project-finding-detail', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(scopeId), findingRef: byId(recordId) } };
    }
    if (entity === 'asset') {
      return { name: 'organization-project-asset-detail', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(scopeId), assetRef: byId(recordId) } };
    }
    if (entity === 'detection') {
      return { name: 'organization-project-detection-detail', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(scopeId), detectionId: recordId } };
    }
    return null;
  }
  return null;
}
