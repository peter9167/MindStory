/**
 * @deprecated 이 파일은 더 이상 사용되지 않습니다.
 * 대신 다음 파일들을 사용하세요:
 * - /lib/api/time-management/selfObservations.ts (기본 설정용)
 * - /lib/api/time-management/selfObservationRecords.ts (관찰 기록용)
 *
 * 이 파일은 하위 호환성을 위해 유지되며, 향후 제거될 예정입니다.
 */

import { apiRequest } from './common';

/**
 * @deprecated selfObservationsApi를 사용하세요 (/lib/api/time-management/selfObservations.ts)
 */
export const selfObservationsApi = {
  async get(sessionId?: string): Promise<any | null> {
    const endpoint = sessionId ? `/self-observations?sessionId=${sessionId}` : '/self-observations';
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint);
    if (!response.success) {
      throw new Error(response.message || '자기관찰 데이터 조회 실패');
    }
    return response.data;
  },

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

/**
 * @deprecated 더 이상 사용되지 않습니다.
 * Auto-save 패턴을 사용하세요:
 * - selfObservationsApi.saveAll() (settings)
 * - selfObservationRecordsApi.saveAll() (records)
 */
export const selfObservationBatchApi = {
  async get(sessionId: string): Promise<any> {
    console.warn('selfObservationBatchApi.get() is deprecated. Use selfObservationsApi.getAll() instead.');
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(
      `/self-observations?sessionId=${sessionId}`
    );
    if (!response.success) {
      throw new Error(response.message || '자기 관찰 데이터 조회 실패');
    }
    return response.data;
  },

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
    console.warn('selfObservationBatchApi.batch() is deprecated. Use Auto-save pattern instead.');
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