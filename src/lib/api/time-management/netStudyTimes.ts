import { v4 as uuidv4 } from 'uuid';
import { formatDateFromLocal } from '@/utils/dayjs';
import type { NetStudyTime } from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultNetStudyTime = (date?: Date): NetStudyTime => ({
  id: uuidv4(),
  date: date ? formatDateFromLocal(date) : formatDateFromLocal(new Date()),
  duration: 0,
  createdAt: new Date(),
  updatedAt: new Date()
});

//===========================================
// 검증 함수
//===========================================
export const validateNetStudyTimes = (items: NetStudyTime[]) => {
  const hasData = items.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      isValid: false,
      missingItems: ['순공시간 데이터가 없습니다']
    };
  }

  const missingItems: string[] = [];
  let isValid = true;

  items.forEach((item, index) => {
    // 날짜 검증 (YYYY-MM-DD 문자열 형식)
    if (!item.date) {
      missingItems.push(`${index + 1}번째 항목의 날짜`);
      isValid = false;
    } else {
      // Date 객체 변환 없이 문자열 형식 검사 (타임존 안전)
      const isValidDateFormat = /^\d{4}-\d{2}-\d{2}$/.test(item.date);
      if (!isValidDateFormat) {
        missingItems.push(`${index + 1}번째 항목의 유효한 날짜`);
        isValid = false;
      }
    }

    // duration 검증
    if (item.duration === null || item.duration === undefined) {
      missingItems.push(`${index + 1}번째 항목의 순공시간`);
      isValid = false;
    } else if (typeof item.duration !== 'number' || item.duration < 0) {
      missingItems.push(`${index + 1}번째 항목의 올바른 순공시간 (0 이상의 숫자)`);
      isValid = false;
    }
  });

  return {
    hasData,
    isValid,
    missingItems
  };
};

//===========================================
// API 함수들
//===========================================
const API_BASE = '/api/time-management/net-study-times';

export const netStudyTimesApi = {
  /**
   * 날짜 범위로 순공시간 조회
   */
  async getByDateRange(startDate: Date, endDate: Date): Promise<NetStudyTime[]> {
    const startDateStr = formatDateFromLocal(startDate);
    const endDateStr = formatDateFromLocal(endDate);

    const response = await fetch(
      `${API_BASE}?startDate=${startDateStr}&endDate=${endDateStr}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];
  },

  /**
   * 특정 날짜의 순공시간 조회
   */
  async getByDate(date: Date): Promise<NetStudyTime | null> {
    const dateStr = formatDateFromLocal(date);

    const response = await fetch(`${API_BASE}?date=${dateStr}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || null;
  },

  /**
   * 전체 저장 (Auto-save용)
   */
  async saveAll(data: NetStudyTime[]): Promise<void> {
    const response = await fetch(API_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ data }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '저장에 실패했습니다.');
    }
  }
};
