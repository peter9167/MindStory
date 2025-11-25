import { v4 as uuidv4 } from 'uuid';

// ==================== 타입 정의 ====================

export interface StudyGoal {
  id: string;
  sessionId: string;
  userId: string;
  sessionName: string;
  sessionGoal: string;
  sessionStartDate: string;
  sessionEndDate: string;
  targetRank: string;
  totalSubjectScore: string;
  strategicSubjectScore: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DailySubjectStudy {
  id: string;
  sessionId: string;
  userId: string;
  subject: string;
  isCustomSubject: boolean;
  textbook: string;
  publisher: string;
  learningContent: string;
  studyChapters: string;
  studyPages: string;
  allocatedDuration: number | null; // Int (분 단위, 할당 시간)
  dailyGoal: number | null; // Int (분 단위, 하루 목표 시간)
  studyDate?: string[]; // 학습 날짜 배열 (YYYY-MM-DD 형식)
  createdAt: Date;
  updatedAt: Date;
}

// 하위 호환성을 위한 alias
export type SubjectStudy = DailySubjectStudy;

export interface RoadmapOtherPlan {
  id: string;
  sessionId: string;
  userId: string;
  planContent: string;
  expectedPeriodStartDate: string | null;
  expectedPeriodEndDate: string | null;
  focusItems: string;
  achievementStrategy: string;
  thingsToGiveUp: string;
  createdAt: Date;
  updatedAt: Date;
}

// ==================== Study Goal API (Auto-save 지원) ====================

const STUDY_GOAL_BASE = '/api/time-management/learning-roadmap/study-goals';

export const studyGoalApi = {
  /**
   * Study Goal 조회 (단일 객체)
   */
  async get(sessionId: string): Promise<StudyGoal | null> {
    const response = await fetch(`${STUDY_GOAL_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Study Goal 조회 실패:', response.status);
      return null;
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * Study Goal 조회 (Auto-save용 배열 반환)
   */
  async getAll(sessionId: string): Promise<StudyGoal[]> {
    const response = await fetch(`${STUDY_GOAL_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Study Goal 조회 실패:', response.status);
      return [];
    }

    const result = await response.json();
    const goal = result.data;
    return goal ? [goal] : [];
  },

  /**
   * Study Goal 생성/업데이트
   */
  async createOrUpdate(data: {
    sessionId: string;
    targetRank: string;
    totalSubjectScore: string;
    strategicSubjectScore: string;
  }): Promise<StudyGoal> {
    const response = await fetch(STUDY_GOAL_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Study Goal 저장 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * Study Goal 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: StudyGoal[]): Promise<void> {
    if (data.length === 0) {
      // 데이터가 없으면 아무것도 하지 않음 (삭제 안 함)
      return;
    }

    const goal = data[0]; // 배열의 첫 항목만 사용
    const response = await fetch(STUDY_GOAL_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        sessionId,
        sessionName: goal.sessionName || '',
        sessionGoal: goal.sessionGoal || '',
        sessionStartDate: goal.sessionStartDate || '',
        sessionEndDate: goal.sessionEndDate || '',
        targetRank: goal.targetRank || '',
        totalSubjectScore: goal.totalSubjectScore || '',
        strategicSubjectScore: goal.strategicSubjectScore || ''
      }),
    });

    if (!response.ok) {
      throw new Error('Study Goal 저장 실패');
    }
  }
};

/**
 * 기본 StudyGoal 생성 함수
 */
