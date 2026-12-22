<script setup lang="ts">
import { fmtDate } from '@/utils/date';
import { byId } from '@/api/entity-refs';
import { projectRef } from '@/api/project-refs';
import { orgIdFromSlug, orgSlug } from '@/api/org-refs';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import FindingsTable from '@/components/ReportPreviewFindingsTable.vue';
import AresBadge from '@/components/AresBadge.vue';
import SeverityTag from '@/components/SeverityTag.vue';
import { reportsApi, reportStatusLabel, reportStatusSeverity, type ReportPreview } from '@/api/reports';
import { renderMarkdown } from '@/utils/markdown';

const route = useRoute();
const router = useRouter();

const orgId = computed(() => orgIdFromSlug(route.params.orgSlug)!);
const reportId = computed(() => Number(route.params.reportId));

const preview = ref<ReportPreview | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

const activeTab = ref('overview');
const activeFindingSection = ref('default');

const fieldSlugs = computed(() => Object.keys(preview.value?.resolvedFields ?? {}));
const findingSections = computed(() => {
  const secs = preview.value?.sections ?? [];
  // Hide the default section when it is empty but named sections hold findings.
  const nonEmpty = secs.filter((s) => s.variable !== 'default' || s.findings.length > 0);
  return nonEmpty.length ? nonEmpty : secs.slice(0, 1);
});
const totalFindings = computed(() => (preview.value?.sections ?? []).reduce((n, s) => n + s.findings.length, 0));

function fieldLabel(slug: string) {
  return slug.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// Chart tokens are expanded server-side into <img src="data:..."> tags, but the markdown
// renderer escapes raw HTML, so convert those to markdown image syntax first.
function renderFieldContent(content: string) {
  const md = content.replace(/<img\s+[^>]*?src="(data:image\/[^"]+)"[^>]*>/gi, '![chart]($1)');
  return renderMarkdown(md);
}

function goBack() {
  router.push({ name: 'organization-report-list', params: { orgSlug: orgSlug(orgId.value) } });
}

function goToFinding(findingId: number) {
  router.push({ name: 'organization-finding-detail', params: { orgSlug: orgSlug(orgId.value), findingRef: byId(findingId) } });
}

