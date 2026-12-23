import { apiClient } from './client';
import { ASSET_LINK_LABELS, ASSET_TYPES, ASSET_TYPE_ICONS, ASSET_TYPE_LABELS } from './assets';

export interface PluginAssetField {
  key: string;
  label: string;
  dataType: 'string' | 'number' | 'boolean' | 'enum';
  options: string[];
}

export interface PluginAssetType {
  key: string;
  code: string;
  label: string;
  icon: string | null;
  color: string | null;
  /** false when its plugin is disabled or gone: existing assets show, none can be added. */
  active: boolean;
  fields: PluginAssetField[];
}

interface Catalog {
  types: PluginAssetType[];
  links: { linkType: string; label: string }[];
}

const pluginTypes = new Map<string, PluginAssetType>();
let pending: Promise<void> | null = null;

/** Adds a catalog to the built-in type lists, which every view already reads. */
export function applyAssetCatalog(catalog: Catalog): void {
  for (const t of catalog.types) {
    pluginTypes.set(t.key, t);
    if (!ASSET_TYPES.includes(t.key)) ASSET_TYPES.push(t.key);
    ASSET_TYPE_LABELS[t.key] = t.label;
    ASSET_TYPE_ICONS[t.key] = t.icon ?? 'pi-box';
  }
  for (const l of catalog.links) ASSET_LINK_LABELS[l.linkType] = l.label;
}

/** Loaded once per page load; `force` after installing or toggling a plugin. Never rejects. */
export function loadAssetTypes(force = false): Promise<void> {
  if (force) pending = null;
  pending ??= apiClient
    .get<Catalog>('/assets/types')
    .then((r) => applyAssetCatalog(r.data))
    .catch(() => { pending = null; });
  return pending;
}

export function pluginAssetType(type: string): PluginAssetType | undefined {
  return pluginTypes.get(type);
}

export function isCreatableAssetType(type: string): boolean {
  return pluginTypes.get(type)?.active ?? true;
}

/** Graph colors of the plugin types: the declared color as border, a darkened one as fill. */
export function pluginTypeColors(): { type: string; fill: string; border: string }[] {
  return [...pluginTypes.values()].map((t) => {
    const border = t.color ?? '#888888';
    const fill = '#' + [1, 3, 5]
      .map((i) => Math.round(parseInt(border.slice(i, i + 2), 16) * 0.35).toString(16).padStart(2, '0'))
      .join('');
    return { type: t.key, fill, border };
  });
}
