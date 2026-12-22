<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Button from 'primevue/button';
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-es-bundle.js';
import 'swagger-ui-dist/swagger-ui.css';
import { fetchOpenApiSpec, type OpenApiSpec } from '@/api/openapi';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const container = ref<HTMLElement>();
const spec = ref<OpenApiSpec | null>(null);
const failed = ref(false);

onMounted(async () => {
  try {
    spec.value = await fetchOpenApiSpec();
  } catch {
    failed.value = true;
    return;
  }
  SwaggerUIBundle({
    domNode: container.value,
    spec: spec.value,
    deepLinking: true,
    filter: true,
    docExpansion: 'none',
    defaultModelsExpandDepth: -1,
    operationsSorter: 'alpha',
    tagsSorter: 'alpha',
    // "Try it out" runs as the signed-in user, unless an API key was entered under Authorize
    requestInterceptor: (request: { headers: Record<string, string> }) => {
      if (!request.headers['X-API-Key'] && !request.headers.Authorization && auth.accessToken) {
        request.headers.Authorization = `Bearer ${auth.accessToken}`;
      }
      return request;
    },
  });
});

function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(spec.value, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ares-openapi.json';
  link.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <div class="api-reference">
    <header class="api-reference__header">
      <div>
        <h1>API reference</h1>
        <p>
          Everything you can do with your API key. <strong>Try it out</strong> sends real requests with your
          permissions. To use it from Postman, import the OpenAPI file and set an
          <router-link :to="{ name: 'profile-settings' }">API key</router-link> in the <code>X-API-Key</code> header.
        </p>
      </div>
      <Button icon="pi pi-download" label="OpenAPI file" :disabled="!spec" @click="download" />
    </header>
    <p v-if="failed" class="api-reference__error">The API definition could not be loaded.</p>
    <div ref="container" class="api-reference__swagger" />
  </div>
</template>

<style scoped>
.api-reference__header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1rem; }
.api-reference__header h1 { margin: 0 0 0.35rem; }
.api-reference__header p { margin: 0; color: var(--ares-text-muted); max-width: 75ch; }
.api-reference__error { color: var(--ares-text-muted); }
/* Swagger UI only ships a light theme */
.api-reference__swagger { background: #fff; border-radius: var(--ares-radius); color-scheme: light; }
.api-reference__swagger:empty { display: none; }
/* inverting keeps its method colours recognisable and needs no per-class overrides */
:global([data-theme="dark"] .api-reference__swagger) { filter: invert(0.88) hue-rotate(180deg); }
.api-reference__swagger :deep(.information-container) { display: none; }
@media (max-width: 767px) {
  .api-reference__header { flex-direction: column; }
}
</style>
