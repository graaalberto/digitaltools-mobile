import * as Device from 'expo-device';
import { apiRequest } from '@/services/api';
import { clearAccessToken, setAccessToken } from '@/services/storage';
import type { LoginResponse, MeResponse, MobileSessionInfo } from '@/types';

function getDeviceLabel(): string {
  const model = Device.modelName || Device.deviceName || 'Dispositivo móvel';
  const os = Device.osName || 'Mobile';
  return `${model} · ${os}`.slice(0, 80);
}

export async function loginMobile(identifier: string, password: string): Promise<LoginResponse> {
  const data = await apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    skipAuth: true,
    headers: {
      'X-Client-Type': 'mobile',
    },
    body: {
      identifier: identifier.trim(),
      password,
      deviceName: getDeviceLabel(),
    },
  });

  if (!data.accessToken) {
    throw new Error('O servidor não devolveu o token de sessão mobile. Atualize o backend e tente novamente.');
  }

  await setAccessToken(data.accessToken);
  return data;
}

export async function fetchMe(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/api/auth/me');
}

export async function logoutMobile(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', {
      method: 'POST',
      suppressSessionInvalidation: true,
    });
  } finally {
    await clearAccessToken();
  }
}

export async function logoutAllDevices(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout-all', {
      method: 'POST',
      suppressSessionInvalidation: true,
    });
  } finally {
    await clearAccessToken();
  }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/api/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}

export async function fetchSessions(): Promise<{ sessions: MobileSessionInfo[] }> {
  return apiRequest<{ sessions: MobileSessionInfo[] }>('/api/auth/sessions');
}

export async function revokeSession(sessionId: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/auth/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
}
