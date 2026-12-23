import { apiClient } from './client';
import { loadAssetTypes } from './asset-types';
import { resetLinkTypes } from '@/composables/useAssetLinkTypes';

/** A plugin may bring asset types and relationships: fetch them again after any change. */
async function refreshAssetCatalog<T>(result: T): Promise<T> {
  resetLinkTypes();
  await loadAssetTypes(true);
  return result;
}

export interface InstalledPlugin {
  id: number;
  pluginId: string;
  version: string;
  displayName: string;
  vendor: string | null;
  license: string | null;
  description: string | null;
  sdkVersion: string;
  icon: string | null;
  iconLight: string | null;
  source: 'marketplace' | 'upload';
  enabled: boolean;
  installedAt: string;
  /** Only in the answer to an install: what else was installed, enabled or updated. */
  dependencies?: { pluginId: string; displayName: string; version: string; action: 'installed' | 'enabled' | 'updated' }[];
}

/** One row of `GET /plugins/browse` — a plugin known to at least one enabled repository, merged
 *  with this instance's own installed state (see backend PluginBrowseEntryDto). */
export interface BrowsePlugin {
  pluginId: string;
  displayName: string;
  vendor: string | null;
  icon: string | null;
  iconLight: string | null;
  description: string | null;
  repositorySourceId: number;
  repositoryName: string;
  latestVersion: string;
  latestCompatibleVersion: string | null;
  installable: boolean;
  installedVersion: string | null;
  updateAvailable: boolean;
}

/** One row of `GET /plugins/browse/{pluginId}/versions` — a single published version, flagged for
 *  whether THIS instance can install it (see backend PluginBrowseVersionDto). */
export interface BrowsePluginVersion {
  version: string;
  sdkVersion: string;
  publishedAt: string;
  releaseNotes: string | null;
  yanked: boolean;
  compatible: boolean;
  incompatibleReason: string | null;
}

/** A plugin with this id is already installed — {@code conflict} says how the version being
 *  installed compares to it (see backend PluginVersions). Nothing was touched; re-submit the
 *  same install call with {@code replace: true} to proceed (skip that for "same" — there's
 *  nothing useful to redo). */
export interface PluginVersionConflict {
  conflict: 'same' | 'upgrade' | 'downgrade';
  installedVersion: string;
  newVersion: string;
}

/** Installing would also update already installed plugins. Nothing was touched; re-submit with
 *  `updateDependencies: true` once confirmed. */
export interface PluginDependencyUpdate {
  pluginId: string;
  displayName: string;
  installedVersion: string;
  newVersion: string;
}

/** A plugin the install depends on (its manifest's `dependsOn`) can't be obtained — see backend
 *  PluginDependencyException. Nothing was touched. */
export interface PluginDependencyConflict {
  pluginId: string;
  dependencyId: string;
  dependencyDisabled: boolean;
  detail: string;
}

export type InstallOutcome =
  | { kind: 'installed'; plugin: InstalledPlugin }
  | { kind: 'conflict'; conflict: PluginVersionConflict }
  | { kind: 'dependencyUpdates'; updates: PluginDependencyUpdate[] }
  | { kind: 'missingDependency'; conflict: PluginDependencyConflict };

function isVersionConflict(data: unknown): data is PluginVersionConflict {
  return !!data && typeof data === 'object' && 'conflict' in data && 'installedVersion' in data;
}

function isDependencyConflict(data: unknown): data is PluginDependencyConflict {
  return !!data && typeof data === 'object' && 'dependencyId' in data;
}

/** The expected "nothing was installed" answers; anything else is a real error. */
function refusalOf(e: any): InstallOutcome {
  const status = e?.response?.status;
  const data = e?.response?.data;
  if (status === 409 && isVersionConflict(data)) return { kind: 'conflict', conflict: data };
  if (status === 409 && Array.isArray(data?.dependencyUpdates)) {
    return { kind: 'dependencyUpdates', updates: data.dependencyUpdates };
  }
  if (status === 422 && isDependencyConflict(data)) return { kind: 'missingDependency', conflict: data };
  throw e;
}

export const pluginsApi = {
  list() {
    return apiClient.get<InstalledPlugin[]>('/plugins').then((r) => r.data);
  },

  async upload(file: File, replace = false, updateDependencies = false): Promise<InstallOutcome> {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await apiClient.post<InstalledPlugin>('/plugins', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        params: { replace, updateDependencies },
      });
      return await refreshAssetCatalog({ kind: 'installed' as const, plugin: data });
    } catch (e) {
      return refusalOf(e);
    }
  },

  setEnabled(id: number, enabled: boolean) {
    return apiClient.patch<InstalledPlugin>(`/plugins/${id}`, { enabled }).then((r) => refreshAssetCatalog(r.data));
  },

  uninstall(id: number) {
    return apiClient.delete<void>(`/plugins/${id}`).then(refreshAssetCatalog);
  },

  browse() {
    return apiClient.get<BrowsePlugin[]>('/plugins/browse').then((r) => r.data);
  },

  browseVersions(pluginId: string, repositoryId: number) {
    return apiClient
      .get<BrowsePluginVersion[]>(`/plugins/browse/${pluginId}/versions`, { params: { repositoryId } })
      .then((r) => r.data);
  },

  async installFromRepository(
    repositoryId: number, pluginId: string, version: string, replace = false, updateDependencies = false,
  ): Promise<InstallOutcome> {
    try {
      const { data } = await apiClient.post<InstalledPlugin>('/plugins/install', { repositoryId, pluginId, version, replace, updateDependencies });
      return await refreshAssetCatalog({ kind: 'installed' as const, plugin: data });
    } catch (e) {
      return refusalOf(e);
    }
  },
};
