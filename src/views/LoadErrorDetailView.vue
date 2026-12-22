<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import AresErrorState from '@/components/AresErrorState.vue';

const route = useRoute();
const router = useRouter();

function retry() {
  const next = String(route.query.next ?? '/');
  // only ever a path inside this app
  router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/');
}
</script>

<template>
  <div>
    <h1 class="ares-page-title" style="margin-bottom:1rem;">Something went wrong</h1>
    <AresErrorState :error="{ forbidden: false, message: 'The server couldn’t load this page. It may be temporary.' }"
      what="this page" @retry="retry" />
  </div>
</template>
