import { resolveOrgSlug } from '@/api/org-refs';
import { apiClient } from './client';

export interface OrganizationContact {
  id: number;
  organizationId: number;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string | null;
}

export const organizationContactsApi = {
  async list(orgId: number): Promise<OrganizationContact[]> {
    return apiClient.get<OrganizationContact[]>(`/organizations/${await resolveOrgSlug(orgId)}/contacts`).then((r) => r.data);
  },
  async create(orgId: number, body: { name: string; email: string }): Promise<OrganizationContact> {
    return apiClient.post<OrganizationContact>(`/organizations/${await resolveOrgSlug(orgId)}/contacts`, body).then((r) => r.data);
  },
  async update(orgId: number, id: number, body: { name: string; email: string }): Promise<OrganizationContact> {
    return apiClient.patch<OrganizationContact>(`/organizations/${await resolveOrgSlug(orgId)}/contacts/${id}`, body).then((r) => r.data);
  },
  async delete(orgId: number, id: number): Promise<void> {
    return apiClient.delete<void>(`/organizations/${await resolveOrgSlug(orgId)}/contacts/${id}`).then(() => {});
  },
};
