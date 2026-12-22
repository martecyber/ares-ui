import type { Directive } from 'vue';

type Panel = HTMLElement & { __modal?: { close: () => void; onKey: (e: KeyboardEvent) => void; before: HTMLElement | null } };

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Dialog behaviour for a hand-built panel: takes focus, keeps Tab inside, closes on Escape and hands focus back.
 *  Use as v-modal="close" on the panel itself, rendered only while it is open. */
export const modal: Directive<Panel, () => void> = {
  mounted(el, binding) {
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.tabIndex = -1;
    const state = {
      close: binding.value,
      before: document.activeElement as HTMLElement | null,
      onKey: (e: KeyboardEvent) => {
        if (e.key === 'Escape') { e.stopPropagation(); state.close(); return; }
        if (e.key !== 'Tab') return;
        const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((i) => i.getClientRects().length);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      },
    };
    el.__modal = state;
    el.addEventListener('keydown', state.onKey);
    el.focus();
  },
  updated(el, binding) { if (el.__modal) el.__modal.close = binding.value; },
  unmounted(el) {
    if (!el.__modal) return;
    el.removeEventListener('keydown', el.__modal.onKey);
    el.__modal.before?.focus();
  },
};
