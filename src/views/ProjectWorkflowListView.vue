<script setup lang="ts">
import { projectIdFromRef } from '@/api/project-refs';
import { orgIdFromSlug } from '@/api/org-refs';
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import WorkflowsListPanel from '@/components/WorkflowsListPanel.vue';

const route = useRoute();
const orgId = computed(() => orgIdFromSlug(route.params.orgSlug)!);
const projectId = computed(() => projectIdFromRef(route.params.orgSlug, route.params.projectRef)!);
</script>

<template>
  <WorkflowsListPanel
    scope-kind="project" :scope-id="projectId" :org-id="orgId" :project-id="projectId"
    title="Workflows"
    subtitle="Project-scoped trigger → condition → action automations — the only scope that can launch agent tasks."
  />
</template>
