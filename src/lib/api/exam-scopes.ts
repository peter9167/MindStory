import { v4 as uuidv4 } from 'uuid';

export interface ExamScope {
  id: string;
  strategicSelectionId: string;
  subjectName: string;
  expectedScope: string;
  pageCount: number | null;
  studyMaterials: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateExamScopeData {
  subjectName: string;
  expectedScope?: string;
  pageCount?: number | null;
  studyMaterials?: string | null;
}

const BASE_URL = '/api/time-management/exam-scopes';

export const examScopeApi = {
  /**
   * 세션의 모든 ExamScope 조회
   */
  async getAll(sessionId: string, strategicSelectionId?: string | null): Promise<ExamScope[]> {
    let url = `${BASE_URL}?sessionId=${sessionId}`;
    if (strategicSelectionId) {
      url += `&strategicSelectionId=${strategicSelectionId}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('ExamScope 조회 실패:', response.status);
      return []; // 에러 시 빈 배열 반환
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 개별 ExamScope 조회
   */
  async getById(id: string): Promise<ExamScope> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('ExamScope 조회 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * ExamScope 생성
   */
  async create(data: CreateExamScopeData & { sessionId: string }): Promise<ExamScope> {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('ExamScope 생성 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * ExamScope 수정
   */
  async update(id: string, data: Partial<CreateExamScopeData>): Promise<ExamScope> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('ExamScope 수정 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * ExamScope 삭제
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('ExamScope 삭제 실패');
    }
  },

  /**
   * 배열 데이터 일괄 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: ExamScope[], strategicSelectionId?: string | null): Promise<void> {
    const response = await fetch(BASE_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data, strategicSelectionId }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'ExamScope 저장 실패');
    }
  }
};

/**
 * 기본 ExamScope 생성 함수
 */
export function createDefaultExamScope(): ExamScope {
  return {
    id: uuidv4(),
    strategicSelectionId: '',
    subjectName: '',
    expectedScope: '',
    pageCount: null,
    studyMaterials: null,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * ExamScope 검증 함수
 */
export function validateExamScopes(items: ExamScope[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  if (!hasData) {
    missingItems.push('최소 1개 이상의 시험 범위가 필요합니다.');
    return { hasData: false, isValid: false, missingItems };
  }

  items.forEach((item, index) => {
    if (!item.subjectName?.trim()) {
      missingItems.push(`${index + 1}번째 항목: 과목이 필요합니다.`);
    }
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
}
