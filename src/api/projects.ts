import { scoped, scopedBody } from './scope-params';
import { entityRef } from './entity-refs';
import { projectPath, rememberProject } from './project-refs';
import { apiClient } from './client';
import type { PagedResponse } from './organizations';

export type ProjectStatus = 'scheduled' | 'active' | 'past_due' | 'completed';

export interface ScopeEntryMatch {
  id: number;
  kind: string;
  value: string;
  inScope: boolean;
}

export interface ScopePropagationSource {
  assetId: number;
  identifier: string;
  type: string;
  relationshipType: string;
  direction: 'forward' | 'reverse';
  status: string;
  override: boolean;
  directMatches: ScopeEntryMatch[];
}

export interface ScopeExplain {
  status: string;
  override: boolean;
  directMatches: ScopeEntryMatch[];
  propagationSources: ScopePropagationSource[];
}

export interface Project {
  id: number;
  organizationId: number;
  organizationName: string;
  name: string;
  code: string | null;
  typeId: number | null;
  typeName: string | null;
  typeCode: string | null;
  /** Code of the parent type; null for root project types. */
  supertypeCode?: string | null;
  /** Computed by backend: scheduled | active | past_due | completed */
  status: ProjectStatus;
  /** ISO date: "YYYY-MM-DD" */
  startDate: string | null;
  /** ISO date: "YYYY-MM-DD" */
  endDate: string | null;
  completedAt: string | null;
  ownerUserId: number | null;
  scopeEntries: ScopeEntry[];
  members: ProjectMember[];
  createdAt: string;
  updatedAt: string | null;
  /** Iteration cadence for MONITOR projects: weekly|biweekly|monthly|quarterly|semiannual|annual */
  iterationCadence?: string | null;
  /** When true, MONITOR iterations advance automatically with the calendar; when false
   *  (default), advancing to a new iteration requires manual approval. */
  autoAdvanceIterations?: boolean;
  /** When true, CLIENT_USER/CLIENT_ADMIN accounts can view this project's Detections
   *  read-only. Off by default. */
  clientsCanViewDetections?: boolean;
}

export interface ScopeEntry {
  id: number;
  projectId: number;
  kind: string;
  value: string;
  notes: string | null;
  metadata: string | null;
  inScope: boolean;
  /** 'manual' or platform name for imported entries (e.g. 'bugcrowd'). */
  source: string;
  /** External ID on the originating platform; null for manual entries. */
  externalId: string | null;
  /** Ares-side: when this record was first created in Ares. */
  createdAt: string;
  /** Ares-side: when this record was last modified in Ares. Null for synced entries that haven't changed. */
  updatedAt: string | null;
  /** Platform-side: when the scope target was created on the originating platform. Null for manual entries. */
  platformCreatedAt: string | null;
  /** Platform-side: when the scope target was last updated on the originating platform. Null for manual entries. */
  platformUpdatedAt: string | null;
}

export interface ProjectMember {
  userId: number;
  userEmail: string;
  userDisplayName: string;
  role: string;
  addedAt: string;
}

export interface CreateProjectRequest {
  organizationId: number;
  name: string;
  typeId?: number;
  code?: string;
  startDate?: string;
  endDate?: string;
  ownerUserId?: number;
  iterationCadence?: string | null;
  autoAdvanceIterations?: boolean;
}

export interface UpdateProjectRequest {
  name?: string;
  typeId?: number;
  startDate?: string;
  endDate?: string;
  ownerUserId?: number;
  iterationCadence?: string | null;
  autoAdvanceIterations?: boolean | null;
  clientsCanViewDetections?: boolean | null;
}

