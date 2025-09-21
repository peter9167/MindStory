// 고정 시간표 관련 API

import { apiRequest } from './common';
import type {
  FixedScheduleSettings,
  FixedScheduleSettingsBatchOperationRequest,
  FixedScheduleSettingsBatchOperationResponse,
  WeeklyTimeTable,
  WeeklyTimeTableBatchOperationRequest,
  WeeklyTimeTableBatchOperationResponse,
  TimeSlotWithSchedule,
} from '@/types/time-management';

//===========================================
// 고정 시간표 설정 (Fixed Schedule Settings) API
//===========================================

export const fixedScheduleSettingsApi = {
  /**
   * 🚀 고정 시간표 설정 배치 처리 API
   * Create, Update, Delete 작업을 하나의 요청으로 통합
   */
  async batch(operations: Omit<FixedScheduleSettingsBatchOperationRequest, 'sessionId'> & { sessionId: string }): Promise<FixedScheduleSettingsBatchOperationResponse> {
    const response = await apiRequest<FixedScheduleSettingsBatchOperationResponse>('/fixed-schedule-settings/batch', {
      method: 'POST',
      body: JSON.stringify(operations),
    });

    if (!response.success) {
      throw new Error('고정 시간표 설정 배치 처리에 실패했습니다.');
    }

    return response;
  },
};

//===========================================
// 주간 시간표 (Weekly Time Table) API
//===========================================

export const weeklyTimeTableApi = {
  /**
   * 세션별 주간 시간표 전체 조회
   */
  async getAll(sessionId: string): Promise<TimeSlotWithSchedule[]> {
    return this.getBySession(sessionId);
  },

  /**
   * 세션별 주간 시간표 조회
   */
  async getBySession(sessionId: string): Promise<TimeSlotWithSchedule[]> {
    const response = await apiRequest<{ success: boolean; data: TimeSlotWithSchedule[] }>(`/weekly-time-table?sessionId=${sessionId}`);

    if (!response.success) {
      throw new Error('주간 시간표 조회에 실패했습니다.');
    }

    return response.data || [];
  },

  /**
   * 🚀 주간 시간표 배치 처리 API (Refetch 방식)
   * Create, Update, Delete 작업을 하나의 요청으로 통합
   * 처리 완료 후 최신 데이터를 자동으로 다시 조회
   */
  async batch(operations: Omit<WeeklyTimeTableBatchOperationRequest, 'sessionId'> & { sessionId: string }): Promise<WeeklyTimeTableBatchOperationResponse> {
    const response = await apiRequest<WeeklyTimeTableBatchOperationResponse>('/weekly-time-table/batch', {
      method: 'POST',
      body: JSON.stringify(operations),
    });

    if (!response.success) {
      throw new Error('주간 시간표 배치 처리에 실패했습니다.');
    }

    return response;
  },

  /**
   * 🔄 배치 처리 + 자동 Refetch 함수
   * 배치 처리 후 최신 데이터를 자동으로 다시 조회
   */
  async batchWithRefetch(
    operations: Omit<WeeklyTimeTableBatchOperationRequest, 'sessionId'> & { sessionId: string }
  ): Promise<{ batchResult: WeeklyTimeTableBatchOperationResponse; freshData: TimeSlotWithSchedule[] }> {
    // 1. 배치 처리 실행
    const batchResult = await this.batch(operations);

    // 2. 최신 데이터 조회
    const freshData = await this.getBySession(operations.sessionId);

    return { batchResult, freshData };
  },
};

//===========================================
// 일간 시간 요약 (Daily Time Summary) API
//===========================================

export const dailyTimeSummaryApi = {
  /**
   * 특정 WeeklySchedule의 DailyTimeSummary 조회
   */
  async getByWeeklySchedule(weeklyScheduleId: string): Promise<any[]> {
    const response = await apiRequest<{ success: boolean; data: any[] }>(`/daily-time-summary?weeklyScheduleId=${weeklyScheduleId}`);

    if (!response.success) {
      throw new Error('일간 시간 요약 조회에 실패했습니다.');
    }

    return response.data || [];
  },

  /**
   * DailyTimeSummary 저장/업데이트
   */
  async save(data: { weeklyScheduleId: string; summaries: any[] }): Promise<any[]> {
    const response = await apiRequest<{ success: boolean; data: any[] }>('/daily-time-summary', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (!response.success) {
      throw new Error('일간 시간 요약 저장에 실패했습니다.');
    }

    return response.data || [];
  },
};

//===========================================
// 고정 시간표 통합 완료 배치 API
//===========================================

export interface FixedScheduleCompleteBatchRequest {
  sessionId: string;
  fixedScheduleSettings: {
    scheduleName: string;
    startDate: string;
    endDate: string;
  };
  weeklyTimeTable: {
    timeSlots: any[];
  };
}

export interface FixedScheduleCompleteBatchResponse {
  success: boolean;
  results: {
    fixedScheduleSettings: FixedScheduleSettings | null;
    weeklyTimeTable: WeeklyTimeTable | null;
    errors: Array<{
      component: 'fixedScheduleSettings' | 'weeklyTimeTable';
      error: string;
    }>;
  };
  message?: string;
}

export const fixedScheduleCompleteBatchApi = {
  /**
   * 🚀 고정 시간표 통합 완료 배치 처리 API
   * 고정 시간표 설정과 주간 시간표를 한 번에 완전히 처리 (완료하기 버튼용)
   */
  async completeBatch(data: FixedScheduleCompleteBatchRequest): Promise<FixedScheduleCompleteBatchResponse> {
    const response = await apiRequest<FixedScheduleCompleteBatchResponse>('/fixed-schedule/complete-batch', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (!response.success) {
      throw new Error(response.message || '고정 시간표 통합 완료 처리에 실패했습니다.');
    }

    return response;
  },
};