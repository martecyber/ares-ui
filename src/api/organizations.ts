import { invalidateOrgLogo } from './org-logos';
import { rememberOrganization, resolveOrgSlug } from '@/api/org-refs';
import { apiClient } from './client';

export interface SlaSettings {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

export interface Organization {
  id: number;
  name: string;
  slug: string;
  status: string;
  settings: string | null;
  hasLogo: boolean;
  sla: SlaSettings;
  createdAt: string;
  updatedAt: string | null;
}

export interface OrgDashboard {
  stats: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    dueIn7Days: number;
    slaPassed: number;
  };
  activeProjects: Array<{
    id: number;
    name: string;
    code: string | null;
    status: string;
    startDate: string | null;
    endDate: string | null;
  }>;
  urgentFindings: Array<{
    id: number;
    code: string | null;
    title: string;
    severity: string;
    statusName: string;
    projectId: number;
    slaDeadline: string | null;
  }>;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface CreateOrganizationRequest {
  name: string;
  slug: string;
  settings?: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  status?: string;
  settings?: string;
  sla?: Partial<SlaSettings>;
}

export const organizationsApi = {
  list(params: { status?: string; page?: number; size?: number; operatorView?: boolean } = {}) {
    return apiClient.get<PagedResponse<Organization>>('/organizations', { params }).then((r) => r.data);
  },
  async get(id: number) {
    return apiClient.get<Organization>(`/organizations/${await resolveOrgSlug(id)}`).then((r) => r.data);
  },
  async dashboard(id: number) {
    return apiClient.get<OrgDashboard>(`/organizations/${await resolveOrgSlug(id)}/dashboard`).then((r) => r.data);
  },
  async myRole(id: number): Promise<{ role: string }> {
    return apiClient.get(`/organizations/${await resolveOrgSlug(id)}/my-role`).then((r) => r.data);
  },
  async listOperators(id: number): Promise<{ userId: number; roleId: number; roleCode: string; roleName: string; email: string; displayName: string }[]> {
    return apiClient.get(`/organizations/${await resolveOrgSlug(id)}/operators`).then((r) => r.data);
  },
  async addOperator(id: number, userId: number, roleCode = 'MSSP_OPERATOR'): Promise<void> {
    return apiClient.post(`/organizations/${await resolveOrgSlug(id)}/operators`, { userId, roleCode }).then((r) => r.data);
  },
  async removeOperator(id: number, userId: number, roleCode = 'MSSP_OPERATOR'): Promise<void> {
    return apiClient.delete(`/organizations/${await resolveOrgSlug(id)}/operators/${userId}`, { params: { roleCode } }).then((r) => r.data);
  },
  create(body: CreateOrganizationRequest) {
    return apiClient.post<Organization>('/organizations', body).then((r) => {
      rememberOrganization(r.data);
      return r.data;
    });
  },
  async update(id: number, body: UpdateOrganizationRequest) {
    return apiClient.patch<Organization>(`/organizations/${await resolveOrgSlug(id)}`, body).then((r) => r.data);
  },
  async archive(id: number) {
    return apiClient.delete<void>(`/organizations/${await resolveOrgSlug(id)}`).then((r) => r.data);
  },
  /** Irreversible hard delete of the org and everything under it; `confirmName` must equal its name. */
  async deletePermanently(id: number, confirmName: string) {
    return apiClient.delete<void>(`/organizations/${await resolveOrgSlug(id)}/permanent`, { params: { confirmName } }).then((r) => r.data);
  },
  async uploadLogo(id: number, file: File) {
    const form = new FormData();
    form.append('file', file);
    return apiClient.post<void>(`/organizations/${await resolveOrgSlug(id)}/logo`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => {
      invalidateOrgLogo(id);
      return r.data;
    });
  },
  async deleteLogo(id: number) {
    return apiClient.delete<void>(`/organizations/${await resolveOrgSlug(id)}/logo`).then((r) => {
      invalidateOrgLogo(id);
      return r.data;
    });
  },
};
