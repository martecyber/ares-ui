import type { Directive } from 'vue';

type Pressable = HTMLElement & { __press?: (e: KeyboardEvent) => void };

/** Makes a clickable card, row or chip work from the keyboard: focusable, announced as a button,
 *  and activated with Enter or Space. Keys pressed on controls inside it are left to those controls. */
export const press: Directive<Pressable> = {
  mounted(el) {
    el.tabIndex = 0;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    el.__press = (e) => {
      if (e.target !== el || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      el.click();
    };
    el.addEventListener('keydown', el.__press);
  },
  unmounted(el) {
    if (el.__press) el.removeEventListener('keydown', el.__press);
  },
};
