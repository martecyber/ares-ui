import type { Directive } from 'vue';

type Truncatable = HTMLElement & { __fullText?: () => void };

/** Shows the whole text on hover, only while the element is cutting it off. Pair it with
 *  `.ares-truncate` or `.ares-clamp`. */
export const truncate: Directive<Truncatable> = {
  mounted(el) {
    // measured on hover: column widths change with the window and the data
    el.__fullText = () => {
      const cut = el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight + 1;
      if (cut) el.title = el.textContent?.trim() ?? '';
      else el.removeAttribute('title');
    };
    el.addEventListener('mouseenter', el.__fullText);
  },
  unmounted(el) {
    if (el.__fullText) el.removeEventListener('mouseenter', el.__fullText);
  },
};
