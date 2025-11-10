import { v4 as uuidv4 } from 'uuid';
import type {
  FixedScheduleSettings,
  FixedScheduleSettingsBatchOperationResponse
} from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultFixedScheduleSettings = (): FixedScheduleSettings => {
  const today = new Date();
  const oneWeekLater = new Date(today);
  oneWeekLater.setDate(today.getDate() + 7);

  return {
    id: uuidv4(),
    userId: '',
    sessionId: '',
    name: '',
    startDate: today,
    endDate: oneWeekLater,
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