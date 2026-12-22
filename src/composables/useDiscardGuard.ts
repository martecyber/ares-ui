import { ref, watch } from 'vue';
import { confirmDialog } from './useConfirmDialog';

/** Keeps a form dialog from closing over something the person typed without asking first. */
export function useDiscardGuard(visible: () => boolean, close: () => void) {
  const dirty = ref(false);
  watch(visible, (open) => { if (open) dirty.value = false; });

  async function requestClose() {
    if (dirty.value && !(await confirmDialog({
      header: 'Discard changes?',
      message: 'What you typed in this form will be lost.',
      acceptLabel: 'Discard',
      rejectLabel: 'Keep editing',
    }))) return;
    close();
  }

  return { markDirty: () => { dirty.value = true; }, requestClose };
}
