import type { BrowsePlugin, InstallOutcome } from '@/api/plugins';

export type PluginInstallState =
  | { status: 'pending' }
  | { status: 'installing' }
  | { status: 'done' }
  | { status: 'failed'; message: string };

export type InstallFn = (plugin: BrowsePlugin) => Promise<InstallOutcome>;

function errorMessage(e: unknown): string {
  const data = (e as any)?.response?.data;
  return data?.message ?? data?.detail ?? data?.title ?? (e as Error)?.message ?? 'Install failed.';
}

/**
 * Installs the given plugins one by one. A plugin whose dependency is not installed yet (the user
 * picked both) reports a missing dependency; it is retried after the others, for as long as each
 * pass installs at least one more. Whatever is still blocked then is reported as failed.
 * `onState` is called on every change so the UI can show progress. Never throws.
 */
export async function installPlugins(
  plugins: BrowsePlugin[],
  install: InstallFn,
  onState: (pluginId: string, state: PluginInstallState) => void,
): Promise<void> {
  let queue = [...plugins];
  queue.forEach((p) => onState(p.pluginId, { status: 'pending' }));

  while (queue.length > 0) {
    const blocked: Array<{ plugin: BrowsePlugin; message: string }> = [];
    let progressed = false;

    for (const plugin of queue) {
      onState(plugin.pluginId, { status: 'installing' });
      try {
        const outcome = await install(plugin);
        if (outcome.kind === 'installed') {
          progressed = true;
          onState(plugin.pluginId, { status: 'done' });
        } else if (outcome.kind === 'missingDependency') {
          blocked.push({ plugin, message: outcome.conflict.detail });
          onState(plugin.pluginId, { status: 'pending' });
        } else if (outcome.kind === 'dependencyUpdates') {
          onState(plugin.pluginId, { status: 'failed', message: 'Needs a dependency update: install it from Plugins.' });
        } else {
          // Already installed at some version: nothing to do on a fresh instance, not an error.
          progressed = true;
          onState(plugin.pluginId, { status: 'done' });
        }
      } catch (e) {
        onState(plugin.pluginId, { status: 'failed', message: errorMessage(e) });
      }
    }

    if (!progressed || blocked.length === 0) {
      blocked.forEach((b) => onState(b.plugin.pluginId, { status: 'failed', message: b.message }));
      return;
    }
    queue = blocked.map((b) => b.plugin);
  }
}
