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
    <header class="ares-page-header">
      <div>
        <h1 class="ares-page-title">API reference</h1>
        <p class="ares-page-subtitle api-reference__intro">
          Everything you can do with your API key. <strong>Try it out</strong> sends real requests with your
          permissions. To use it from Postman, import the OpenAPI file and set an
          <router-link :to="{ name: 'profile-settings' }">API key</router-link> in the <code>X-API-Key</code> header.
        </p>
      </div>
      <Button icon="pi pi-download" text size="small" :disabled="!spec" v-tooltip.left="'Download OpenAPI file'"
        aria-label="Download OpenAPI file" @click="download" />
    </header>
    <p v-if="failed" class="api-reference__error">The API definition could not be loaded.</p>
    <div ref="container" class="api-reference__swagger" />
  </div>
</template>

<style scoped>
.api-reference__intro { max-width: 75ch; }
.api-reference__error { color: var(--ares-text-muted); }
</style>

<!-- Swagger UI only ships a light theme, with its colours written into its own classes. These map them
     onto the app's tokens, so both themes follow. Method colours (GET, POST…) are Swagger's. -->
<style>
.api-reference__swagger .swagger-ui,
.api-reference__swagger .swagger-ui :is(h1, h2, h3, h4, h5, h6, p, label, li, td, th, a.nostyle, button, summary,
  .opblock-tag, .opblock-summary-path, .opblock-summary-path__deprecated, .opblock-summary-description,
  .opblock-description-wrapper, .opblock-title_normal, .parameter__name, .parameter__type, .response-col_status,
  .response-col_links, .response-control-media-type__title, .model, .model-title, .tab li, .servers-title, span) {
  color: var(--ares-text);
}
.api-reference__swagger .swagger-ui :is(.parameter__in, .parameter__extension, .prop-format, .markdown p code) {
  color: var(--ares-text-muted);
}
.api-reference__swagger .swagger-ui :is(a, a.nostyle span) { color: var(--ares-link); }
.api-reference__swagger .swagger-ui .information-container { display: none; }
.api-reference__swagger .swagger-ui .wrapper { padding: 0; max-width: none; }
.api-reference__swagger .swagger-ui .scheme-container {
  background: transparent; box-shadow: none; padding: 0 0 1rem; margin: 0;
}
.api-reference__swagger .swagger-ui :is(.opblock-tag, table thead tr td, table thead tr th) {
  border-color: var(--ares-border);
}
.api-reference__swagger .swagger-ui .opblock-tag:hover { background: var(--ares-surface-2); }
.api-reference__swagger .swagger-ui :is(.opblock .opblock-section-header, .model-box, section.models .model-container,
  .dialog-ux .modal-ux) {
  background: var(--ares-surface);
  border-color: var(--ares-border);
  box-shadow: none;
}
.api-reference__swagger .swagger-ui .dialog-ux .modal-ux-header { border-color: var(--ares-border); }
.api-reference__swagger .swagger-ui :is(input[type="text"], input[type="password"], input[type="email"],
  input[type="file"], textarea, select, .filter .operation-filter-input) {
  background-color: var(--ares-surface);
  border: 1px solid var(--ares-border);
  color: var(--ares-text);
}
.api-reference__swagger .swagger-ui .btn:not(.execute) { background: transparent; box-shadow: none; }
.api-reference__swagger .swagger-ui .btn.authorize { color: var(--ares-tone-green); border-color: var(--ares-tone-green); }
.api-reference__swagger .swagger-ui .btn.authorize span { color: var(--ares-tone-green); }
.api-reference__swagger .swagger-ui .btn.execute { color: #fff; }
.api-reference__swagger .swagger-ui .opblock-summary-method { color: #fff; }
.api-reference__swagger .swagger-ui :is(svg.arrow, .expand-operation svg, .opblock-control-arrow svg,
  .authorization__btn svg, .model-toggle::after) { fill: var(--ares-text-muted); }
[data-theme="dark"] .api-reference__swagger .swagger-ui { color-scheme: dark; }
[data-theme="dark"] .api-reference__swagger .swagger-ui .model-toggle::after { filter: invert(1); }
</style>
