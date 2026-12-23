import { loadAssetTypes } from '@/api/asset-types';
import { byId, resolveRouteRef } from '@/api/entity-refs';
import { loadProjectRefs, projectIdFromRef, projectRef } from '@/api/project-refs';
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { BackendUnreachableError, checkBackendReachable } from '@/api/client';
import { setupApi } from '@/api/setup';
import { loadOrganizationRefs, orgIdFromSlug, orgSlug } from '@/api/org-refs';
import { ADMIN_ROUTES, KB_STAFF_ONLY_ROUTES } from '@/router/nav-groups';

// CLIENT_USER accounts get a reduced UI: no dashboard, no internal KB, no admin, and within
// their one organization only the Projects list, org-wide Findings and Assets overviews
// (across all their projects, always read-only), and (within a project) Findings, Assets,
// and Reports — plus Detections, but only for projects an MSSP operator has explicitly opted
// in (Project.clientsCanViewDetections). Everything else org/project-scoped is blocked here.
const CLIENT_ORG_BLOCKED_ROUTES = new Set(['organization-detection-detail', 'organization-workflow-list', 'organization-workflow-detail']);
// org-project-detections/org-project-detection-detail are allowed here unconditionally —
// the backend enforces Project.clientsCanViewDetections per-project (403s otherwise), and
// the nav link itself is only shown when a project has opted in (see AppShell.vue).
const CLIENT_PROJECT_ALLOWED_ROUTES = new Set(['organization-project-finding-list', 'organization-project-finding-detail', 'organization-project-asset-list', 'organization-project-asset-detail', 'organization-project-report-list', 'organization-project-detection-list', 'organization-project-detection-detail', 'organization-report-list', 'organization-report-detail']);

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean;
    readonly?: boolean;
    adminOnly?: boolean;
    requiresOrgAccess?: boolean;
  }
}

