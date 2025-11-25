import { v4 as uuidv4 } from 'uuid';

export interface StrategicSubject {
  id: string;
  strategicSelectionId: string;
  subjectName: string;
  score: string | null;
  gradeLevel: string;
  grade: string | null;
  semester: string | null;
  examType: string | null;
  tablePosition: 'left' | 'right';
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStrategicSubjectData {
  subjectName: string;
  score?: string | null;
  gradeLevel?: string;
  grade?: string | null;
  semester?: string | null;
  examType?: string | null;
}

const BASE_URL = '/api/time-management/strategic-subjects';

export const strategicSubjectApi = {
  /**
   * 세션의 모든 StrategicSubject 조회
   */
  async getAll(sessionId: string, strategicSelectionId?: string | null): Promise<StrategicSubject[]> {
    let url = `${BASE_URL}?sessionId=${sessionId}`;
    if (strategicSelectionId) {
      url += `&strategicSelectionId=${strategicSelectionId}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('StrategicSubject 조회 실패:', response.status);
      return []; // 에러 시 빈 배열 반환
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * 개별 StrategicSubject 조회
   */
  async getById(id: string): Promise<StrategicSubject> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('StrategicSubject 조회 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubject 생성
   */
  async create(data: CreateStrategicSubjectData & { sessionId: string }): Promise<StrategicSubject> {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('StrategicSubject 생성 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubject 수정
   */
  async update(id: string, data: Partial<CreateStrategicSubjectData>): Promise<StrategicSubject> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('StrategicSubject 수정 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubject 삭제
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('StrategicSubject 삭제 실패');
    }
  },

  /**
   * 배열 데이터 일괄 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: StrategicSubject[], strategicSelectionId?: string | null): Promise<void> {
    console.log('[strategicSubjectApi] 📤 saveAll 호출:', {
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

    console.log('[strategicSubjectApi] 📥 saveAll 응답:', {
      status: response.status,
      ok: response.ok
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[strategicSubjectApi] ❌ saveAll 실패:', errorData);
      throw new Error(errorData.message || 'StrategicSubject 저장 실패');
    }

    const result = await response.json();
    console.log('[strategicSubjectApi] ✅ saveAll 성공:', result);
  }
};

/**
 * 기본 StrategicSubject 생성 함수
 */
export function createDefaultStrategicSubject(tablePosition: 'left' | 'right' = 'left'): StrategicSubject {
  return {
    id: uuidv4(),
    strategicSelectionId: '',
    subjectName: '',
    score: null,
    gradeLevel: '',
    grade: null,
    semester: null,
    examType: null,
    tablePosition,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * StrategicSubject 검증 함수
 */
export function validateStrategicSubjects(items: StrategicSubject[]): {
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

//===========================================
// 통합 로드 결과 타입
//===========================================
import type { StrategicSubjectPlan } from './strategic-subject-plans';
import type { OtherSubject } from './other-subjects';
import type { ExamScope } from './exam-scopes';
import type { StrategicSubjectSelection } from './strategic-subject-selections';

export interface AllStrategicSubjectData {
  basicInfo: StrategicSubjectSelection | null;
  strategicSubjects: StrategicSubject[];
  strategicPlans: StrategicSubjectPlan[];
  otherSubjects: OtherSubject[];
  examScopes: ExamScope[];
}

//===========================================
// 통합 로드 API (한 번의 요청으로 모든 데이터 가져오기)
//===========================================
export const loadAllStrategicSubjectData = async (sessionId: string): Promise<AllStrategicSubjectData> => {
  try {
    // 단일 API 호출로 모든 데이터 가져오기 (includeAll=true)
    const response = await fetch(
      `/api/time-management/strategic-subject-selections?sessionId=${sessionId}&includeAll=true`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      console.error('[loadAllStrategicSubjectData] API 응답 실패:', response.status);
      return {
        basicInfo: null,
        strategicSubjects: [],
        strategicPlans: [],
        otherSubjects: [],
        examScopes: [],
      };
    }

    const result = await response.json();
    const data = result.data;

    // 데이터가 없으면 빈 배열 반환
    if (!data) {
      return {
        basicInfo: null,
        strategicSubjects: [],
        strategicPlans: [],
        otherSubjects: [],
        examScopes: [],
      };
    }

    // 기본 정보 추출 (관계 데이터 제외)
    const basicInfo: StrategicSubjectSelection = {
      id: data.id,
      userId: data.userId || '',
      sessionId: data.sessionId,
      gradeLevel: data.gradeLevel,
      semester: data.semester,
      examType: data.examType,
      educationStage: data.educationStage,
      ratingSystem: data.ratingSystem,
      otherSubjectsText: data.otherSubjectsText,
      totalScore: data.totalScore,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };

    return {
      basicInfo,
      strategicSubjects: data.strategicSubjects || [],
      strategicPlans: data.strategicSubjectPlans || [],
      otherSubjects: data.otherSubjects || [],
      examScopes: data.examScopes || [],
    };
  } catch (error) {
    console.error('[loadAllStrategicSubjectData] 로드 실패:', error);
    return {
      basicInfo: null,
      strategicSubjects: [],
      strategicPlans: [],
      otherSubjects: [],
      examScopes: [],
    };
  }
};