export function createDefaultStudyGoal(): StudyGoal {
  return {
    id: uuidv4(),
    sessionId: '',
    userId: '',
    sessionName: '',
    sessionGoal: '',
    sessionStartDate: '',
    sessionEndDate: '',
    targetRank: '',
    totalSubjectScore: '',
    strategicSubjectScore: '',
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * Study Goal 검증 함수
 */
export function validateStudyGoals(items: StudyGoal[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0 && items[0] !== null;
  const missingItems: string[] = [];

  // 학습 목표는 선택사항이므로 데이터가 없어도 valid
  if (!hasData) {
    return { hasData: false, isValid: true, missingItems: [] };
  }

  const goal = items[0];

  // 필수 필드 검증 (모두 선택사항)
  // 학습 목표는 사용자가 원하는 만큼만 입력하면 됨

  return {
    hasData,
    isValid: true, // 학습 목표는 항상 유효
    missingItems
  };
}

// ==================== Daily Subject Study API (배열) ====================

const DAILY_SUBJECT_STUDY_BASE = '/api/time-management/learning-roadmap/daily-subject-studies';

export const dailySubjectStudyApi = {
  /**
   * 세션의 모든 Daily Subject Study 조회
   */
  async getAll(sessionId: string): Promise<DailySubjectStudy[]> {
    const response = await fetch(`${DAILY_SUBJECT_STUDY_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Daily Subject Study 조회 실패:', response.status);
      return [];
    }

    const result = await response.json();
    return result.data || [];
  },

  /**
   * Daily Subject Study 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: DailySubjectStudy[]): Promise<void> {
    console.log('[dailySubjectStudyApi] 📤 saveAll 호출:', {
      sessionId,
      dataLength: data.length,
      data,
      timestamp: new Date().toISOString()
    });

    const response = await fetch(DAILY_SUBJECT_STUDY_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    console.log('[dailySubjectStudyApi] 📥 saveAll 응답:', {
      status: response.status,
      ok: response.ok
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[dailySubjectStudyApi] ❌ saveAll 실패:', errorData);
      throw new Error('Daily Subject Study 저장 실패');
    }

    const result = await response.json();
    console.log('[dailySubjectStudyApi] ✅ saveAll 성공:', result);
  }
};

// 하위 호환성을 위한 alias
export const subjectStudyApi = dailySubjectStudyApi;

/**
 * 기본 DailySubjectStudy 생성 함수
 */
export function createDefaultSubjectStudy(): DailySubjectStudy {
  return {
    id: uuidv4(),
    sessionId: '',
    userId: '',
    subject: '',
    isCustomSubject: false,
    textbook: '',
    publisher: '',
    learningContent: '',
    studyChapters: '',
    studyPages: '',
    allocatedDuration: null,
    dailyGoal: null,
    studyDate: [],
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * Subject Study 검증 함수
 */
export function validateSubjectStudies(items: SubjectStudy[]): {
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
    if (!item.subject?.trim()) {
      missingItems.push(`${index + 1}번째 행: 과목이 필요합니다.`);
    }
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
}

// ==================== Roadmap Other Plan API (배열) ====================

const ROADMAP_OTHER_PLAN_BASE = '/api/time-management/learning-roadmap/study-plans';

export const roadmapOtherPlanApi = {
  /**
   * 세션의 모든 Roadmap Other Plan 조회
   */
  async getAll(sessionId: string): Promise<RoadmapOtherPlan[]> {
    const response = await fetch(`${ROADMAP_OTHER_PLAN_BASE}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Roadmap Other Plan 조회 실패:', response.status);
      return [];
    }

    const result = await response.json();
    const data = result.data || [];
    // 날짜는 이미 YYYY-MM-DD 문자열 형식이므로 변환 불필요
    return data;
  },

  /**
   * Roadmap Other Plan 전체 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: RoadmapOtherPlan[]): Promise<void> {
    const response = await fetch(ROADMAP_OTHER_PLAN_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    if (!response.ok) {
      throw new Error('Roadmap Other Plan 저장 실패');
    }
  }
};

/**
 * 기본 Roadmap Other Plan 생성 함수
 */
export function createDefaultRoadmapOtherPlan(): RoadmapOtherPlan {
  return {
    id: uuidv4(),
    sessionId: '',
    userId: '',
    planContent: '',
    expectedPeriodStartDate: null,
    expectedPeriodEndDate: null,
    focusItems: '',
    achievementStrategy: '',
    thingsToGiveUp: '',
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * Roadmap Other Plan 검증 함수
 */
export function validateRoadmapOtherPlans(items: RoadmapOtherPlan[]): {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
} {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  items.forEach((item, index) => {
    if (!item.planContent?.trim()) missingItems.push(`${index + 1}번째 계획: 내용이 비어있습니다`);
    if (!item.expectedPeriodStartDate) missingItems.push(`${index + 1}번째 계획: 시작일이 비어있습니다`);
    if (!item.expectedPeriodEndDate) missingItems.push(`${index + 1}번째 계획: 종료일이 비어있습니다`);

    // 날짜 유효성 체크 (YYYY-MM-DD 형식은 문자열 비교 가능)
    if (item.expectedPeriodStartDate && item.expectedPeriodEndDate) {
      if (item.expectedPeriodStartDate > item.expectedPeriodEndDate) {
        missingItems.push(`${index + 1}번째 계획: 시작일이 종료일보다 늦습니다`);
      }
    }
  });

  return {
    hasData,
    isValid: hasData && missingItems.length === 0,
    missingItems
  };
}


// ==================== 기존 호환성 유지 ====================

export interface LearningRoadmapData {
  studyGoal: StudyGoal | null;
  subjectStudies: SubjectStudy[];
  otherPlans: RoadmapOtherPlan[];
}

//===========================================
// 통합 로드 결과 타입 (useAutoSave용 배열 형태)
//===========================================
export interface AllLearningRoadmapData {
  studyGoals: StudyGoal[];
  subjectStudies: SubjectStudy[];
  studyPlans: RoadmapOtherPlan[];
}

//===========================================
// 통합 로드 API (한 번의 요청으로 모든 데이터 가져오기, useAutoSave용)
//===========================================
export const loadAllLearningRoadmapData = async (sessionId: string): Promise<AllLearningRoadmapData> => {
  try {
    // 단일 API 호출로 모든 데이터 가져오기
    const response = await fetch(
      `/api/time-management/learning-roadmap?sessionId=${sessionId}`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      console.error('[loadAllLearningRoadmapData] API 응답 실패:', response.status);
      return {
        studyGoals: [],
        subjectStudies: [],
        studyPlans: [],
      };
    }

    const result = await response.json();
    const data = result.data;

    // 데이터가 없으면 빈 배열 반환
    if (!data) {
      return {
        studyGoals: [],
        subjectStudies: [],
        studyPlans: [],
      };
    }

    return {
      // studyGoal이 단일 객체이면 배열로 변환
      studyGoals: data.studyGoal ? [data.studyGoal] : [],
      subjectStudies: data.subjectStudies || [],
      studyPlans: data.otherPlans || [],
    };
  } catch (error) {
    console.error('[loadAllLearningRoadmapData] 로드 실패:', error);
    return {
      studyGoals: [],
      subjectStudies: [],
      studyPlans: [],
    };
  }
};

/**
 * 학습 로드맵 전체 조회 (호환성 유지)
 */
export const learningRoadmapApi = {
  async get(sessionId: string): Promise<LearningRoadmapData> {
    const [studyGoal, subjectStudies, otherPlans] = await Promise.all([
      studyGoalApi.get(sessionId),
      subjectStudyApi.getAll(sessionId),
      roadmapOtherPlanApi.getAll(sessionId)
    ]);

    return {
      studyGoal,
      subjectStudies,
      otherPlans
    };
  },

  /**
   * 학습 로드맵 삭제 (전체)
   */
  async delete(sessionId: string): Promise<void> {
    const response = await fetch(`/api/time-management/learning-roadmap?sessionId=${sessionId}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('학습 로드맵 삭제 실패');
    }
  }
};
