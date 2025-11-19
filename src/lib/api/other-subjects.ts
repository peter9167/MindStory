import { v4 as uuidv4 } from 'uuid';

export interface OtherSubject {
  id: string;
  strategicSelectionId: string;
  subjectName: string;
  score: number | null;
  gradeLevel: string;
  tablePosition: 'left' | 'right';
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateOtherSubjectData {
  subjectName: string;
  score?: number | null;
  gradeLevel?: string;
}

const BASE_URL = '/api/time-management/other-subjects';

export const otherSubjectApi = {
  /**
   * 세션의 모든 OtherSubject 조회
   */
  async getAll(sessionId: string): Promise<OtherSubject[]> {
    const response = await fetch(`${BASE_URL}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('OtherSubject 조회 실패:', response.status);
      return []; // 에러 시 빈 배열 반환
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 개별 OtherSubject 조회
   */
  async getById(id: string): Promise<OtherSubject> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('OtherSubject 조회 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * OtherSubject 생성
   */
  async create(data: CreateOtherSubjectData & { sessionId: string }): Promise<OtherSubject> {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('OtherSubject 생성 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * OtherSubject 수정
   */
  async update(id: string, data: Partial<CreateOtherSubjectData>): Promise<OtherSubject> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('OtherSubject 수정 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * OtherSubject 삭제
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('OtherSubject 삭제 실패');
    }
  },

  /**
   * 배열 데이터 일괄 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: OtherSubject[]): Promise<void> {
    const response = await fetch(BASE_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'OtherSubject 저장 실패');
    }
  }
};

/**
 * 기본 OtherSubject 생성 함수
 */
export function createDefaultOtherSubject(tablePosition: 'left' | 'right' = 'left'): OtherSubject {
  return {
    id: uuidv4(),
    strategicSelectionId: '',
    subjectName: '',
    score: null,
    gradeLevel: '',
    tablePosition,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * OtherSubject 검증 함수
 */
export function validateOtherSubjects(items: OtherSubject[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  if (!hasData) {
    missingItems.push('최소 1개 이상의 과목이 필요합니다.');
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
