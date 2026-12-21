import { beforeEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn().mockResolvedValue({ data: new Blob() });
vi.mock('./client', () => ({ apiClient: { get: (...args: unknown[]) => get(...args), post: vi.fn() } }));

const { editorImagesApi } = await import('./editor-images');

const TOKEN = '0b9f3c52-7d1e-4a8b-9c11-2f6a5e4d3c2b';

describe('editorImagesApi.fetch', () => {
  beforeEach(() => get.mockClear());

  it.each([
    `http://ares.internal/api/v1/editor-images/${TOKEN}`,
    `http://100.64.0.1/api/v1/editor-images/${TOKEN}`,
    `/api/v1/editor-images/${TOKEN}`,
    `https://attacker.example/api/v1/editor-images/${TOKEN}`,
  ])('asks this instance for the token, whatever host %s names', async (url) => {
    await editorImagesApi.fetch(url);
    expect(get).toHaveBeenCalledWith(`/editor-images/${TOKEN}`, { responseType: 'blob' });
  });

  it.each([
    'https://attacker.example/editor-images/x',
    'https://attacker.example/api/v1/editor-images/x',
    `https://attacker.example/editor-images/${TOKEN}`,
  ])('sends no request for %s', async (url) => {
    await expect(editorImagesApi.fetch(url)).rejects.toThrow();
    expect(get).not.toHaveBeenCalled();
  });
});
