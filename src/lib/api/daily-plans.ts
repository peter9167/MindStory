import { DailyPlan } from '@/types/monthly-plan';
import { v4 as uuidv4 } from 'uuid';

const DAILY_PLAN_BASE = '/api/time-management/daily-plans';

export const dailyPlanApi = {
  /**
   * 일일 계획 조회
   */
  async getAll(sessionId: string, date: string): Promise<DailyPlan[]> {
    const response = await fetch(
      `${DAILY_PLAN_BASE}?sessionId=${sessionId}&date=${date}`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      return [];
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 일일 계획 전체 저장 (Upsert)
   */
  async saveAll(sessionId: string, date: string, data: DailyPlan[]): Promise<void> {
    const response = await fetch(DAILY_PLAN_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, date, data }),
    });

    if (!response.ok) {
      throw new Error('일일 계획 저장 실패');
    }
  },

  /**
   * 주간 계획에서 일일 계획으로 자동 복사
   */
  async copyFromWeekly(sessionId: string, date: string): Promise<number> {
    const response = await fetch(DAILY_PLAN_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, date }),
    });

    if (!response.ok) {
      throw new Error('일일 계획 복사 실패');
    }

    const result = await response.json();
    return result.copied || 0;
  },

  /**
   * 주간 계획에서 일일 계획으로 수동 복사 (덮어쓰기)
   */
  async copyFromWeeklyOverwrite(sessionId: string, date: string, weekStartDate: string, weekEndDate: string): Promise<{
    success: boolean;
    copied: number;
    message: string;
  }> {
    const response = await fetch(`${DAILY_PLAN_BASE}/copy-from-weekly`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, date, weekStartDate, weekEndDate }),
    });

    if (!response.ok) {
      throw new Error('주간 계획 복사 실패');
    }

    const result = await response.json();
    return result;
  }
};

/**
 * 기본 일일 계획 생성 함수
 */
export function createDefaultDailyPlan(date: string): DailyPlan {
  return {
    id: uuidv4(),
    userId: '',
    sessionId: null,
    date,
    weeklyPlanId: null,
    subject: '',
    textbook: null,
    publisher: null,
    learningContent: null,
    startTime: null,
    endTime: null,
    executionOrder: null,
    numberScore: null,
    progress: null,
    selfStudyStory: null,
    coreTalk: null,
    meta: null,
    reflection: null,
    sourceWeeklyPlanId: null,
    previewScore: null,
    noteScore: null,
    reviewScore: null,
    understandingScore: null,
    memoryScore: null,
    mediaScore: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * 일일 계획 검증 함수
 */
export function validateDailyPlans(items: DailyPlan[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  if (!hasData) {
    missingItems.push('최소 1개 이상의 일일 계획이 필요합니다.');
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
