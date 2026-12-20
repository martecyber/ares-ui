import { describe, expect, it } from 'vitest';
import type { BrowsePlugin, InstallOutcome } from '@/api/plugins';
import { installPlugins, type PluginInstallState } from './installPlugins';

const plugin = (id: string) => ({ pluginId: id, latestCompatibleVersion: '1.0.0', repositorySourceId: 1 }) as BrowsePlugin;
const installed: InstallOutcome = { kind: 'installed', plugin: {} as any };
const needsDep = (dep: string): InstallOutcome => ({
  kind: 'missingDependency',
  conflict: { pluginId: 'x', dependencyId: dep, dependencyDisabled: false, detail: `needs ${dep}` },
});

async function run(plugins: BrowsePlugin[], fn: (p: BrowsePlugin) => Promise<InstallOutcome>) {
  const final: Record<string, PluginInstallState> = {};
  await installPlugins(plugins, fn, (id, s) => { final[id] = s; });
  return final;
}

describe('installPlugins', () => {
  it('installs everything that succeeds', async () => {
    const final = await run([plugin('a'), plugin('b')], async () => installed);
    expect(final).toEqual({ a: { status: 'done' }, b: { status: 'done' } });
  });

  it('retries a plugin whose dependency is installed later in the same run', async () => {
    const done = new Set<string>();
    const final = await run([plugin('child'), plugin('base')], async (p) => {
      if (p.pluginId === 'child' && !done.has('base')) return needsDep('base');
      done.add(p.pluginId);
      return installed;
    });
    expect(final.child).toEqual({ status: 'done' });
    expect(final.base).toEqual({ status: 'done' });
  });

  it('reports a dependency that never becomes available as failed, without looping forever', async () => {
    const final = await run([plugin('child')], async () => needsDep('base'));
    expect(final.child).toEqual({ status: 'failed', message: 'needs base' });
  });

  it('keeps going after one plugin throws', async () => {
    const final = await run([plugin('bad'), plugin('good')], async (p) => {
      if (p.pluginId === 'bad') throw { response: { data: { message: 'checksum mismatch' } } };
      return installed;
    });
    expect(final.bad).toEqual({ status: 'failed', message: 'checksum mismatch' });
    expect(final.good).toEqual({ status: 'done' });
  });

  it('treats a version conflict (already installed) as done', async () => {
    const final = await run([plugin('a')], async () => ({ kind: 'conflict', conflict: { conflict: 'same', installedVersion: '1', newVersion: '1' } }));
    expect(final.a).toEqual({ status: 'done' });
  });
});
