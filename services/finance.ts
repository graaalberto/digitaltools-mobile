import { apiRequest } from '@/services/api';
import type { FinanceCategoryItem, FinanceDashboardData, FinanceEntry, FinanceType } from '@/types';

export async function fetchFinanceDashboard(params: {
  month: string;
  type?: FinanceType | '';
}): Promise<FinanceDashboardData> {
  const search = new URLSearchParams();
  search.set('month', params.month);
  if (params.type === 'income' || params.type === 'expense') {
    search.set('type', params.type);
  }
  return apiRequest<FinanceDashboardData>(`/api/finance?${search.toString()}`, {
    suppressSessionInvalidation: true,
  });
}

export async function createFinanceEntry(input: {
  type: FinanceType;
  category: string;
  description: string;
  amountKz: string;
  entryDate: string;
}): Promise<{ entry: FinanceEntry }> {
  return apiRequest<{ entry: FinanceEntry }>('/api/finance', {
    method: 'POST',
    body: input,
    suppressSessionInvalidation: true,
  });
}

export async function deleteFinanceEntry(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/finance/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    suppressSessionInvalidation: true,
  });
}

export async function createFinanceCategory(input: {
  name: string;
  type: FinanceType;
}): Promise<{ category: FinanceCategoryItem }> {
  return apiRequest<{ category: FinanceCategoryItem }>('/api/finance/categories', {
    method: 'POST',
    body: input,
    suppressSessionInvalidation: true,
  });
}

export async function deleteFinanceCategory(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/finance/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    suppressSessionInvalidation: true,
  });
}
