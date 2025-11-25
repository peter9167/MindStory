import { v4 as uuidv4 } from 'uuid';

export interface StrategicSubjectPlan {
  id: string;
  strategicSelectionId: string;
  rankOrder: number;
  strategicSubject: string;
  subjectName: string;
  targetScore: number | null;
  gradeTarget: string;
  studyMaterials: string | null;
  supportResources: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStrategicSubjectPlanData {
  rankOrder?: number;
  strategicSubject?: string;
  subjectName: string;
  targetScore?: number | null;
  gradeTarget?: string;
  studyMaterials?: string | null;
  supportResources?: string | null;
}

const BASE_URL = '/api/time-management/strategic-subject-plans';

export const strategicSubjectPlanApi = {
  /**
   * 세션의 모든 StrategicSubjectPlan 조회
   */
  async getAll(sessionId: string, strategicSelectionId?: string | null): Promise<StrategicSubjectPlan[]> {
    let url = `${BASE_URL}?sessionId=${sessionId}`;
    if (strategicSelectionId) {
      url += `&strategicSelectionId=${strategicSelectionId}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('StrategicSubjectPlan 조회 실패:', response.status);
      return []; // 에러 시 빈 배열 반환
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 개별 StrategicSubjectPlan 조회
   */
  async getById(id: string): Promise<StrategicSubjectPlan> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('StrategicSubjectPlan 조회 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubjectPlan 생성
   */
  async create(data: CreateStrategicSubjectPlanData & { sessionId: string }): Promise<StrategicSubjectPlan> {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('StrategicSubjectPlan 생성 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubjectPlan 수정
   */
  async update(id: string, data: Partial<CreateStrategicSubjectPlanData>): Promise<StrategicSubjectPlan> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('StrategicSubjectPlan 수정 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubjectPlan 삭제
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('StrategicSubjectPlan 삭제 실패');
    }
  },

  /**
   * 배열 데이터 일괄 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: StrategicSubjectPlan[], strategicSelectionId?: string | null): Promise<void> {
    console.log('[strategicSubjectPlanApi] 📤 saveAll 호출:', {
      sessionId,
      dataLength: data.length,
      strategicSelectionId,
      data,
      timestamp: new Date().toISOString()
    });

    const response = await fetch(BASE_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data, strategicSelectionId }),
    });

    console.log('[strategicSubjectPlanApi] 📥 saveAll 응답:', {
      status: response.status,
      ok: response.ok
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[strategicSubjectPlanApi] ❌ saveAll 실패:', errorData);
      throw new Error(errorData.message || 'StrategicSubjectPlan 저장 실패');
    }

    const result = await response.json();
    console.log('[strategicSubjectPlanApi] ✅ saveAll 성공:', result);
  }
};

/**
 * 기본 StrategicSubjectPlan 생성 함수
 */
export function createDefaultStrategicSubjectPlan(): StrategicSubjectPlan {
  return {
    id: uuidv4(),
    strategicSelectionId: '',
    rankOrder: 1,
    strategicSubject: '',
    subjectName: '',
    targetScore: null,
    gradeTarget: '',
    studyMaterials: null,
    supportResources: null,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * StrategicSubjectPlan 검증 함수
 */
export function validateStrategicSubjectPlans(items: StrategicSubjectPlan[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  if (!hasData) {
    missingItems.push('최소 1개 이상의 전략과목이 필요합니다.');
    return { hasData: false, isValid: false, missingItems };
  }

  items.forEach((item, index) => {
    if (!item.subjectName?.trim()) {
      missingItems.push(`${index + 1}번째 행: 과목이 필요합니다.`);
    }
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
}
