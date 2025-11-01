import { v4 as uuidv4 } from 'uuid';
import type { MonthlyPlan, SubjectContent } from '@/types/monthly-plan';

// ==================== API ====================

const MONTHLY_PLANS_BASE = '/api/time-management/monthly-plans';
const SUBJECT_CONTENTS_BASE = '/api/time-management/subject-contents';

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
  },

  /**
   * 학습 로드맵에서 월간 계획으로 복사 (수동 트리거, 현재 월 기준)
   * @param sessionId 세션 ID
   * @param month 현재 월 (예: "2025-11") - 선택사항, 없으면 모든 날짜
   */
  async copyFromRoadmap(sessionId: string, month?: string): Promise<{ copied: number; message: string }> {
    const response = await fetch(`${MONTHLY_PLANS_BASE}/copy-from-roadmap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, month }),
    });

    if (!response.ok) {
      throw new Error('학습 로드맵 복사 실패');
    }

    const result = await response.json();
    return {
      copied: result.copied || 0,
      message: result.message || ''
    };
  },

  /**
   * 학습 로드맵의 할일(공부 외 계획)을 월간 계획으로 복사
   * @param sessionId 세션 ID
   * @param month 현재 월 (예: "2025-11")
   */
  async copyTodosFromRoadmap(sessionId: string, month?: string): Promise<{ copied: number; message: string }> {
    const response = await fetch(`${MONTHLY_PLANS_BASE}/copy-other-plans-from-roadmap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, month }),
    });

    if (!response.ok) {
      throw new Error('할일 복사 실패');
    }

    const result = await response.json();
    return {
      copied: result.copied || 0,
      message: result.message || ''
    };
  }
};

/**
 * SubjectContent 전용 API (방식 A: 개별 업데이트)
 */
export const subjectContentsApi = {
  /**
   * 세션의 모든 SubjectContent 조회
   */
  async getAll(sessionId: string): Promise<SubjectContent[]> {
    const response = await fetch(`${SUBJECT_CONTENTS_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('SubjectContent 조회 실패:', response.status);
      return [];
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * SubjectContent 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: SubjectContent[]): Promise<void> {
    console.log('[SubjectContent] 저장 시도:', data.length, '개', data);
    const response = await fetch(SUBJECT_CONTENTS_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[SubjectContent] 저장 실패:', response.status, errorText);
      throw new Error('SubjectContent 저장 실패');
    }
    console.log('[SubjectContent] 저장 성공');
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
  planType: 'daily', // 기본값: daily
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
export const createDefaultSubjectContent = (monthlyPlanId: string, date?: string): SubjectContent => ({
  id: uuidv4(),
  monthlyPlanId,
  date: date || null,
  subject: '',
  textbook: '',
  learningContent: '',
  allocatedDuration: null,
  sourceSubjectStudyId: undefined,
  sourceRoadmapOtherPlanId: undefined,
  planContent: '',
  expectedPeriodStartDate: null,
  expectedPeriodEndDate: null,
  focusItems: '',
  achievementStrategy: '',
  thingsToGiveUp: ''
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
