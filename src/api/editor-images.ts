import { scoped } from './scope-params';
import { apiClient } from './client';

export interface EditorImageUploadResult {
  id: number;
  /** Absolute URL — safe to embed directly in Markdown as ![alt](url). Not directly loadable as
   *  a raw <img src> (the endpoint requires auth) — MarkdownView.vue resolves it via an
   *  authenticated fetch + blob URL instead. */
  url: string;
}

export const editorImagesApi = {
  /** The bytes of an uploaded image; it needs the session, so an <img src> cannot load it. */
  fetch(url: string): Promise<Blob> {
    return apiClient.get<Blob>(url, { responseType: 'blob' }).then((r) => r.data);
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