const routes: RouteRecordRaw[] = [
  // Links saved before organizations were addressed by slug (bookmarks, notifications).
  {
    path: '/organization/:legacyOrg/:rest(.*)*',
    name: 'legacy-organization',
    component: () => import('@/views/NotFoundView.vue'),
  },
  { path: '/admin/organizations', redirect: '/organizations' },
  // pages that used to live under /admin
  { path: '/admin/:page(access|agent-pools|agents|agents-overview|configuration|finding-field-types|holiday-calendars|integrations-hub|messaging-integrations|permissions|project-types|report-field-types|roles|third-party|tool-integrations|users|vdp-integrations|workflows)/:rest(.*)*', redirect: (to) => ({
      path: `/${[to.params.page, ...([] as string[]).concat(to.params.rest ?? [])].filter(Boolean).join('/')}`, query: to.query, hash: to.hash,
    }) },
  { path: '/admin/organizations/new', redirect: '/organizations/new' },
  {
    path: '/setup',
    name: 'setup',
    component: () => import('@/views/SetupView.vue'),
    meta: { public: true },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { public: true },
  },
  // Standalone, chrome-free "SOC big screen" player — deliberately NOT an AppShell child (like
  // login above), so there's zero nav to hide: only this view's own small overlay controls exist
  // at all. Still requires normal auth (no meta.public), just no sidebar/topbar.
  {
    path: '/presentations/:presentationId/play',
    name: 'dashboard-presentation-play',
    component: () => import('@/views/DashboardPresentationPlayView.vue'),
  },
  {
    path: '/',
    component: () => import('@/layouts/AppShell.vue'),
    children: [
      { path: 'unavailable', name: 'load-error-detail', component: () => import('@/views/LoadErrorDetailView.vue') },
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
      { path: 'dashboard/presentations', name: 'dashboard-presentation-list', component: () => import('@/views/DashboardPresentationListView.vue') },

      // Profile settings
      { path: 'profile', name: 'profile-settings', component: () => import('@/views/ProfileSettingsView.vue') },
      { path: 'openapi', name: 'openapi-detail', component: () => import('@/views/ApiReferenceDetailView.vue') },

      // License (linked from the sidebar footer's copyright line)
      { path: 'license', name: 'license-detail', component: () => import('@/views/LicenseDetailView.vue') },

      // CLI browser-login device flow ("ares configure")
      { path: 'cli-authorize', name: 'cli-authorize', component: () => import('@/views/CliAuthorizeView.vue') },

      // ── Administration (/admin/...) ──────────────────────────────
      { path: 'organizations',     name: 'organization-list',    component: () => import('@/views/OrganizationListView.vue') },
      { path: 'organizations/new', name: 'organization-new', component: () => import('@/views/OrganizationFormView.vue'), meta: { adminOnly: true } },
      { path: 'users',               name: 'user-list',               component: () => import('@/views/UserListView.vue'),               meta: { adminOnly: true } },
      { path: 'roles',               name: 'role-list',               component: () => import('@/views/RoleListView.vue'),               meta: { adminOnly: true } },
      { path: 'permissions',         name: 'permission-list',         component: () => import('@/views/PermissionListView.vue'),         meta: { adminOnly: true } },
      { path: 'project-types',    name: 'project-type-list',    component: () => import('@/views/ProjectTypeListView.vue'),   meta: { adminOnly: true } },
      { path: 'finding-field-types', name: 'finding-field-type-list', component: () => import('@/views/FindingFieldTypeListView.vue'), meta: { adminOnly: true } },
      { path: 'report-field-types', name: 'report-field-type-list', component: () => import('@/views/ReportFieldTypeListView.vue'), meta: { adminOnly: true } },
      { path: 'tool-integrations',  name: 'tool-integration-list',  component: () => import('@/views/ToolIntegrationListView.vue'),    meta: { adminOnly: true } },
      { path: 'vdp-integrations',  name: 'vdp-integration-list',   component: () => import('@/views/VdpIntegrationListView.vue'),    meta: { adminOnly: true } },
      { path: 'agents',             name: 'agent-list',             component: () => import('@/views/AgentListView.vue'),              meta: { adminOnly: true } },
      { path: 'agents/installer',   name: 'agent-new',    component: () => import('@/views/AgentInstallerFormView.vue'),      meta: { adminOnly: true } },
      { path: 'agents/:agentId',         name: 'agent-detail',       component: () => import('@/views/AgentDetailView.vue'),         meta: { adminOnly: true } },
      { path: 'agent-pools',        name: 'agent-pool-list',        component: () => import('@/views/AgentPoolListView.vue'),          meta: { adminOnly: true } },
      { path: 'agent-pools/:agentPoolId/timeline', name: 'agent-pool-timeline-detail',
        component: () => import('@/views/AgentPoolTimelineView.vue'), meta: { adminOnly: true } },
      { path: 'holiday-calendars',  name: 'holiday-calendar-list',  component: () => import('@/views/HolidayCalendarListView.vue'),    meta: { adminOnly: true } },
      { path: 'messaging-integrations', name: 'messaging-integration-list', component: () => import('@/views/MessagingIntegrationListView.vue'), meta: { adminOnly: true } },
      { path: 'workflows',          name: 'workflow-list',          component: () => import('@/views/PlatformWorkflowListView.vue'), meta: { adminOnly: true } },
      { path: 'workflows/:workflowId', name: 'workflow-detail', component: () => import('@/views/WorkflowEditorView.vue'),     meta: { adminOnly: true } },
      { path: 'configuration',          name: 'configuration-settings',           component: () => import('@/views/AdminConfigSettingsView.vue'),            meta: { adminOnly: true } },
      { path: 'third-party',            name: 'third-party-entry-list',    component: () => import('@/views/ThirdPartyEntryListView.vue'),      meta: { adminOnly: true } },

      // Admin hub pages — each groups several of the leaf routes above into tabs
      // (the leaf routes above stay as-is so existing router.push({name:...}) calls
      // and RouterLinks elsewhere keep working; the sidebar/dropdown only link to these).
      { path: 'access',           name: 'admin-access',        component: () => import('@/views/admin/AdminAccessDashboardView.vue'),       meta: { adminOnly: true } },
      { path: 'admin/settings',         name: 'admin-settings',      component: () => import('@/views/admin/AdminSettingsView.vue'),     meta: { adminOnly: true } },
      { path: 'integrations-hub', name: 'admin-integrations',  component: () => import('@/views/admin/AdminIntegrationDashboardView.vue'), meta: { adminOnly: true } },
      { path: 'agents-overview',  name: 'admin-agents',        component: () => import('@/views/admin/AdminAgentDashboardView.vue'), meta: { adminOnly: true } },

      // ── Organization context (/organizations/:orgSlug) ─────────────────
      { path: 'organizations/:orgSlug', name: 'organization-detail', component: () => import('@/views/OrganizationDetailView.vue') },

      // Org-scoped lists
      { path: 'organizations/:orgSlug/projects', name: 'organization-project-list', component: () => import('@/views/ProjectListView.vue') },
      { path: 'organizations/:orgSlug/findings',    name: 'organization-finding-list',    component: () => import('@/views/FindingListView.vue'), meta: { requiresOrgAccess: true } },
      { path: 'organizations/:orgSlug/assets',      name: 'organization-asset-list',      component: () => import('@/views/AssetListView.vue'),   meta: { requiresOrgAccess: true } },
      { path: 'organizations/:orgSlug/reports',     name: 'organization-report-list',         component: () => import('@/views/OrganizationReportListView.vue'),   meta: { requiresOrgAccess: true } },
      { path: 'organizations/:orgSlug/reports/:reportId', name: 'organization-report-detail', component: () => import('@/views/ReportDetailView.vue'), meta: { requiresOrgAccess: true } },
      { path: 'organizations/:orgSlug/workflows', name: 'organization-workflow-list', component: () => import('@/views/OrganizationWorkflowListView.vue'), meta: { requiresOrgAccess: true } },
      { path: 'organizations/:orgSlug/workflows/:workflowId', name: 'organization-workflow-detail', component: () => import('@/views/WorkflowEditorView.vue'), meta: { requiresOrgAccess: true } },
      { path: 'organizations/:orgSlug/settings', name: 'organization-settings', component: () => import('@/views/OrganizationSettingsView.vue'), meta: { requiresOrgAccess: true } },

      // Org-scoped detail pages
      { path: 'organizations/:orgSlug/findings/:findingRef', name: 'organization-finding-detail', component: () => import('@/views/FindingDetailView.vue'), meta: { readonly: true } },
      { path: 'organizations/:orgSlug/assets/:assetRef',   name: 'organization-asset-detail',   component: () => import('@/views/AssetDetailView.vue') },
      { path: 'organizations/:orgSlug/detections/:detectionId', name: 'organization-detection-detail', component: () => import('@/views/DetectionDetailView.vue') },

      // Project context — redirect bare :projectRef to dashboard
      {
        path: 'organizations/:orgSlug/projects/:projectRef',
        redirect: (to) => ({ name: 'organization-project-dashboard-detail', params: to.params }),
      },

      // Project sub-pages (each has project sidebar)
      { path: 'organizations/:orgSlug/projects/:projectRef/dashboard',   name: 'organization-project-dashboard-detail',   component: () => import('@/views/ProjectDashboardView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/findings',    name: 'organization-project-finding-list',    component: () => import('@/views/ProjectFindingListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/assets',      name: 'organization-project-asset-list',      component: () => import('@/views/ProjectAssetListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/detections',  name: 'organization-project-detection-list',  component: () => import('@/views/ProjectDetectionListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/research',    name: 'organization-project-research-board-list',    component: () => import('@/views/ProjectResearchListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/research/:boardId', name: 'organization-project-research-board-detail', component: () => import('@/views/ProjectResearchBoardDetailView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/scope',       name: 'organization-project-scope-settings',       component: () => import('@/views/ProjectScopeSettingsView.vue') },
      // Team moved into the Settings "Team" tab — kept as a redirect so old links/bookmarks still land somewhere.
      { path: 'organizations/:orgSlug/projects/:projectRef/team',        redirect: (to) => ({ name: 'organization-project-settings', params: to.params, query: { tab: 'team' } }) },
      { path: 'organizations/:orgSlug/projects/:projectRef/imports',     name: 'organization-project-import-list',     component: () => import('@/views/ProjectImportListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/reports',        name: 'organization-project-report-list',        component: () => import('@/views/ProjectReportListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/testing-guides', name: 'organization-project-testing-guide-list', component: () => import('@/views/ProjectTestingGuideListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/workflows',         name: 'organization-project-workflow-list',        component: () => import('@/views/ProjectWorkflowListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/workflows/:workflowId', name: 'organization-project-workflow-detail', component: () => import('@/views/WorkflowEditorView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/program',           name: 'organization-project-program-settings',          component: () => import('@/views/ProjectBugHuntingProgramSettingsView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/rules',             name: 'organization-project-rule-list',            component: () => import('@/views/ProjectRuleListView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/settings',          name: 'organization-project-settings',         component: () => import('@/views/ProjectSettingsView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/findings/:findingRef',    name: 'organization-project-finding-detail',   component: () => import('@/views/FindingDetailView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/assets/:assetRef',      name: 'organization-project-asset-detail',     component: () => import('@/views/AssetDetailView.vue') },
      { path: 'organizations/:orgSlug/projects/:projectRef/detections/:detectionId',  name: 'organization-project-detection-detail', component: () => import('@/views/DetectionDetailView.vue') },

      // ── Knowledge Base (/kb/...) ─────────────────────────────────
      // Hub pages — each groups the leaf routes below into tabs (same pattern as the
      // Administration hubs above). The leaf routes stay as their own routes so detail
      // pages and cross-links (e.g. ReferencesBlock.vue) keep working; the dropdown/
      // sidebar only link to the hubs.
      { path: 'kb/external-databases', name: 'kb-external-databases', component: () => import('@/views/kb/KbExternalDatabasesView.vue') },
      { path: 'kb/templates',          name: 'kb-templates',          component: () => import('@/views/kb/KbTemplatesView.vue') },
      { path: 'kb/resources',          name: 'kb-resources',          component: () => import('@/views/kb/KbResourcesView.vue') },
      { path: 'kb/testing',            name: 'kb-testing',            component: () => import('@/views/kb/KbTestingView.vue') },
      { path: 'kb/other',              name: 'kb-other',              component: () => import('@/views/kb/KbOtherView.vue') },

      { path: 'kb/finding-templates',     name: 'kb-finding-template-list',        component: () => import('@/views/kb/templates/KbFindingTemplateListView.vue') },
      { path: 'kb/finding-templates/:templateId', name: 'kb-finding-template-detail', component: () => import('@/views/kb/templates/KbFindingTemplateDetailView.vue') },
      { path: 'kb/email-templates',       name: 'kb-email-template-list',          component: () => import('@/views/kb/templates/KbEmailTemplateListView.vue') },
      { path: 'kb/email-templates/:templateId',   name: 'kb-email-template-detail',    component: () => import('@/views/kb/templates/KbEmailTemplateDetailView.vue') },
      { path: 'kb/report-templates',      name: 'kb-report-template-list',            component: () => import('@/views/ReportTemplateListView.vue') },
      { path: 'kb/report-templates/help', name: 'kb-report-template-help-detail',       component: () => import('@/views/ReportTemplateHelpDetailView.vue') },
      { path: 'kb/dashboard-templates',      name: 'kb-dashboard-template-list',        component: () => import('@/views/kb/templates/KbDashboardTemplateListView.vue') },
      { path: 'kb/dashboard-templates/:templateId',  name: 'kb-dashboard-template-detail',  component: () => import('@/views/kb/templates/KbDashboardTemplateDetailView.vue') },
      { path: 'kb/ssvc-methodologies',        name: 'kb-ssvc-methodology-list',        component: () => import('@/views/kb/other/KbSsvcMethodologyListView.vue') },
      { path: 'kb/ssvc-methodologies/:methodologyId',    name: 'kb-ssvc-methodology-detail',   component: () => import('@/views/kb/other/KbSsvcMethodologyDetailView.vue') },
      { path: 'kb/task-templates',        name: 'kb-task-template-list',           component: () => import('@/views/kb/templates/KbTaskTemplateListView.vue') },
      { path: 'kb/workflow-templates',    name: 'kb-workflow-template-list',       component: () => import('@/views/kb/templates/KbWorkflowTemplateListView.vue') },
      { path: 'kb/workflow-templates/:templateId', name: 'kb-workflow-template-detail', component: () => import('@/views/WorkflowTemplateEditorView.vue') },
      { path: 'kb/wordlists',             name: 'kb-wordlist-list',                component: () => import('@/views/kb/resources/KbWordlistListView.vue') },
      { path: 'kb/testing-guides',        name: 'kb-testing-guide-list',           component: () => import('@/views/kb/testing/KbTestingGuideListView.vue') },
      { path: 'kb/testing-guides/:guideId',    name: 'kb-testing-guide-detail',     component: () => import('@/views/kb/testing/KbTestingGuideDetailView.vue') },
      { path: 'kb/testing-procedures',    name: 'kb-testing-procedure-list',       component: () => import('@/views/kb/testing/KbTestingProcedureListView.vue') },
      { path: 'kb/testing-procedures/:procedureId',name: 'kb-testing-procedure-detail', component: () => import('@/views/kb/testing/KbTestingProcedureDetailView.vue') },
      { path: 'kb/cve',               name: 'kb-cve-list',               component: () => import('@/views/kb/external-databases/KbCveListView.vue') },
      { path: 'kb/cve/:cveId',           name: 'kb-cve-detail',        component: () => import('@/views/kb/external-databases/KbCveDetailView.vue') },
      { path: 'kb/cwe',               name: 'kb-cwe-list',               component: () => import('@/views/kb/external-databases/KbCweListView.vue') },
      { path: 'kb/capec',             name: 'kb-capec-list',             component: () => import('@/views/kb/external-databases/KbCapecListView.vue') },
      { path: 'kb/attack',            name: 'kb-attack-technique-list',            component: () => import('@/views/kb/external-databases/KbAttackListView.vue') },
      { path: 'kb/owasp',             name: 'kb-owasp-list',             component: () => import('@/views/kb/external-databases/KbOwaspListView.vue') },
      { path: 'kb/exploits',          name: 'kb-exploit-list',          component: () => import('@/views/kb/resources/KbExploitListView.vue') },
      { path: 'kb/exploits/:exploitId',      name: 'kb-exploit-detail',    component: () => import('@/views/kb/resources/KbExploitDetailView.vue') },
      { path: 'kb/cwe/:cweId',               name: 'kb-cwe-detail',              component: () => import('@/views/kb/external-databases/KbCweDetailView.vue') },
      { path: 'kb/capec/:capecId',             name: 'kb-capec-detail',            component: () => import('@/views/kb/external-databases/KbCapecDetailView.vue') },
      { path: 'kb/attack/techniques/:techniqueId', name: 'kb-attack-technique-detail', component: () => import('@/views/kb/external-databases/KbAttackTechniqueDetailView.vue') },
      { path: 'kb/owasp/:year/:owaspId',  name: 'kb-owasp-detail',            component: () => import('@/views/kb/external-databases/KbOwaspDetailView.vue') },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { public: true },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Set once the backend has answered any request successfully, so the reachability probe
// below only runs until it's confirmed — not on every single navigation.
let backendConfirmedReachable = false;

// Whether first-run setup is still pending. null = not asked yet. Once it is known to be done
// it never comes back (an administrator cannot be un-created), so it is asked at most until then.
let setupPending: boolean | null = null;

/** Called by the setup wizard once it has created the administrator. */
export function markSetupDone() {
  setupPending = false;
}

router.beforeEach(async (to) => {
  if (setupPending === null) {
    try {
      setupPending = (await setupApi.status()).needsSetup;
    } catch {
      // Backend unreachable: fall through to the normal guards, which handle that case.
    }
  }
  if (setupPending && to.name !== 'setup') return { name: 'setup' };
  if (setupPending === false && to.name === 'setup') return { name: 'login' };

  const auth = useAuthStore();
  if (!to.meta.public) {
    // Resolves expired-but-refreshable sessions before anything renders, and — critically —
    // clears a dead session immediately on first load instead of letting the authenticated
    // shell paint from stale localStorage until a later API call happens to 401.
    if (auth.accessToken && !auth.isAuthenticated) {
      try {
        await auth.ensureValidSession();
      } catch (err) {
        if (err instanceof BackendUnreachableError) {
          return { name: 'login', query: { next: to.fullPath, reason: 'network' } };
        }
        throw err;
      }
    }
    if (!auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } };

    // A locally-still-valid token means isAuthenticated is true above without ever having
    // made a network call — so on its own it can't tell a live backend apart from one
    // that's simply down. Probe once so we don't optimistically render the shell against
    // a dead API; keep re-probing on failure so the app recovers as soon as it's back up.
    if (!backendConfirmedReachable) {
      const reachable = await checkBackendReachable();
      if (!reachable) return { name: 'login', query: { next: to.fullPath, reason: 'network' } };
      backendConfirmedReachable = true;
    }
  }
  if (auth.isAuthenticated && !to.meta.public) {
    try {
      await loadOrganizationRefs();
    } catch {
      return { name: 'login', query: { next: to.fullPath, reason: 'network' } };
    }
    if (to.name === 'legacy-organization') {
      const legacy = String(to.params.legacyOrg);
      const rest = ([] as string[]).concat(to.params.rest ?? []).join('/');
      const slug = /^\d+$/.test(legacy) ? orgSlug(Number(legacy)) : legacy;
      return { path: `/organizations/${slug}${rest ? `/${rest}` : ''}`, query: to.query, hash: to.hash };
    }
    // Unknown here means it does not exist or is not ours. Ask again in case it was just created.
    if (to.params.orgSlug && orgIdFromSlug(to.params.orgSlug) === undefined && !auth.isClient) {
      await loadOrganizationRefs(true);
      if (orgIdFromSlug(to.params.orgSlug) === undefined) {
        return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } };
      }
    }
  }
  if (auth.isAuthenticated && to.params.projectRef) {
    try {
      await loadProjectRefs();
      const { orgSlug: slug, projectRef: ref } = to.params;
      if (projectIdFromRef(slug, ref) === undefined) await loadProjectRefs(true);
      if (projectIdFromRef(slug, ref) === undefined) {
        // a link with the numeric id, saved before projects were addressed by code
        const current = /^\d+$/.test(String(ref)) ? projectRef(String(ref)) : String(ref);
        if (current !== ref) return { name: to.name!, params: { ...to.params, projectRef: current }, query: to.query };
        return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } };
      }
    } catch {
      return { name: 'login', query: { next: to.fullPath, reason: 'network' } };
    }
  }
  const entityParam = to.params.findingRef ? 'findingRef' : to.params.assetRef ? 'assetRef' : null;
  if (auth.isAuthenticated && entityParam) {
    const kind = entityParam === 'findingRef' ? 'findings' : 'assets';
    let ref = String(to.params[entityParam]);
    // links saved before pages were addressed by code carry the numeric id
    // Only the segment as it was written in the old link: after the redirect to the code, a number is a code.
    const from = to.redirectedFrom?.path;
    if (/^\d+$/.test(ref) && from?.startsWith('/organization/') && from.split('/').pop() === ref) ref = byId(ref);
    try {
      const project = to.params.projectRef ? String(to.params.projectRef) : undefined;
      const canonical = await resolveRouteRef(kind, String(to.params.orgSlug), project, ref);
      if (canonical !== to.params[entityParam]) {
        return { name: to.name!, params: { ...to.params, [entityParam]: canonical }, query: to.query, hash: to.hash };
      }
    } catch (e) {
      const status = (e as { response?: { status?: number } })?.response?.status;
      // only a real "no such thing" is a 404; anything else is worth another try
      if (status !== 404 && to.name !== 'load-error-detail') return { name: 'load-error-detail', query: { next: to.fullPath } };
      return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } };
    }
  }
  if (auth.isAuthenticated && auth.isClient) {
    await auth.loadClientOrgId();
    const clientOrgId = auth.clientOrgId;
    // A client account with no organization assigned (misconfigured, or its sole org was
    // later removed) has nothing to land on — log them out with a clear reason rather than
    // leaving them stuck on a 403'd page.
    if (!clientOrgId) {
      await auth.logout();
      return { name: 'login', query: { reason: 'no-org' } };
    }
    const clientHome = { name: 'organization-detail', params: { orgSlug: orgSlug(clientOrgId) } };
    const name = String(to.name);

    if (to.meta.adminOnly || ADMIN_ROUTES.has(name) || name === 'dashboard' || name === 'dashboard-presentation-list' || name === 'dashboard-presentation-play' || KB_STAFF_ONLY_ROUTES.has(name) || CLIENT_ORG_BLOCKED_ROUTES.has(name)) {
      return clientHome;
    }
    // A client only has their own organization loaded, so any other slug resolves to nothing.
    if (to.params.orgSlug && orgIdFromSlug(to.params.orgSlug) !== clientOrgId) {
      return clientHome;
    }
    // routes inside one project (the organization's project list shares the prefix but has no project)
    if (name.startsWith('organization-project-') && to.params.projectRef && !CLIENT_PROJECT_ALLOWED_ROUTES.has(name)) {
      return { name: 'organization-project-finding-list', params: to.params };
    }
    return;
  }
  if (to.meta.adminOnly && auth.isAuthenticated && !auth.isAdmin) {
    return { name: 'dashboard' };
  }
  // Org-level Findings/Assets require org-scoped role for operators
  if (to.meta.requiresOrgAccess && auth.isAuthenticated && !auth.isAdmin) {
    const orgId = orgIdFromSlug(to.params.orgSlug);
    if (orgId) {
      try {
        const { organizationsApi } = await import('@/api/organizations');
        const res = await organizationsApi.myRole(orgId);
        if (!res.role) return { name: 'organization-detail', params: { orgSlug: to.params.orgSlug } };
      } catch {
        return { name: 'dashboard' };
      }
    }
  }
});

router.beforeResolve(async (to) => {
  // Ready before any view mounts, so plugin asset types show like built-in ones.
  if (!to.meta.public && useAuthStore().isAuthenticated) await loadAssetTypes();
});

// A deploy replaces every hashed asset filename and removes the old ones. A tab left open
// across a deploy keeps running the *old* index bundle; the first time it lazy-loads a route
// it hasn't visited yet in that session, the browser requests the old build's now-404 chunk
// file and the dynamic import() rejects. vue-router surfaces that as a silent failed
// navigation — the app just sits there until the user manually reloads (the long-reported
// "a veces se cuelga, no carga los enlaces" symptom). Forcing a real navigation re-fetches the
// current index.html, which references the new build's correct chunk map, fixing it in place.
// sessionStorage-gated per target path so a genuinely broken deploy (chunk 404s even on a
// fresh load) fails once instead of reload-looping forever.
const CHUNK_LOAD_ERROR = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i;
const CHUNK_RELOAD_KEY = 'ares:chunk-reload-path';

router.onError((error, to) => {
  if (!CHUNK_LOAD_ERROR.test(error.message)) return;
  if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === to.fullPath) return;
  sessionStorage.setItem(CHUNK_RELOAD_KEY, to.fullPath);
  window.location.href = to.fullPath;
});

// Vite's own modulepreload (eagerly preloaded chunks for links in view, not just a router
// navigation) fails the same way but never reaches router.onError — it's a window-level event.
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === 'preload') return;
  sessionStorage.setItem(CHUNK_RELOAD_KEY, 'preload');
  window.location.reload();
});
