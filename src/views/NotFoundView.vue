<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <main class="min-h-screen flex items-center justify-center">
    <div class="text-center">
      <h1 class="text-5xl font-bold mb-2">404</h1>
      <p class="mb-4" style="color:var(--ares-text-muted);">The page you requested does not exist.</p>
      <RouterLink to="/" class="underline" style="color:var(--ares-link);">Back to home</RouterLink>
    </div>
  </main>
</template>