export const SCOPE_KINDS = [
  { label: 'Domain',          value: 'domain'         },
  { label: 'Domain Wildcard', value: 'domain_wildcard' },
  { label: 'URL',             value: 'url'            },
  { label: 'URL Wildcard',    value: 'url_wildcard'   },
  { label: 'IP',              value: 'ip'             },
  { label: 'IP Wildcard',     value: 'ip_wildcard'    },
  { label: 'CIDR',            value: 'cidr'           },
  { label: 'Android App',     value: 'android_app'    },
  { label: 'iOS App',         value: 'ios_app'        },
  { label: 'Windows App',     value: 'windows_app'    },
  { label: 'Hardware',        value: 'hardware'       },
  { label: 'Email',           value: 'email'          },
  { label: 'Email Domain',    value: 'email_domain'   },
  { label: 'System',          value: 'system'         },
  { label: 'Directory',       value: 'directory'      },
  { label: 'Git Repository',  value: 'repository'     },
  { label: 'Container Image', value: 'container_image' },
  { label: 'Other',           value: 'other'          },
];

export const SCOPE_KIND_META: Record<string, { label: string; color: string }> = {
  domain:          { label: 'Domain',   color: '#2563EB' }, // blue-600
  domain_wildcard: { label: '*.Domain', color: '#4F46E5' }, // indigo-600
  url:             { label: 'URL',      color: '#16A34A' }, // green-600
  url_wildcard:    { label: 'URL/*',    color: '#0D9488' }, // teal-600
  ip:              { label: 'IP',       color: '#D97706' }, // amber-600
  ip_wildcard:     { label: 'IP.*',     color: '#EA580C' }, // orange-600
  cidr:            { label: 'CIDR',     color: '#DC2626' }, // red-600
  android_app:     { label: 'Android',  color: '#15803D' }, // green-700
  ios_app:         { label: 'iOS',      color: '#0369A1' }, // sky-700
  windows_app:     { label: 'Windows',  color: '#0078D4' }, // Windows blue
  hardware:        { label: 'Hardware', color: '#7C3AED' }, // violet-600
  text_contains:   { label: 'Text',     color: '#9333EA' }, // purple-600
  email:           { label: 'Email',    color: '#DB2777' }, // pink-600
  email_domain:    { label: '@Domain',  color: '#BE185D' }, // pink-700
  system:          { label: 'System',   color: '#B45309' }, // amber-700
  directory:       { label: 'Directory', color: '#92400E' }, // amber-800
  repository:      { label: 'Repo',     color: '#334155' }, // slate-700
  container_image: { label: 'Image',    color: '#0E7490' }, // cyan-700
  other:           { label: 'Other',    color: '#4B5563' }, // gray-600
};

export const STATUS_OPTIONS: { label: string; value: ProjectStatus }[] = [
  { label: 'Scheduled', value: 'scheduled' },
  { label: 'Active',    value: 'active' },
  { label: 'Past Due',  value: 'past_due' },
  { label: 'Completed', value: 'completed' },
];

export function statusSeverity(status: ProjectStatus | string): 'info' | 'success' | 'danger' | 'secondary' | 'warn' {
  switch (status) {
    case 'scheduled': return 'info';
    case 'active':    return 'success';
    case 'past_due':  return 'danger';
    case 'completed': return 'secondary';
    default:          return 'secondary';
  }
}

/** Returns true for BH master type and all platform subtypes (BH_BC, BH_YWH, etc.). */
export function isBugHunting(typeCode: string | null | undefined): boolean {
  if (!typeCode) return false;
  return typeCode === 'BH' || typeCode.startsWith('BH_');
}

/** Returns true for MONITOR master type and any user-defined subtypes of it. */
export function isMonitoring(typeCode: string | null | undefined, supertypeCode?: string | null): boolean {
  if (!typeCode) return false;
  return typeCode === 'MONITOR' || typeCode.startsWith('MONITOR_') || supertypeCode === 'MONITOR';
}

/** Returns true for ASSESS master type and any user-defined subtypes of it. */
export function isAssessment(typeCode: string | null | undefined, supertypeCode?: string | null): boolean {
  if (!typeCode) return false;
  return typeCode === 'ASSESS' || typeCode.startsWith('ASSESS_') || supertypeCode === 'ASSESS';
}

/** Returns true for RETEST master type and any user-defined subtypes of it — all behave like the root. */
export function isRetest(typeCode: string | null | undefined, supertypeCode?: string | null): boolean {
  if (!typeCode) return false;
  return typeCode === 'RETEST' || typeCode.startsWith('RETEST_') || supertypeCode === 'RETEST';
}

