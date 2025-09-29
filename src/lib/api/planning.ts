// 시간관리 계획 관련 API (주간 일정표, 월간 계획 등)

import { apiRequest } from './common';
import type {
  FixedScheduleSettings,
  WeeklyScheduleListResponse,
  MonthlyPlan,
  MonthlyPlanListResponse,
} from '@/types/time-management';

//===========================================
// 주간 일정표 (Weekly Schedules) API
//===========================================

export const weeklySchedulesApi = {
  // 주간 일정표 목록 조회
  async getAll(includeInactive = false, sessionId?: string): Promise<WeeklySchedule[]> {
    const params = new URLSearchParams();
    if (includeInactive) {
      params.append('includeInactive', 'true');
    }
    if (sessionId) {
      params.append('sessionId', sessionId);
    }

    const endpoint = `/weekly-schedules${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<WeeklyScheduleListResponse>(endpoint);

    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 일정표를 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 주간 일정표 추가
  async create(data: any): Promise<FixedScheduleSettings> {
    const response = await apiRequest<{ success: boolean; data?: FixedScheduleSettings; message?: string }>('/weekly-schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 일정표 추가에 실패했습니다.');
    }
    return response.data;
  },

  // 주간 일정표 업데이트 (upsert 방식)
  async update(data: any): Promise<FixedScheduleSettings> {
    const response = await apiRequest<{ success: boolean; data?: FixedScheduleSettings; message?: string }>('/weekly-schedules', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 일정표 업데이트에 실패했습니다.');
    }
    return response.data;
  },
};

//===========================================
// 월간 계획 (Monthly Plans) API
//===========================================

export const monthlyPlansApi = {
  // 월간 계획 목록 조회
  async getAll(filters?: {
    year?: number;
    month?: number;
    dateFrom?: string;
    dateTo?: string;
    sessionId?: string;
  }): Promise<MonthlyPlan[]> {
    const params = new URLSearchParams();

    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.month) params.append('month', filters.month.toString());
    if (filters?.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.append('dateTo', filters.dateTo);
    if (filters?.sessionId) params.append('sessionId', filters.sessionId);

    const endpoint = `/monthly-plans${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<MonthlyPlanListResponse>(endpoint);

    if (!response.success || !response.data) {
      throw new Error(response.message || '월간 계획을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 월간 계획 추가
  async create(data: any): Promise<MonthlyPlan> {
    const response = await apiRequest<{ success: boolean; data?: MonthlyPlan; message?: string }>('/monthly-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '월간 계획 추가에 실패했습니다.');
    }
    return response.data;
  },

  // 월간 계획 수정
  async update(id: string, data: any): Promise<MonthlyPlan> {
    const response = await apiRequest<{ success: boolean; data?: MonthlyPlan; message?: string }>(`/monthly-plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '월간 계획 수정에 실패했습니다.');
    }
    return response.data;
  },

  // 월간 계획 삭제
  async delete(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean; message: string }>(`/monthly-plans/${id}`, {
      method: 'DELETE',
    });
    if (!response.success) {
      throw new Error(response.message || '월간 계획 삭제에 실패했습니다.');
    }
  },
};

//===========================================
// 주간 계획 행 (Weekly Plan Rows) API
//===========================================

export const weeklyPlanRowsApi = {
  // 주간 계획 행 목록 조회
  async getAll(sessionId?: string): Promise<any[]> {
    const params = new URLSearchParams();
    if (sessionId) {
      params.append('sessionId', sessionId);
    }

    const endpoint = `/weekly-schedules${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<{ success: boolean; data?: any[]; message?: string }>(endpoint);
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 계획을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 주간 계획 행 추가
  async create(data: any): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>('/weekly-plan-rows', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 계획 추가에 실패했습니다.');
    }
    return response.data;
  },

  // 주간 계획 행 수정
  async update(id: string, data: any): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(`/weekly-plan-rows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 계획 수정에 실패했습니다.');
    }
    return response.data;
  },

  // 주간 계획 행 삭제
  async delete(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean; message: string }>(`/weekly-plan-rows/${id}`, {
      method: 'DELETE',
    });
    if (!response.success) {
      throw new Error(response.message || '주간 계획 삭제에 실패했습니다.');
    }
  },
};