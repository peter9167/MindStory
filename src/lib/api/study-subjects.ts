// StudySubject 타입 정의 (기존 타입과 일치)
export interface StudySubject {
  id: string;
  subject: string;
  textbook: string;
  purpose: string;
  priority: '높음' | '보통' | '낮음';
  weeklyHours: number;
  periodStartDate: Date | null;
  periodEndDate: Date | null;
  progressStatus: '' | '현재까지' | '종료';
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
  weeklyHours: 0,
  periodStartDate: new Date(),
  periodEndDate: null,
  progressStatus: '현재까지',
  rolePerformance: '스스로'
});

// 검증 함수
export const validateStudySubjects = (items: StudySubject[]) => {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  items.forEach((item, index) => {
    if (!item.subject?.trim()) missingItems.push(`${index + 1}번째 항목의 과목명`);
    if (!item.textbook?.trim()) missingItems.push(`${index + 1}번째 항목의 교재명`);
    if (!item.purpose?.trim()) missingItems.push(`${index + 1}번째 항목의 목적`);
    if (!item.periodStartDate) missingItems.push(`${index + 1}번째 항목의 시작일`);
    if (!item.periodEndDate) missingItems.push(`${index + 1}번째 항목의 종료일`);
  });

  return {
    hasData,
    isValid: hasData && missingItems.length === 0,
    missingItems
  };
};