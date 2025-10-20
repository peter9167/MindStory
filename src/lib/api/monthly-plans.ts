import { v4 as uuidv4 } from 'uuid';
import type { MonthlyPlan, SubjectContent } from '@/types/monthly-plan';

// ==================== API ====================

const MONTHLY_PLANS_BASE = '/api/time-management/monthly-plans';

export const monthlyPlansApi = {
  /**
   * 세션의 모든 월간 계획 조회
   */
  async getAll(sessionId: string): Promise<MonthlyPlan[]> {
    const response = await fetch(`${MONTHLY_PLANS_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('월간 계획 조회 실패:', response.status);
      return [];
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 월간 계획 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: MonthlyPlan[]): Promise<void> {
    const response = await fetch(MONTHLY_PLANS_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    if (!response.ok) {
      throw new Error('월간 계획 저장 실패');
    }
  }
};

// ==================== 기본 아이템 생성 ====================

/**
 * 기본 MonthlyPlan 생성 함수
 */
export const createDefaultMonthlyPlan = (date?: string): Partial<MonthlyPlan> => ({
  id: uuidv4(),
  userId: '',
  sessionId: null,
  date: date || new Date().toISOString().split('T')[0],
  previewScore: null,
  noteScore: null,
  reviewScore: null,
  understandScore: null,
  rememberScore: null,
  mediaScore: null,
  reflection: null,
  subjectContents: []
});

/**
 * 기본 SubjectContent 생성 함수
 */
export const createDefaultSubjectContent = (monthlyPlanId: string): SubjectContent => ({
  id: uuidv4(),
  monthlyPlanId,
  subject: '',
  studyAmount: '',
  executionOrder: 1,
  startTime: null,
  endTime: null
});

// ==================== 검증 ====================

/**
 * 월간 계획 검증 함수 (선택사항이므로 항상 valid)
 */
export function validateMonthlyPlans(items: MonthlyPlan[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  return {
    hasData: items.length > 0,
    isValid: true, // 월간 계획은 선택사항
    missingItems: []
  };
}
