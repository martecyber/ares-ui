import { apiClient } from './client';
import type { LoginResponse } from './auth';

export interface SetupStatus {
  needsSetup: boolean;
  suggestedTimezone: string;
  /** Derived from the current request; '' once setup is done. */
  suggestedPublicUrl: string;
  /** Deployment problems the wizard cannot fix; informational. */
  warnings: string[];
}

export interface SetupPayload {
  bootstrapToken: string;
  admin: { email: string; displayName: string; password: string };
  timezone: string;
  /** Blank leaves the public URL unset. */
  publicUrl: string;
  /** Optional first customer organization. */
  organization?: { name: string; slug: string };
}

export const setupApi = {
  status() {
    return apiClient.get<SetupStatus>('/setup/status').then((r) => r.data);
  },
  verify(bootstrapToken: string) {
    return apiClient.post('/setup/verify', { bootstrapToken }).then(() => {});
  },
  complete(payload: SetupPayload) {
    return apiClient.post<LoginResponse>('/setup/complete', payload).then((r) => r.data);
  },
};
