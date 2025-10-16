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

// 검증 함수
export const validateStudySubjects = (items: StudySubject[]) => {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  // 데이터가 없을 때 명확한 메시지 추가
  if (!hasData) {
    missingItems.push('최소 1개 이상의 과목을 추가해주세요.');
    return { hasData: false, isValid: false, missingItems };
  }

  items.forEach((item, index) => {
    // 문자열 필드 검증
    if (!item.subject?.trim()) {
      missingItems.push(`${index + 1}번째 항목: 과목명이 비어있습니다`);
    }
    if (!item.textbook?.trim()) {
      missingItems.push(`${index + 1}번째 항목: 교재명이 비어있습니다`);
    }
    if (!item.purpose?.trim()) {
      missingItems.push(`${index + 1}번째 항목: 목적이 비어있습니다`);
    }

    // 숫자 필드 검증 (weeklyHours는 Int, 0이면 에러)
    if (item.weeklyHours === null || item.weeklyHours === undefined || item.weeklyHours === 0) {
      missingItems.push(`${index + 1}번째 항목: 주간 평균시간이 비어있습니다`);
    }

    // Select 필드 검증
    if (!item.priority) {
      missingItems.push(`${index + 1}번째 항목: 우선순위가 선택되지 않았습니다`);
    }

    if (!item.rolePerformance?.trim()) {
      missingItems.push(`${index + 1}번째 항목: 역할 수행이 비어있습니다`);
    }

    // learningPeriod는 선택사항 (기본값: "1주")
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
};