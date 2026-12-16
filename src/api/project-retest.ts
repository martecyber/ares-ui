import { scopedBody } from './scope-params';
import { entityCode } from './entity-refs';
import { projectPath } from './project-refs';
import { apiClient } from './client';
import type { PagedResponse } from './organizations';
import type { Finding } from './findings';

export interface ProjectRetestFinding {
  linkId: number;
  linkedAt: string;
  linkedByName: string | null;
  originProjectId: number;
  originProjectName: string | null;
  originProjectCode: string | null;
  finding: Finding;
}

export const projectRetestApi = {
  async list(projectId: number) {
    return apiClient
      .get<ProjectRetestFinding[]>(`${await projectPath(projectId)}/retest/findings`)
      .then((r) => r.data);
  },
  async searchCandidates(projectId: number, params: { severity?: string; page?: number; size?: number } = {}) {
    return apiClient
      .get<PagedResponse<Finding>>(`${await projectPath(projectId)}/retest/candidates`, { params })
      .then((r) => r.data);
  },
  async link(projectId: number, findingIds: number[]) {
    return apiClient
      .post<void>(`${await projectPath(projectId)}/retest/findings`, await scopedBody({ findingIds }))
      .then((r) => r.data);
  },
  async unlink(projectId: number, findingId: number) {
    return apiClient
      .delete<void>(`${await projectPath(projectId)}/retest/findings/${await entityCode('findings', findingId)}`)
      .then((r) => r.data);
  },
};
