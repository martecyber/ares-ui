/**
 * Organization logos require a session, and an <img src> cannot send one: they are fetched through
 * the API client and shown from an object URL.
 */
import { reactive } from 'vue';
import { apiClient } from './client';
import { resolveOrgSlug } from './org-refs';

const urls = reactive(new Map<number, string>());
const requested = new Set<number>();

/** Reactive: undefined until the logo arrives, and for good if there is none. */
export function orgLogoSrc(id: number | null | undefined): string | undefined {
  if (!id) return undefined;
  if (!requested.has(id)) {
    requested.add(id);
    void resolveOrgSlug(id)
      .then((slug) => apiClient.get<Blob>(`/organizations/${slug}/logo`, { responseType: 'blob' }))
      .then((res) => { urls.set(id, URL.createObjectURL(res.data)); })
      .catch(() => {});
  }
  return urls.get(id);
}

export function invalidateOrgLogo(id: number) {
  const url = urls.get(id);
  if (url) URL.revokeObjectURL(url);
  urls.delete(id);
  requested.delete(id);
}

export function forgetOrgLogos() {
  [...requested].forEach(invalidateOrgLogo);
}