export const ITERATION_CADENCES = [
  { label: 'Weekly',      value: 'weekly'     },
  { label: 'Bi-Weekly',   value: 'biweekly'   },
  { label: 'Monthly',     value: 'monthly'    },
  { label: 'Quarterly',   value: 'quarterly'  },
  { label: 'Semi-Annual', value: 'semiannual' },
  { label: 'Annual',      value: 'annual'     },
] as const;

export type IterationCadence = typeof ITERATION_CADENCES[number]['value'];

export interface MonitorStats {
  byStatus: Record<string, number>;
  outOfSla: number;
  currentIterationLabel: string | null;
  /** Non-null only when it differs from currentIterationLabel — a new period has started
   *  but the manual approval jump hasn't happened yet. */
  pendingIterationLabel: string | null;
  awaitingApproval: boolean;
  autoAdvanceIterations: boolean;
  byIteration: Array<{ label: string; startDate: string | null; endDate: string | null; reported: number; resolved: number; openAtEnd: number }>;
  /** Detections that entered each area during an iteration — a detection can count in more than
   *  one column if it transitioned through multiple areas within the same iteration (e.g.
   *  opened then closed in the same period counts for both). */
  detectionsByIteration: Array<{ label: string; startDate: string | null; endDate: string | null; opened: number; escalated: number; closed: number }>;
}

export interface ProjectIterationDto {
  label: string;
  plannedStart: string;
  plannedEnd: string;
  actualStart: string | null;
  actualEnd: string | null;
  effectiveEnd: string;
  approvedAt: string | null;
  /** closed | active | extended | future */
  status: 'closed' | 'active' | 'extended' | 'future';
}

export function statusLabel(status: ProjectStatus | string): string {
  switch (status) {
    case 'scheduled': return 'Scheduled';
    case 'active':    return 'Active';
    case 'past_due':  return 'Past Due';
    case 'completed': return 'Completed';
    default:          return status;
  }
}

