// StudySubject 타입 정의
export interface StudySubject {
  id: string;
  subject: string;
  textbook: string;
  purpose: string;
  priority: '높음' | '보통' | '낮음';
  weeklyHours: number | null; // Int (분 단위)
  learningPeriod: '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상' | null;
  rolePerformance: string;
}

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
      console.error('StudySubject 로드 실패:', error);
      return [];
    }
  }
};

// 기본 아이템 생성 함수
export const createDefaultStudySubject = (): StudySubject => ({
  id: `temp-${Date.now()}`,
  subject: '',
  textbook: '',
  purpose: '',
  priority: '보통',
  weeklyHours: null,
  learningPeriod: '1주',
  rolePerformance: '스스로'
});

// Zod 검증 함수 re-export
export { validateStudySubjects } from '@/lib/validations/study-subject';