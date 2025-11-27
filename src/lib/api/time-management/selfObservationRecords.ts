import { v4 as uuidv4 } from 'uuid';
import type { SelfObservationRecord } from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultSelfObservationRecord = (selfObservationId: string): SelfObservationRecord => ({
  id: uuidv4(),
  selfObservationId,
  activity: '',
  startTime: 0, // 분 단위 (00:00)
  endTime: 0,   // 분 단위 (00:00)
  satisfactionLevel: 0, // 기본값: 미선택 (0 = 선택 안함, 1-5 = 매우 불만족~매우 만족)
  obstacleFactors: null,
  conversionMethod: null,
  isAutoLoaded: false,
  sourceTimeSlotId: null,
  isFixed: false,      // 기본값: 고정 시간 아님
  isNetStudy: false,   // 기본값: 순공시간 아님
  isOvernight: false,  // 기본값: 자정 넘김 아님
  activityDate: null,  // 기본값: 날짜 없음
  createdAt: new Date(),
  updatedAt: new Date()
});

//===========================================
// 검증 함수
//===========================================
export const validateSelfObservationRecords = (items: SelfObservationRecord[]) => {
  const hasData = items.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      isValid: false,
      missingItems: ['자기 관찰 기록이 없습니다']
    };
  }

  const missingItems: string[] = [];
  let isValid = true;

  items.forEach((item, index) => {
    // activity 검증 (필수)
    if (!item.activity?.trim()) {
      missingItems.push(`${index + 1}번째 기록: 활동 내용이 비어있습니다`);
      isValid = false;
    }

    // startTime, endTime 검증
    if (item.startTime === null || item.startTime === undefined) {
      missingItems.push(`${index + 1}번째 기록: 시작 시간이 필요합니다`);
      isValid = false;
    }
    if (item.endTime === null || item.endTime === undefined) {
      missingItems.push(`${index + 1}번째 기록: 종료 시간이 필요합니다`);
      isValid = false;
    }

    // 시간 순서 검증 (isOvernight가 true면 endTime < startTime 허용)
    if (item.startTime !== null && item.endTime !== null) {
      if (!item.isOvernight && item.startTime >= item.endTime) {
        missingItems.push(`${index + 1}번째 기록: 종료 시간은 시작 시간보다 늦어야 합니다`);
        isValid = false;
      }
    }

    // 시간 범위 검증 (0-1439 분)
    if (item.startTime < 0 || item.startTime >= 1440) {
      missingItems.push(`${index + 1}번째 기록: 시작 시간이 유효하지 않습니다 (0-23:59)`);
      isValid = false;
    }
    if (item.endTime < 0 || item.endTime >= 1440) {
      missingItems.push(`${index + 1}번째 기록: 종료 시간이 유효하지 않습니다 (0-23:59)`);
      isValid = false;
    }

    // satisfactionLevel 검증 (0-5, 0은 미선택)
    if (item.satisfactionLevel < 0 || item.satisfactionLevel > 5) {
      missingItems.push(`${index + 1}번째 기록: 만족도는 0-5 사이여야 합니다`);
      isValid = false;
    }
  });

  return {
    hasData,
    isValid,
    missingItems
  };
};

const API_BASE = '/api/time-management/self-observation-records';

export const selfObservationRecordsApi = {
  /**
   * 세션별 자기 관찰 기록 전체 조회
   */
  async getAll(sessionId: string): Promise<SelfObservationRecord[]> {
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
    return data.data || [];
  },

  /**
   * 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: SelfObservationRecord[]): Promise<void> {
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
      // "자기 관찰 기본 설정을 먼저 생성해주세요." 에러는 조용히 무시
      if (error.message && error.message.includes('자기 관찰 기본 설정을 먼저 생성해주세요')) {
        return;
      }
      throw new Error(error.message || '저장에 실패했습니다.');
    }
  }
};
