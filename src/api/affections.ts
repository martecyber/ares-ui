import { scopedBody } from './scope-params';
import { entityPath, entityRef } from './entity-refs';
import { apiClient } from './client';
import type { Finding } from './findings';
import type { PagedResponse } from './organizations';

export interface AffectStatusHistoryItem {
  id: number;
  fromStatus: string | null;
  toStatus: string;
  changedBy: number | null;
  changedByName: string | null;
  note: string | null;
  changedAt: string;
}

export const affectionsApi = {
  async update(id: number, body: { title?: string | null; description?: string | null }) {
    return apiClient.patch<Finding>(`${await entityPath('affections', id)}`, body).then((r) => r.data);
  },
  /** Hard-deletes the affection from its finding (not a resolve/close) — MSSP_ADMIN only. */
  async delete(id: number) {
    return apiClient.delete(`${await entityPath('affections', id)}`).then(() => undefined);
  },
  async addDetectedAt(id: number, assetId: number) {
    return apiClient.post<Finding>(`${await entityPath('affections', id)}/detected-at/${await entityRef('assets', assetId)}`).then((r) => r.data);
  },
  async removeDetectedAt(id: number, assetId: number) {
    return apiClient.delete<Finding>(`${await entityPath('affections', id)}/detected-at/${await entityRef('assets', assetId)}`).then((r) => r.data);
  },
  async addAffects(id: number, assetId: number) {
    return apiClient.post<Finding>(`${await entityPath('affections', id)}/affects/${await entityRef('assets', assetId)}`).then((r) => r.data);
  },
  async removeAffects(id: number, assetId: number) {
    return apiClient.delete<Finding>(`${await entityPath('affections', id)}/affects/${await entityRef('assets', assetId)}`).then((r) => r.data);
  },
  async updateAffectStatus(id: number, assetId: number, status: string, note?: string) {
    return apiClient.patch<Finding>(`${await entityPath('affections', id)}/affects/${await entityRef('assets', assetId)}/status`, { status, note }).then((r) => r.data);
  },
  /** Newest first, paginated (default 20/page) — an (affection, asset) pair with a long retest
   *  history can otherwise accumulate an unbounded number of status-change rows. */
  async getAffectHistory(id: number, assetId: number, page = 0, size = 10) {
    return apiClient
      .get<PagedResponse<AffectStatusHistoryItem>>(`${await entityPath('affections', id)}/affects/${await entityRef('assets', assetId)}/history`, { params: { page, size } })
      .then((r) => r.data);
  },
  async addDetection(id: number, detectionId: number) {
    return apiClient.post<import('./findings').Finding>(`${await entityPath('affections', id)}/detections/${detectionId}`).then((r) => r.data);
  },
  /**
   * Replaces the full list of affects assets linked to a specific detected_at
   * within the affection. Pass an empty array to clear.
   */
  async setAffectsForDetected(id: number, detectedAssetId: number, assetIds: number[]) {
    return apiClient
      .put<Finding>(`${await entityPath('affections', id)}/detected-at/${await entityRef('assets', detectedAssetId)}/affects`, await scopedBody({ assetIds }))
      .then((r) => r.data);
  },
};
