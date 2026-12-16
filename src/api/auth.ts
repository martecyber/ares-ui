import { apiClient } from './client';
import type { AuthUser } from '@/stores/auth';

export interface LoginResponse { accessToken: string; refreshToken: string; user: AuthUser }

export const authApi = {
  login(email: string, password: string, totp?: string) {
    return apiClient.post<LoginResponse>('/auth/login', { email, password, totp }).then((r) => r.data);
  },
  logout(refreshToken: string) {
    return apiClient.post('/auth/logout', { refreshToken }).then(() => {});
  },
};
