import { v4 as uuidv4 } from 'uuid';
import type {
  FixedScheduleSettings,
  FixedScheduleSettingsBatchOperationResponse,
  TimeSlot
} from '@/types/time-management';

//===========================================
// 통합 로드 결과 타입
//===========================================
export interface FixedScheduleData {
  settings: FixedScheduleSettings | null;
  timeSlots: TimeSlot[];
}

//===========================================
// 통합 로드 API (한 번의 요청으로 settings + timeSlots 가져오기)
//===========================================
export const loadAllFixedScheduleData = async (sessionId: string): Promise<FixedScheduleData> => {
  try {
    const response = await fetch(`/api/time-management/fixed-schedule-settings?sessionId=${sessionId}`, {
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

    // 데이터가 없거나 빈 배열이면 빈 상태 반환
    if (!result.data || result.data.length === 0) {
      return {
        settings: null,
        timeSlots: []
      };
    }

    // 첫 번째 settings 사용 (sessionId당 1개)
    const data = result.data[0];

    // settings 추출 (timeSlots 제외)
    const settings: FixedScheduleSettings = {
      id: data.id,
      userId: data.userId,
      sessionId: data.sessionId,
      name: data.name || '',
      startDate: data.startDate,
      endDate: data.endDate,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      timeSlots: []
    };

    // timeSlots 추출
    const timeSlots: TimeSlot[] = (data.timeSlots || []).map((slot: any) => ({
      id: slot.id,
      fixedScheduleId: slot.fixedScheduleId,
      startDateTime: slot.startDateTime,
      endDateTime: slot.endDateTime,
      activity: slot.activity || '',
      isFixed: slot.isFixed || false,
      isNetStudy: slot.isNetStudy || false,
      studyHours: slot.studyHours || null,
      netStudyTimeId: slot.netStudyTimeId || null,
      netStudyTime: slot.netStudyTime || null,
      createdAt: slot.createdAt,
      updatedAt: slot.updatedAt
    }));

    return {
      settings,
      timeSlots
    };
  } catch (error) {
    console.error('[loadAllFixedScheduleData] 로드 실패:', error);
    return {
      settings: null,
      timeSlots: []
    };
  }
};

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultFixedScheduleSettings = (): FixedScheduleSettings => {
  return {
    id: uuidv4(),
    userId: '',
    sessionId: '',
    name: '',
    startDate: null,
    endDate: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    timeSlots: []
  };
};

//===========================================
// 검증 함수
//===========================================
export const validateFixedScheduleSettings = (items: FixedScheduleSettings[]) => {
  const hasData = items.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      isValid: false,
      missingItems: ['고정 스케줄 설정이 없습니다']
    };
  }

  const missingItems: string[] = [];
  let isValid = true;

  items.forEach((item, index) => {
    if (!item.name?.trim()) {
      missingItems.push(`${index + 1}번째 스케줄: 이름이 비어있습니다`);
      isValid = false;
    }
    if (!item.startDate) {
      missingItems.push(`${index + 1}번째 스케줄: 시작일이 비어있습니다`);
      isValid = false;
    }
    if (!item.endDate) {
      missingItems.push(`${index + 1}번째 스케줄: 종료일이 비어있습니다`);
      isValid = false;
    }
  });

  return {
    hasData,
    isValid,
    missingItems
  };
};

const API_BASE = '/api/time-management/fixed-schedule-settings';

export const fixedScheduleSettingsApi = {
  /**
   * 세션별 고정 스케줄 설정 전체 조회
   */
  async getAll(sessionId: string): Promise<FixedScheduleSettings[]> {
    const response = await fetch(`${API_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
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
  async saveAll(sessionId: string, data: FixedScheduleSettings[]): Promise<void> {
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