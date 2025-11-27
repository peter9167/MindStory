import { v4 as uuidv4 } from 'uuid';
import { formatDateFromLocal } from '@/utils/dayjs';
import type { SelfObservation, SelfObservationRecord } from '@/types/time-management';

//===========================================
// 통합 로드 결과 타입
//===========================================
export interface SelfObservationData {
  settings: SelfObservation | null;
  records: SelfObservationRecord[];
}

//===========================================
// 통합 로드 API (한 번의 요청으로 settings + records 가져오기)
//===========================================
export const loadAllSelfObservationData = async (sessionId: string): Promise<SelfObservationData> => {
  try {
    const response = await fetch(`/api/time-management/self-observations?sessionId=${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    // 데이터가 없으면 빈 상태 반환
    if (!result.data) {
      return {
        settings: null,
        records: []
      };
    }

    const data = result.data;

    // settings 추출 (records 제외)
    const settings: SelfObservation = {
      id: data.id,
      sessionId: data.sessionId,
      userId: data.userId,
      observationDate: data.observationDate,
      observationStartDate: data.observationStartDate,
      observationEndDate: data.observationEndDate,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      selfObservationRecords: []
    };

    // records 추출
    const records: SelfObservationRecord[] = (data.selfObservationRecords || []).map((record: any) => ({
      id: record.id,
      selfObservationId: record.selfObservationId,
      activity: record.activity || '',
      startTime: record.startTime || 0,
      endTime: record.endTime || 0,
      satisfactionLevel: record.satisfactionLevel || 0,
      obstacleFactors: record.obstacleFactors || null,
      conversionMethod: record.conversionMethod || null,
      isAutoLoaded: record.isAutoLoaded || false,
      sourceTimeSlotId: record.sourceTimeSlotId || null,
      isFixed: record.isFixed || false,
      isNetStudy: record.isNetStudy || false,
      activityDate: record.activityDate || null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    }));

    return {
      settings,
      records
    };
  } catch (error) {
    console.error('[loadAllSelfObservationData] 로드 실패:', error);
    return {
      settings: null,
      records: []
    };
  }
};

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultSelfObservation = (): SelfObservation => ({
  id: uuidv4(),
  sessionId: '',
  userId: '',
  observationDate: formatDateFromLocal(new Date()),
  observationStartDate: null,
  observationEndDate: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  selfObservationRecords: []
});

//===========================================
// 검증 함수
//===========================================
export const validateSelfObservation = (items: SelfObservation[]) => {
  const hasData = items.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      isValid: false,
      missingItems: ['자기 관찰 기본 설정이 없습니다']
    };
  }

  const missingItems: string[] = [];
  let isValid = true;

  items.forEach((item, index) => {
    // observationStartDate와 observationEndDate는 필수
    if (!item.observationStartDate) {
      missingItems.push('관찰 시작일을 설정해주세요');
      isValid = false;
    }
    if (!item.observationEndDate) {
      missingItems.push('관찰 종료일을 설정해주세요');
      isValid = false;
    }

    // 시작일이 종료일보다 늦으면 안 됨
    // YYYY-MM-DD 문자열은 사전순 비교 = 날짜순 비교 (Date 객체 변환 불필요)
    if (item.observationStartDate && item.observationEndDate) {
      if (item.observationStartDate > item.observationEndDate) {
        missingItems.push('관찰 시작일이 종료일보다 늦을 수 없습니다');
        isValid = false;
      }
    }
  });

  return {
    hasData,
    isValid,
    missingItems
  };
};

const API_BASE = '/api/time-management/self-observations';

export const selfObservationsApi = {
  /**
   * 세션별 자기 관찰 기본 설정 조회
   */
  async getAll(sessionId: string): Promise<SelfObservation[]> {
    const response = await fetch(`${API_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    // sessionId당 1개이므로 배열로 반환 (useAutoSave 패턴에 맞춤)
    // sessionId가 유효한 데이터만 반환 (빈 문자열 필터링)
    if (data.data && data.data.sessionId) {
      return [data.data];
    }
    return [];
  },

  /**
   * 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: SelfObservation[]): Promise<void> {
    const response = await fetch(API_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '저장에 실패했습니다.');
    }
  }
};
