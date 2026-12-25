import { apiRequest } from '@/services/api';
import type { SupportInfoResponse } from '@/types';

export async function fetchSupportInfo(): Promise<SupportInfoResponse> {
  return apiRequest<SupportInfoResponse>('/api/support-info');
}
