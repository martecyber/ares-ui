import { apiClient } from './client';

export interface OpenApiSpec {
  servers?: { url: string }[];
  [key: string]: unknown;
}

/**
 * The definition of everything the API offers, as the server has it now (plugins included).
 * The server address is set to the one this UI talks to: behind a proxy the backend cannot know it,
 * and both "Try it out" and tools importing the file need it.
 */
export async function fetchOpenApiSpec(): Promise<OpenApiSpec> {
  const { data } = await apiClient.get<OpenApiSpec>('/openapi');
  const configured = (import.meta.env.VITE_API_BASE ?? '').trim();
  data.servers = [{ url: configured || window.location.origin }];
  return data;
}
