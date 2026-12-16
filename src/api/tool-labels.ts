import { apiClient } from './client';

export const toolLabelsApi = {
  integrationTypes() {
    return apiClient.get<{ type: string; label: string; icon: string | null; iconLight: string | null }[]>('/integrations/types').then((r) => r.data);
  },
  bugHuntingPlatforms() {
    return apiClient.get<{ id: string; label: string }[]>('/bug-hunting/platforms').then((r) => r.data);
  },
};
