import { ApiError, apiRequest } from '@/services/api';
import type {
  ClientPayment,
  ClientSubscription,
  ClientTool,
  MeOverviewResponse,
  ProductionInput,
  ProductionHistoryItem,
  ProductionResult,
  ShiftCalendarData,
  ShiftInput,
  ShiftResult,
  ToolAccessResponse,
} from '@/types';

export async function fetchOverview(): Promise<MeOverviewResponse> {
  return apiRequest<MeOverviewResponse>('/api/me/overview');
}

export async function fetchMyTools(): Promise<{ tools: ClientTool[]; serverTime: string }> {
  return apiRequest<{ tools: ClientTool[]; serverTime: string }>('/api/my-tools');
}

export async function fetchMySubscriptions(): Promise<{ subscriptions: ClientSubscription[]; serverTime: string }> {
  return apiRequest<{ subscriptions: ClientSubscription[]; serverTime: string }>('/api/my-subscriptions');
}

export async function fetchMyPayments(): Promise<{ payments: ClientPayment[]; serverTime: string }> {
  return apiRequest<{ payments: ClientPayment[]; serverTime: string }>('/api/my-payments');
}

/**
 * Consulta o estado real de permissão no backend.
 * Respostas 403/404 estruturadas são convertidas para ToolAccessResponse com allowed=false.
 */
export async function checkToolAccess(slug: string): Promise<ToolAccessResponse> {
  try {
    return await apiRequest<ToolAccessResponse>(`/api/tools/${encodeURIComponent(slug)}/access`, {
      suppressSessionInvalidation: true,
    });
  } catch (err) {
    if (err instanceof ApiError && (err.status === 403 || err.status === 404) && err.accessState) {
      return {
        allowed: false,
        accessState: err.accessState,
        message: err.message,
        serverTime: new Date().toISOString(),
        daysRemaining: null,
        tool: {
          id: '',
          name: slug,
          slug,
          description: '',
          price: 0,
          status: 'active',
          category: '',
          icon: 'wrench',
          sort_order: 0,
          created_at: '',
          updated_at: '',
        },
        grant: err.expiresAt
          ? {
              id: '',
              starts_at: '',
              expires_at: err.expiresAt,
              status: err.accessState === 'revoked' ? 'revoked' : 'active',
              access_type: 'custom',
            }
          : null,
      };
    }
    throw err;
  }
}

export async function calculateProductionRemote(input: ProductionInput): Promise<ProductionResult> {
  const res = await apiRequest<{ result: ProductionResult }>('/api/tools/calculadora-producao/calculate', {
    method: 'POST',
    body: input,
    suppressSessionInvalidation: true,
  });
  return res.result;
}

export async function calculateShiftRemote(input: ShiftInput): Promise<ShiftResult> {
  const res = await apiRequest<{ result: ShiftResult }>('/api/tools/calculadora-turnos/calculate', {
    method: 'POST',
    body: input,
    suppressSessionInvalidation: true,
  });
  return res.result;
}

export async function fetchProductionHistory(): Promise<ProductionHistoryItem[]> {
  const res = await apiRequest<{ data: { history: ProductionHistoryItem[] } | null }>(
    '/api/tools/calculadora-producao/user-data',
  );
  return res.data?.history ?? [];
}

export async function saveProductionHistory(history: ProductionHistoryItem[]): Promise<void> {
  await apiRequest('/api/tools/calculadora-producao/user-data', {
    method: 'PUT',
    body: { history },
  });
}

export async function fetchShiftCalendar(): Promise<ShiftCalendarData | null> {
  const res = await apiRequest<{ data: ShiftCalendarData | null }>('/api/tools/calculadora-turnos/user-data');
  return res.data;
}

export async function saveShiftCalendar(data: ShiftCalendarData): Promise<void> {
  await apiRequest('/api/tools/calculadora-turnos/user-data', {
    method: 'PUT',
    body: data,
  });
}
