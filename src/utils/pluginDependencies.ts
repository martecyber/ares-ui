import type { InstalledPlugin, PluginDependencyUpdate } from '@/api/plugins';
import { confirmDialog } from '@/composables/useConfirmDialog';

/** Toast detail for a finished install, naming whatever came along with the plugin. */
export function installedSummary(plugin: InstalledPlugin): string {
  const extra = (plugin.dependencies ?? []).map((d) => `${d.action} ${d.displayName} ${d.version}`);
  return extra.length ? `${plugin.displayName}. Dependencies: ${extra.join(', ')}.` : plugin.displayName;
}

export function confirmDependencyUpdates(name: string, updates: PluginDependencyUpdate[]): Promise<boolean> {
  const list = updates.map((u) => `${u.displayName} from ${u.installedVersion} to ${u.newVersion}`).join(', ');
  return confirmDialog({
    header: 'Update dependencies',
    message: `Installing "${name}" also updates: ${list}. Other plugins may use them. Continue?`,
    acceptLabel: 'Update and install',
    acceptSeverity: 'warn',
    acceptIcon: 'pi pi-refresh',
  });
}
