<script setup lang="ts">
import { orgIdFromSlug } from '@/api/org-refs';
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import WorkflowsListPanel from '@/components/WorkflowsListPanel.vue';

const route = useRoute();
const orgId = computed(() => orgIdFromSlug(route.params.orgSlug)!);
</script>

<template>
  <WorkflowsListPanel
    scope-kind="organization" :scope-id="orgId" :org-id="orgId"
    title="Workflows"
    subtitle="Organization-wide trigger → condition → action automations."
  />
</template>
