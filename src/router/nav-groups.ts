// Route-name groupings shared between AppShell.vue's sidebar/topbar rendering and the
// router guard — the guard needs KB_STAFF_ONLY_ROUTES too, to keep CLIENT_USER accounts
// out of the internal Knowledge Base (they're only allowed into its External Databases hub).
export const ADMIN_ROUTES = new Set(['admin-access', 'admin-settings', 'admin-integrations', 'admin-agents', 'organization-list', 'organization-new', 'user-list', 'project-type-list', 'role-list', 'permission-list', 'finding-field-type-list', 'report-field-type-list', 'tool-integration-list', 'vdp-integration-list', 'messaging-integration-list', 'agent-list', 'agent-pool-list', 'agent-pool-timeline-detail', 'agent-new', 'holiday-calendar-list', 'workflow-list', 'workflow-detail', 'configuration-settings', 'third-party-entry-list']);

// Every Knowledge Base route (hubs + leaves), including its External Databases hub — used
// for sidebarMode/kbActive highlighting. See KB_STAFF_ONLY_ROUTES below for the subset the
// router guard actually blocks CLIENT_USER accounts from.
export const KB_ROUTES = new Set(['kb-email-template-list', 'kb-email-template-detail', 'kb-dashboard-template-list', 'kb-dashboard-template-detail', 'kb-external-databases', 'kb-templates', 'kb-resources', 'kb-testing', 'kb-other', 'kb-finding-template-list', 'kb-finding-template-detail', 'kb-ssvc-methodology-list', 'kb-ssvc-methodology-detail', 'kb-task-template-list', 'kb-workflow-template-list', 'kb-workflow-template-detail', 'kb-report-template-list', 'kb-report-template-help-detail', 'kb-wordlist-list', 'kb-testing-guide-list', 'kb-testing-guide-detail', 'kb-testing-procedure-list', 'kb-testing-procedure-detail', 'kb-exploit-list', 'kb-exploit-detail', 'kb-cve-list', 'kb-cve-detail', 'kb-cwe-list', 'kb-cwe-detail', 'kb-capec-list', 'kb-capec-detail', 'kb-attack-technique-list', 'kb-attack-technique-detail', 'kb-owasp-list', 'kb-owasp-detail']);

// The KB routes that stay internal-only — CLIENT_USER accounts are redirected home if they
// try to reach any of these (see router/index.ts's beforeEach guard). Everything in
// KB_ROUTES but not here (the External Databases hub and its CVE/CWE/CAPEC/ATT&CK/OWASP
// children) stays reachable by clients, same as before this area became a KB submenu.
export const KB_STAFF_ONLY_ROUTES = new Set(['kb-email-template-list', 'kb-email-template-detail', 'kb-dashboard-template-list', 'kb-dashboard-template-detail', 'kb-templates', 'kb-resources', 'kb-testing', 'kb-other', 'kb-finding-template-list', 'kb-finding-template-detail', 'kb-ssvc-methodology-list', 'kb-ssvc-methodology-detail', 'kb-task-template-list', 'kb-workflow-template-list', 'kb-workflow-template-detail', 'kb-report-template-list', 'kb-report-template-help-detail', 'kb-wordlist-list', 'kb-testing-guide-list', 'kb-testing-guide-detail', 'kb-testing-procedure-list', 'kb-testing-procedure-detail', 'kb-exploit-list', 'kb-exploit-detail']);