export const projectsApi = {
  schedule(start: string, end: string) {
    return apiClient.get<Project[]>('/projects/schedule', { params: { start, end } }).then((r) => r.data);
  },
  async previewCode(organizationId: number, typeId?: number) {
    return apiClient.get<{ code: string }>('/projects/preview-code', { params: await scoped({ organizationId, typeId }) })
      .then((r) => r.data.code);
  },
  async list(params: { organizationId?: number; status?: ProjectStatus | string; page?: number; size?: number } = {}) {
    return apiClient.get<PagedResponse<Project>>('/projects', { params: await scoped(params) }).then((r) => {
      r.data.items.forEach(rememberProject);
      return r.data;
    });
  },
  async get(id: number) {
    return apiClient.get<Project>(`${await projectPath(id)}`).then((r) => r.data);
  },
  async create(body: CreateProjectRequest) {
    return apiClient.post<Project>('/projects', await scopedBody(body)).then((r) => {
      rememberProject(r.data);
      return r.data;
    });
  },
  async update(id: number, body: UpdateProjectRequest) {
    return apiClient.patch<Project>(`${await projectPath(id)}`, body).then((r) => r.data);
  },
  async complete(id: number) {
    return apiClient.post<Project>(`${await projectPath(id)}/complete`).then((r) => r.data);
  },
  async reopen(id: number) {
    return apiClient.post<Project>(`${await projectPath(id)}/reopen`).then((r) => r.data);
  },
  async delete(id: number) {
    return apiClient.delete<void>(`${await projectPath(id)}`).then((r) => r.data);
  },
  async addScope(id: number, body: { kind: string; value: string; notes?: string; metadata?: string; inScope?: boolean }) {
    return apiClient.post<ScopeEntry[]>(`${await projectPath(id)}/scope`, body).then((r) => r.data);
  },
  async removeScope(id: number, entryId: number) {
    return apiClient.delete<void>(`${await projectPath(id)}/scope/${entryId}`).then((r) => r.data);
  },
  async deriveAssets(id: number) {
    return apiClient.post<{ derived: number; skipped: number }>(`${await projectPath(id)}/scope/derive`).then((r) => r.data);
  },
  async classifyScope(id: number) {
    return apiClient.post<{ scheduled: boolean }>(`${await projectPath(id)}/classify-scope`).then((r) => r.data);
  },
  async classifyScopeStatus(id: number) {
    return apiClient.get<{ running: boolean }>(`${await projectPath(id)}/classify-scope/status`).then((r) => r.data);
  },
  async getScopeStatuses(id: number) {
    return apiClient.get<Record<string, { status: string; override: boolean }>>(`${await projectPath(id)}/scope-status`).then((r) => r.data);
  },
  async setScopeOverride(id: number, assetId: number, status: string) {
    return apiClient.patch<{ status: string; override: boolean }>(`${await projectPath(id)}/scope-status/${await entityRef('assets', assetId)}`, { status }).then((r) => r.data);
  },
  async clearScopeOverride(id: number, assetId: number) {
    return apiClient.delete<void>(`${await projectPath(id)}/scope-status/${await entityRef('assets', assetId)}/override`).then((r) => r.data);
  },
  async explainScope(id: number, assetId: number) {
    return apiClient.get<ScopeExplain>(`${await projectPath(id)}/assets/${await entityRef('assets', assetId)}/scope-explain`).then((r) => r.data);
  },
  async myRole(id: number): Promise<'admin' | 'lead' | 'operator' | null> {
    return apiClient.get<{ role: string }>(`${await projectPath(id)}/my-role`)
      .then((r) => (r.data.role || null) as 'admin' | 'lead' | 'operator' | null);
  },
  async addMember(id: number, body: { userId: number; role?: string }) {
    return apiClient.post<ProjectMember>(`${await projectPath(id)}/members`, body).then((r) => r.data);
  },
  async removeMember(id: number, userId: number, role: string) {
    return apiClient.delete<void>(`${await projectPath(id)}/members/${userId}`, { params: { role } }).then((r) => r.data);
  },
  async listAssets(id: number) {
    return apiClient.get<number[]>(`${await projectPath(id)}/assets`).then((r) => r.data);
  },
  async addAsset(id: number, assetId: number) {
    return apiClient.post<void>(`${await projectPath(id)}/assets/${await entityRef('assets', assetId)}`).then((r) => r.data);
  },
  async removeAsset(id: number, assetId: number) {
    return apiClient.delete<void>(`${await projectPath(id)}/assets/${await entityRef('assets', assetId)}`).then((r) => r.data);
  },
  /** Hides a relationship from this project's graph — the relationship itself (org-wide)
   *  is untouched; use assetsApi.removeRelationship for a permanent org-level delete. */
  async hideRelationship(id: number, fromAssetId: number, toAssetId: number, linkType: string) {
    return apiClient
      .delete<void>(`${await projectPath(id)}/relationships`, { params: await scoped({ fromAssetId, toAssetId, linkType }) })
      .then((r) => r.data);
  },
  async addAssetManually(id: number, type: string, identifier: string, metadata?: Record<string, unknown>, hostSubtype?: string,
                   hostnames?: string[], displayName?: string): Promise<{ id: number; code: string; type: string; identifier: string; created: boolean }> {
    return apiClient.post(`${await projectPath(id)}/assets/manual`, { type, identifier, metadata, hostSubtype, hostnames, displayName }).then((r) => r.data);
  },
  async monitorStats(id: number) {
    return apiClient.get<MonitorStats>(`${await projectPath(id)}/monitor-stats`).then((r) => r.data);
  },
  async approveIteration(id: number) {
    return apiClient.post<Project>(`${await projectPath(id)}/approve-iteration`).then(() => projectsApi.monitorStats(id));
  },
  async listIterations(id: number) {
    return apiClient.get<ProjectIterationDto[]>(`${await projectPath(id)}/iterations`).then((r) => r.data);
  },
  async updateIteration(id: number, label: string, body: { actualStart?: string; actualEnd?: string }) {
    return apiClient.patch<ProjectIterationDto>(`${await projectPath(id)}/iterations/${encodeURIComponent(label)}`, body).then((r) => r.data);
  },
};
