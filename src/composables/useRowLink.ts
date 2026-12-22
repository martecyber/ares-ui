import { useRouter, type RouteLocationRaw } from 'vue-router';

/**
 * Makes a whole table row follow its link for mouse users. The row must still contain a real link (class `row-link`)
 * for keyboards, screen readers and "open in new tab".
 */
export function useRowLink() {
  const router = useRouter();
  return (event: MouseEvent, to: RouteLocationRaw) => {
    if ((event.target as HTMLElement).closest('a, button, input, select, label')) return; // it does its own thing
    if (window.getSelection()?.toString()) return; // the user was selecting text, not opening the row
    if (event.ctrlKey || event.metaKey || event.shiftKey) window.open(router.resolve(to).href, '_blank', 'noopener');
    else router.push(to);
  };
}
