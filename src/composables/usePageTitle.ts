import { onMounted, onUnmounted } from 'vue';

/**
 * Names the browser tab after the page's h1, so tabs and history entries can be told apart. Watching the
 * heading rather than the route covers pages whose title is data (a finding, an asset) and arrives late.
 */
export function usePageTitle(suffix = 'Ares') {
  let observer: MutationObserver | null = null;
  const update = () => {
    const heading = document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim();
    const title = heading ? `${heading} · ${suffix}` : suffix;
    if (document.title !== title) document.title = title;
  };
  onMounted(() => {
    update();
    observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  onUnmounted(() => observer?.disconnect());
}
