import { scoped } from './scope-params';
import { apiClient } from './client';

export interface EditorImageUploadResult {
  id: number;
  /** Absolute URL — safe to embed directly in Markdown as ![alt](url). Not directly loadable as
   *  a raw <img src> (the endpoint requires auth) — MarkdownView.vue resolves it via an
   *  authenticated fetch + blob URL instead. */
  url: string;
}

const IMAGE_PATH = /\/api\/v1\/editor-images\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:[?#].*)?$/i;

export const editorImagesApi = {
  /** The bytes of an uploaded image; it needs the session, so an <img src> cannot load it.
   *  Only the token is taken from `url`: the request always goes to this instance. The stored
   *  host is whichever one the image was uploaded through, and Markdown is not trusted input —
   *  requesting it as written would hand the session token to any server it names. */
  async fetch(url: string): Promise<Blob> {
    const token = IMAGE_PATH.exec(url)?.[1];
    if (!token) throw new Error('Not an editor image URL');
    return apiClient.get<Blob>(`/editor-images/${token}`, { responseType: 'blob' }).then((r) => r.data);
  },
  /** organizationId/projectId scope who can later view the image — omit both only for genuinely
   *  platform-wide content (KB templates, testing procedures, report field types), where access
   *  falls back to "any MSSP staff member" instead of a specific org/project. */
  async upload(file: File, scope: { organizationId?: number; projectId?: number } = {}): Promise<EditorImageUploadResult> {
    const form = new FormData();
    form.append('file', file);
    for (const [name, code] of Object.entries(await scoped(scope))) form.append(name, String(code));
    return apiClient.post<EditorImageUploadResult>('/editor-images', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
};
