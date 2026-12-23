import { describe, expect, it } from 'vitest';
import { applyAssetCatalog, isCreatableAssetType, pluginTypeColors } from './asset-types';
import { ASSET_LINK_LABELS, ASSET_TYPES, ASSET_TYPE_LABELS } from './assets';
import { dataFieldsFor } from './asset-data-schemas';
import { assetIdentifierMaxLength } from '@/utils/validators';

describe('plugin asset types', () => {
  it('join the built-in ones everywhere views look', () => {
    const type = {
      key: 'az_resource', code: 'AZRES', label: 'Azure resource', icon: 'pi-cloud', color: '#4080c0', active: true,
      fields: [{ key: 'region', label: 'Region', dataType: 'string' as const, options: [] }],
    };
    const catalog = { types: [type], links: [{ linkType: 'az_group_resource', label: 'Contains' }] };
    applyAssetCatalog(catalog);
    applyAssetCatalog(catalog);

    expect(ASSET_TYPES.filter((t) => t === 'az_resource')).toHaveLength(1);
    expect(ASSET_TYPE_LABELS.az_resource).toBe('Azure resource');
    expect(ASSET_LINK_LABELS.az_group_resource).toBe('Contains');
    expect(dataFieldsFor('az_resource', {}).map((f) => f.key)).toEqual(['displayName', 'identifier', 'region']);
    expect(assetIdentifierMaxLength('az_resource')).toBe(2048);
    expect(isCreatableAssetType('az_resource')).toBe(true);
    expect(isCreatableAssetType('host')).toBe(true);
    expect(pluginTypeColors()).toEqual([{ type: 'az_resource', fill: '#162d43', border: '#4080c0' }]);
  });

  it('cannot be added by hand once their plugin is off', () => {
    applyAssetCatalog({ types: [{ key: 'gone', code: 'GONE', label: 'Gone', icon: null, color: null, active: false, fields: [] }], links: [] });
    expect(isCreatableAssetType('gone')).toBe(false);
  });
});
