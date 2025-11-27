import { v4 as uuidv4 } from 'uuid';
import type { StudySubject } from '@/types/time-management';

// 통합 로드 타입 정의
export interface StudyStatusData {
  studySubjects: StudySubject[];
}

// 통합 로드 함수
export const loadAllStudyStatusData = async (sessionId: string): Promise<StudyStatusData> => {
  try {
    const response = await fetch(`/api/time-management/study-subjects?sessionId=${sessionId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || !result.data) {
      return { studySubjects: [] };
    }

    return { studySubjects: result.data };
  } catch (error) {
    console.error('[loadAllStudyStatusData] 로드 실패:', error);
    return { studySubjects: [] };
  }
};

// StudySubject API 함수들
export const studySubjectApi = {
  // 모든 StudySubject 가져오기
  getAll: async (sessionId: string): Promise<StudySubject[]> => {
    try {
      const response = await fetch(`/api/time-management/study-subjects?sessionId=${sessionId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      if (!result.success || !result.data) {
        throw new Error(result.message || '학습 현황을 불러오는데 실패했습니다.');
      }

      // DB에서 받은 데이터를 그대로 반환 (weeklyHours는 이미 Int 타입)
      return result.data;
    } catch (error) {
      return [];
    }
  },

  // 전체 저장 (Auto-save용)
  saveAll: async (sessionId: string, data: StudySubject[]): Promise<void> => {
    const response = await fetch('/api/time-management/study-subjects', {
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

// 기본 아이템 생성 함수
export const createDefaultStudySubject = (): StudySubject => ({
  id: uuidv4(),
  subject: '',
  textbookName: '',
  publisher: null,
  purpose: '',
  priority: null,
  weeklyHours: null,
  learningPeriod: null,
  rolePerformance: null
});

// Zod 검증 함수 re-export
export { validateStudySubjects } from '@/lib/validations/study-subject';