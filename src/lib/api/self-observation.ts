// 자기관찰 API

import { apiRequest } from './common';

export const selfObservationsApi = {
  // 자기관찰 데이터 조회
  async get(sessionId?: string): Promise<any | null> {
    const endpoint = sessionId ? `/self-observations?sessionId=${sessionId}` : '/self-observations';
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint);
    if (!response.success) {
      throw new Error(response.message || '자기관찰 데이터 조회 실패');
    }
    return response.data;
  },

  // 자기관찰 데이터 저장
  async save(data: {
    observationDate: string;
    observationRecords: any[];
    sessionId: string;
  }): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(
      '/self-observations',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      throw new Error(response.message || '자기관찰 데이터 저장 실패');
    }
    return response.data;
  }
};

//===========================================
// 자기 관찰 통합 API (FixedScheduleSection 패턴)
//===========================================

export const selfObservationBatchApi = {
  // 자기 관찰 데이터 조회 (기본 설정 + 기록 통합)
  async get(sessionId: string): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(
      `/self-observations?sessionId=${sessionId}`
    );
    if (!response.success) {
      throw new Error(response.message || '자기 관찰 데이터 조회 실패');
    }
    return response.data;
  },

  // 배치 작업 (기본 설정 + 기록 통합 처리)
  async batch(operations: {
    sessionId: string;
    settingsOperations?: {
      create?: any[];
      update?: any[];
      delete?: string[];
    };
    recordsOperations?: {
      create?: any[];
      update?: any[];
      delete?: string[];
    };
  }): Promise<any> {
    const response = await apiRequest<{ success: boolean; results?: any; message?: string }>(
      '/self-observations',
      {
        method: 'POST',
        body: JSON.stringify(operations),
      }
    );
    if (!response.success) {
      throw new Error(response.message || '자기 관찰 데이터 배치 작업에 실패했습니다.');
    }
    return response.results;
  }
};