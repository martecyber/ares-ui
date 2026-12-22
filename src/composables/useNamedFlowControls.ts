import { getCurrentInstance, onMounted } from 'vue';

/** Vue Flow's zoom buttons are icon-only and unnamed; name them from their class. */
export function useNamedFlowControls(): void {
  const instance = getCurrentInstance();
  const names: Record<string, string> = { zoomin: 'Zoom in', zoomout: 'Zoom out', fitview: 'Fit to view', interactive: 'Lock or unlock' };
  onMounted(() => setTimeout(() => {
    const root = instance?.proxy?.$el as HTMLElement | undefined;
    for (const [kind, name] of Object.entries(names)) {
      root?.querySelector?.(`.vue-flow__controls-${kind}`)?.setAttribute('aria-label', name);
    }
  }));
}
