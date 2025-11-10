import { v4 as uuidv4 } from 'uuid';
import { formatDateString } from '@/utils/dayjs';
import type {
  TimeSlot,
  WeeklyTimeTableBatchOperationResponse,
  WeeklyTimeTableBatchOperationRequest
} from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultTimeSlot = (): TimeSlot => ({
  id: uuidv4(),
  fixedScheduleId: '',
  startDateTime: new Date(),
  endDateTime: new Date(),
  activity: '',
  isFixed: false,
  isNetStudy: false,
  studyHours: null,
  netStudyTimeId: null,
  netStudyTime: null,
  createdAt: new Date(),
  updatedAt: new Date()
});

//===========================================
// 검증 함수
//===========================================
export const validateTimeSlots = (items: TimeSlot[]) => {
  const hasData = items.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      isValid: false,
      missingItems: ['주간 시간표가 없습니다']
    };
  }

  const missingItems: string[] = [];
  let isValid = true;

  items.forEach((item, index) => {
    // DateTime 검증
    if (!item.startDateTime) {
      missingItems.push(`${index + 1}번째 시간슬롯의 시작 시간`);
      isValid = false;
    } else {
      const startDate = new Date(item.startDateTime);
      if (isNaN(startDate.getTime())) {
        missingItems.push(`${index + 1}번째 시간슬롯의 유효한 시작 시간`);
        isValid = false;
      }
    }

    if (!item.endDateTime) {
      missingItems.push(`${index + 1}번째 시간슬롯의 종료 시간`);
      isValid = false;
    } else {
      const endDate = new Date(item.endDateTime);
      if (isNaN(endDate.getTime())) {
        missingItems.push(`${index + 1}번째 시간슬롯의 유효한 종료 시간`);
        isValid = false;
      }
    }

    // 시간 순서 검증
    if (item.startDateTime && item.endDateTime) {
      const startDate = new Date(item.startDateTime);
      const endDate = new Date(item.endDateTime);
      if (startDate >= endDate) {
        missingItems.push(`${index + 1}번째 시간슬롯의 종료 시간은 시작 시간보다 늦어야 합니다`);
        isValid = false;
      }
    }

    // fixedScheduleId 검증
    if (!item.fixedScheduleId?.trim()) {
      missingItems.push(`${index + 1}번째 시간슬롯의 고정 스케줄 ID`);
      isValid = false;
    }
  });

  return {
    hasData,
    isValid,
    missingItems
  };
};

const API_BASE = '/api/time-management/time-slots';

export const timeSlotsApi = {
  /**
   * 세션별 시간슬롯 전체 조회
   */
  async getAll(sessionId: string): Promise<TimeSlot[]> {
    const response = await fetch(`/api/time-management/time-slots?sessionId=${sessionId}`, {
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
   * 날짜 범위별 시간슬롯 조회 (자기관찰용)
   */
  async getByDateRange(sessionId: string, startDate: Date, endDate: Date): Promise<TimeSlot[]> {
    // timezone-safe 날짜 변환 (UTC 기준)
    const startDateStr = formatDateString(startDate); // YYYY-MM-DD
    const endDateStr = formatDateString(endDate);

    console.log('📡 [timeSlotsApi.getByDateRange] 요청:', {
      sessionId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      startDateStr,
      endDateStr
    });

    const response = await fetch(
      `/api/time-management/time-slots?sessionId=${sessionId}&startDate=${startDateStr}&endDate=${endDateStr}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('📡 [timeSlotsApi.getByDateRange] 응답:', {
      count: data.data?.length || 0,
      first: data.data?.[0] ? {
        id: data.data[0].id,
        activity: data.data[0].activity,
        startDateTime: data.data[0].startDateTime
      } : null
    });
    return data.data || [];
  },

  /**
   * 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: TimeSlot[]): Promise<void> {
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