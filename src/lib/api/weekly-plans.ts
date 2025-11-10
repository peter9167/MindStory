import { WeeklyPlan } from '@/types/monthly-plan';
import { v4 as uuidv4 } from 'uuid';

const WEEKLY_PLAN_BASE = '/api/time-management/weekly-plans';

export const weeklyPlanApi = {
  /**
   * 주간 계획 조회
   */
  async getAll(sessionId: string, weekStartDate: string, weekEndDate: string): Promise<WeeklyPlan[]> {
    const response = await fetch(
      `${WEEKLY_PLAN_BASE}?sessionId=${sessionId}&weekStartDate=${weekStartDate}&weekEndDate=${weekEndDate}`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      console.error('주간 계획 조회 실패:', response.status);
      return [];
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 주간 계획 전체 저장 (Upsert)
   */
  async saveAll(sessionId: string, weekStartDate: string, weekEndDate: string, data: WeeklyPlan[]): Promise<void> {
    const response = await fetch(WEEKLY_PLAN_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, weekStartDate, weekEndDate, data }),
    });

    if (!response.ok) {
      throw new Error('주간 계획 저장 실패');
    }
  },

  /**
   * 월간 계획에서 주간 계획으로 자동 복사
   */
  async copyFromMonthly(sessionId: string, weekStartDate: string, weekEndDate: string): Promise<number> {
    const response = await fetch(WEEKLY_PLAN_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, weekStartDate, weekEndDate }),
    });

    if (!response.ok) {
      throw new Error('주간 계획 복사 실패');
    }

    const result = await response.json();
    return result.copied || 0;
  },

  /**
   * 월간 계획에서 주간 계획으로 수동 복사 (덮어쓰기)
   */
  async copyFromMonthlyOverwrite(sessionId: string, weekStartDate: string, weekEndDate: string): Promise<{
    success: boolean;
    copied: number;
    message: string;
  }> {
    const response = await fetch(`${WEEKLY_PLAN_BASE}/copy-from-monthly`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, weekStartDate, weekEndDate }),
    });

    if (!response.ok) {
      const errorResult = await response.json();
      throw new Error(errorResult.message || '주간 계획 복사 실패');
    }

    return await response.json();
  },

  /**
   * 학습 로드맵에서 주간 계획으로 복사 (덮어쓰기)
   */
  async copyFromRoadmap(sessionId: string, weekStartDate: string, weekEndDate: string): Promise<{
    success: boolean;
    copied: number;
    message: string;
  }> {
    const response = await fetch(`${WEEKLY_PLAN_BASE}/copy-from-roadmap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, weekStartDate, weekEndDate }),
    });

    if (!response.ok) {
      const errorResult = await response.json();
      throw new Error(errorResult.message || '학습 로드맵 복사 실패');
    }

    return await response.json();
  }
};

/**
 * 기본 주간 계획 생성 함수
 */
export function createDefaultWeeklyPlan(weekStartDate: string, weekEndDate: string, date?: string): WeeklyPlan {
  return {
    id: uuidv4(),
    userId: '',
    sessionId: null,
    weekStartDate,
    weekEndDate,
    date: date || weekStartDate, // date가 없으면 weekStartDate 사용
    subject: '',
    textbook: null,
    publisher: null,
    learningContent: null,
    allocatedDuration: null,
    scheduledStartTime: null,
    startTime: null,
    endTime: null,
    executionOrder: null,
    studyChapters: null,
    studyPages: null,
    sourceSubjectContentId: null,
    sourceDailyStudyId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * 주간 계획 검증 함수
 */
export function validateWeeklyPlans(items: WeeklyPlan[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  if (!hasData) {
    missingItems.push('최소 1개 이상의 주간 계획이 필요합니다.');
    return { hasData: false, isValid: false, missingItems };
  }

  items.forEach((item, index) => {
    if (!item.subject?.trim()) {
      missingItems.push(`${index + 1}번째 항목: 과목이 필요합니다.`);
    }
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
}