onMounted(async () => {
  try {
    preview.value = await reportsApi.preview(reportId.value);
    const first = findingSections.value[0];
    if (first) activeFindingSection.value = first.variable;
    if (fieldSlugs.value.length) activeTab.value = 'field:' + fieldSlugs.value[0];
  } catch (e: any) {
    error.value = e?.response?.data?.message ?? e.message ?? 'Failed to load preview';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div>
    <div class="ares-page-header" style="margin-bottom:1.5rem;">
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <Button icon="pi pi-arrow-left" severity="secondary" text size="small"
          @click="goBack" title="Back to reports" style="padding:0.3rem;" aria-label="Back to reports" />
        <div>
          <h1 class="ares-page-title">{{ preview?.report?.title ?? 'Report Preview' }}</h1>
          <p class="ares-page-subtitle">In-app preview of the report data and findings.</p>
        </div>
      </div>
    </div>

    <div v-if="loading" style="display:flex; justify-content:center; padding:3rem;">
      <ProgressSpinner />
    </div>

    <div v-else-if="error" class="ares-card" style="color:var(--ares-error); padding:2rem; text-align:center;">
      <i class="pi pi-exclamation-triangle" style="font-size:1.5rem;" />
      <p style="margin:0.5rem 0 0;">{{ error }}</p>
    </div>

    <Tabs v-else-if="preview" v-model:value="activeTab" scrollable style="margin-bottom:1.5rem;">
      <TabList>
        <Tab value="overview">Overview</Tab>
        <Tab v-for="slug in fieldSlugs" :key="slug" :value="'field:' + slug">{{ fieldLabel(slug) }}</Tab>
        <Tab value="findings">Findings ({{ totalFindings }})</Tab>
        <Tab v-if="preview.detections?.length" value="detections">Detections ({{ preview.detections.length }})</Tab>
      </TabList>
      <TabPanels>
        <!-- Overview: metadata + team -->
        <TabPanel value="overview">
          <div class="overview-grid">
            <div class="ares-card" style="padding:0;">
              <div class="ares-card-section-header"><span class="section-header-label">Report Info</span></div>
              <div class="detail-grid__body">
                <div class="field-row">
                  <span class="field-label">Status</span>
                  <AresBadge :value="reportStatusLabel(preview.report.status)"
                    :severity="reportStatusSeverity(preview.report.status)" />
                </div>
                <div v-if="preview.project" class="field-row">
                  <span class="field-label">Project</span>
                  <RouterLink
                    :to="{ name: 'organization-project-dashboard-detail', params: { orgSlug: orgSlug(orgId), projectRef: projectRef(preview.project.id) } }"
                    style="color:var(--ares-link); font-size:0.85rem;">{{ preview.project.name }}</RouterLink>
                </div>
                <div v-if="preview.organization" class="field-row">
                  <span class="field-label">Organization</span>
                  <span style="font-size:0.85rem;">{{ preview.organization.name }}</span>
                </div>
                <div class="field-row">
                  <span class="field-label">Created</span>
                  <span style="font-size:0.85rem; color:var(--ares-text-muted);">{{ fmtDate(preview.report.createdAt) }}</span>
                </div>
                <div v-if="preview.project?.startDate" class="field-row">
                  <span class="field-label">Project dates</span>
                  <span style="font-size:0.85rem; color:var(--ares-text-muted);">
                    {{ preview.project.startDate }} — {{ preview.project.endDate ?? '...' }}
                  </span>
                </div>
              </div>
            </div>

            <div v-if="preview.team.length" class="ares-card" style="padding:0;">
              <div class="ares-card-section-header"><span class="section-header-label">Team</span></div>
              <div v-for="m in preview.team" :key="m.userId" class="ref-row" style="padding:0.5rem 1rem;">
                <div>
                  <span style="font-weight:500; font-size:0.85rem;">{{ m.displayName }}</span>
                  <span style="font-size:0.75rem; color:var(--ares-text-muted); margin-left:0.5rem;">{{ m.role }}</span>
                </div>
                <span style="font-size:0.78rem; color:var(--ares-text-muted);">{{ m.email }}</span>
              </div>
            </div>
          </div>
        </TabPanel>

        <!-- One tab per report section. Charts appear only where the section embeds them. -->
        <TabPanel v-for="slug in fieldSlugs" :key="slug" :value="'field:' + slug">
          <div class="ares-card" style="padding:1rem;">
            <div v-if="preview.resolvedFields[slug]?.trim()" class="markdown-body"
              v-html="renderFieldContent(preview.resolvedFields[slug])" />
            <div v-else style="text-align:center; color:var(--ares-text-muted); font-size:0.85rem; padding:1rem;">
              This section is empty.
            </div>
          </div>
        </TabPanel>

        <!-- Findings, with sub-tabs when there are extra sections besides the default one -->
        <TabPanel value="findings">
          <Tabs v-if="findingSections.length > 1" v-model:value="activeFindingSection">
            <TabList>
              <Tab v-for="sec in findingSections" :key="sec.variable" :value="sec.variable">
                {{ sec.label }} ({{ sec.findings.length }})
              </Tab>
            </TabList>
            <TabPanels>
              <TabPanel v-for="sec in findingSections" :key="sec.variable" :value="sec.variable">
                <FindingsTable :findings="sec.findings" @open="goToFinding" />
              </TabPanel>
            </TabPanels>
          </Tabs>
          <FindingsTable v-else-if="findingSections.length" :findings="findingSections[0].findings" @open="goToFinding" />
          <div v-else class="ares-card" style="padding:1.5rem; text-align:center; color:var(--ares-text-muted);">
            No findings in this report.
          </div>
        </TabPanel>

        <TabPanel v-if="preview.detections?.length" value="detections">
          <div class="ares-card" style="padding:0; overflow:hidden;">
            <table class="ares-table">
              <thead>
                <tr><th>Title</th><th style="width:60px;">Priority</th><th style="width:100px;">Status</th></tr>
              </thead>
              <tbody>
                <tr v-for="(d, i) in preview.detections" :key="i">
                  <td style="font-weight:500;">{{ (d as any).title ?? '—' }}</td>
                  <td><SeverityTag :level="(d as any).severity" scale="priority" /></td>
                  <td style="font-size:0.82rem;">{{ (d as any).status ?? '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>

<style scoped>
.overview-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
  align-items: start;
}
@media (max-width: 900px) {
  .overview-grid { grid-template-columns: 1fr; }
}

.field-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.45rem 1rem;
  border-bottom: 1px solid var(--ares-border-light, rgba(128,128,128,0.1));
}
.field-row:last-child { border-bottom: none; }
.field-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ares-text-muted);
}

.ref-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--ares-border-light, rgba(128,128,128,0.1));
}
.ref-row:last-child { border-bottom: none; }
</style>
