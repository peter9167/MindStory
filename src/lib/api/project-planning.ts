import { v4 as uuidv4 } from 'uuid';
import { formatDateFromLocal } from '@/utils/dayjs';

// ProjectBasicInfo 타입 정의
export interface ProjectBasicInfo {
  id: string;
  projectName: string;
  strategy: string;
}

// ProjectGoal 타입 정의
export interface ProjectGoal {
  id: string;
  category: string | null;
  goal: string;
  confirmed: boolean;
}

// StudyPlan 타입 정의
export interface StudyPlan {
  id: string;
  subject: string;
  learningContent: string;
  targetGoal: string;
  resources: string;
  expectedHours: number | null;
  confirmed: boolean;
}

// OtherPlan 타입 정의
export interface OtherPlan {
  id: string;
  planContent: string;
  expectedPeriodStartDate: Date | null;
  expectedPeriodEndDate: Date | null;
  confirmed: boolean;
}

import { apiRequest } from './common';

// 모든 API가 동일한 endpoint를 사용하므로 loadAllProjectData 함수 제거

// ProjectGoal API 함수들
export const projectGoalsApi = {
  // 모든 ProjectGoal 가져오기
  getAll: async (sessionId: string): Promise<ProjectGoal[]> => {
    try {
      const endpoint = sessionId ? `/project-goals?sessionId=${sessionId}` : '/project-goals';
      const response = await apiRequest<{ success: boolean; data?: ProjectGoal[]; message?: string }>(endpoint);

      if (!response.success) {
        throw new Error(response.message || '프로젝트 목표를 불러오는데 실패했습니다.');
      }

      // 새로운 독립적인 엔드포인트에서 직접 data 반환
      return response.data || [];
    } catch (error) {
      console.error('ProjectGoal 로드 실패:', error);
      return [];
    }
  },

  // 전체 저장 (Auto-save용)
  saveAll: async (sessionId: string, data: ProjectGoal[]): Promise<void> => {
    const response = await fetch('/api/time-management/project-goals', {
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

// StudyPlan API 함수들
export const studyPlansApi = {
  // 모든 StudyPlan 가져오기
  getAll: async (sessionId: string): Promise<StudyPlan[]> => {
    try {
      const endpoint = sessionId ? `/study-plans?sessionId=${sessionId}` : '/study-plans';
      const response = await apiRequest<{ success: boolean; data?: StudyPlan[]; message?: string }>(endpoint);

      if (!response.success) {
        throw new Error(response.message || '학습 계획을 불러오는데 실패했습니다.');
      }

      // 독립적인 study-plans API에서 직접 데이터 반환 (projectGoal 관계 포함)
      return response.data || [];
    } catch (error) {
      console.error('StudyPlan 로드 실패:', error);
      return [];
    }
  },

  // 전체 저장 (Auto-save용)
  saveAll: async (sessionId: string, data: StudyPlan[]): Promise<void> => {
    const response = await fetch('/api/time-management/study-plans', {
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

// OtherPlan API 함수들
export const otherPlansApi = {
  // 모든 OtherPlan 가져오기
  getAll: async (sessionId: string): Promise<OtherPlan[]> => {
    try {
      const endpoint = sessionId ? `/other-plans?sessionId=${sessionId}` : '/other-plans';
      const response = await apiRequest<{ success: boolean; data?: OtherPlan[]; message?: string }>(endpoint);

      if (!response.success) {
        throw new Error(response.message || '기타 계획을 불러오는데 실패했습니다.');
      }

      // 독립적인 other-plans API에서 직접 데이터 반환
      // 날짜 필드를 Date 객체로 변환
      const data = response.data || [];
      return data.map(item => ({
        ...item,
        expectedPeriodStartDate: item.expectedPeriodStartDate ? new Date(item.expectedPeriodStartDate) : null,
        expectedPeriodEndDate: item.expectedPeriodEndDate ? new Date(item.expectedPeriodEndDate) : null
      }));
    } catch (error) {
      console.error('OtherPlan 로드 실패:', error);
      return [];
    }
  },

  // 전체 저장 (Auto-save용)
  saveAll: async (sessionId: string, data: OtherPlan[]): Promise<void> => {
    // Date 객체를 YYYY-MM-DD 문자열로 변환
    const serializedData = data.map(item => ({
      ...item,
      expectedPeriodStartDate: item.expectedPeriodStartDate
        ? formatDateFromLocal(item.expectedPeriodStartDate)
        : null,
      expectedPeriodEndDate: item.expectedPeriodEndDate
        ? formatDateFromLocal(item.expectedPeriodEndDate)
        : null
    }));

    const response = await fetch('/api/time-management/other-plans', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data: serializedData }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '저장에 실패했습니다.');
    }
  }
};

// 기본 아이템 생성 함수들
export const createDefaultProjectGoal = (): ProjectGoal => ({
  id: uuidv4(),
  category: null,
  goal: '',
  confirmed: false
});

export const createDefaultStudyPlan = (): StudyPlan => ({
  id: uuidv4(),
  subject: '',
  learningContent: '',
  targetGoal: '',
  resources: '',
  expectedHours: null,
  confirmed: false
});

export const createDefaultOtherPlan = (): OtherPlan => ({
  id: uuidv4(),
  planContent: '',
  expectedPeriodStartDate: null,
  expectedPeriodEndDate: null,
  confirmed: false
});

// 검증 함수들
export const validateProjectGoals = (items: ProjectGoal[]) => {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  // 목표가 추가된 경우에만 각 항목 검증
  items.forEach((item, index) => {
    if (!item.category?.trim()) missingItems.push(`${index + 1}번째 목표: 카테고리가 비어있습니다`);
    if (!item.goal?.trim()) missingItems.push(`${index + 1}번째 목표: 목표가 비어있습니다`);
  });

  return {
    hasData,
    isValid: missingItems.length === 0,  // 빈 배열도 유효
    missingItems
  };
};

export const validateStudyPlans = (items: StudyPlan[]) => {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  items.forEach((item, index) => {
    if (!item.subject?.trim()) missingItems.push(`${index + 1}번째 계획: 과목이 비어있습니다`);
    if (!item.learningContent?.trim()) missingItems.push(`${index + 1}번째 계획: 학습 내용이 비어있습니다`);
    if (!item.targetGoal?.trim()) missingItems.push(`${index + 1}번째 계획: 도달 목표가 비어있습니다`);
    if (!item.resources?.trim()) missingItems.push(`${index + 1}번째 계획: 활용 자원이 비어있습니다`);
    if (!item.expectedHours) missingItems.push(`${index + 1}번째 계획: 예상 시간이 비어있습니다`);
  });

  return {
    hasData,
    isValid: hasData && missingItems.length === 0,
    missingItems
  };
};

export const validateOtherPlans = (items: OtherPlan[]) => {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  items.forEach((item, index) => {
    if (!item.planContent?.trim()) missingItems.push(`${index + 1}번째 계획: 내용이 비어있습니다`);
    if (!item.expectedPeriodStartDate) missingItems.push(`${index + 1}번째 계획: 시작일이 비어있습니다`);
    if (!item.expectedPeriodEndDate) missingItems.push(`${index + 1}번째 계획: 종료일이 비어있습니다`);

    // 날짜 유효성 체크
    if (item.expectedPeriodStartDate && item.expectedPeriodEndDate) {
      const startDate = new Date(item.expectedPeriodStartDate);
      const endDate = new Date(item.expectedPeriodEndDate);
      if (startDate > endDate) {
        missingItems.push(`${index + 1}번째 계획: 시작일이 종료일보다 늦습니다`);
      }
    }
  });

  return {
    hasData,
    isValid: hasData && missingItems.length === 0,
    missingItems
  };
};

//===========================================
// ProjectBasicInfo API
//===========================================
export const projectBasicInfoApi = {
  getAll: async (sessionId: string): Promise<ProjectBasicInfo[]> => {
    try {
      // 직접 projectPlan 테이블에서 가져오기 (배치 API와 동일한 테이블)
      const endpoint = sessionId ? `/project-plans?sessionId=${sessionId}` : '/project-plans';
      const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint);

      if (!response.success) {
        throw new Error(response.message || '프로젝트 계획을 불러오는데 실패했습니다.');
      }

      // projectPlan 데이터가 있으면 배열로 반환 (API는 data 바로 아래 projectPlan을 반환)
      if (response.data) {
        return [{
          id: response.data.id || '1',
          projectName: response.data.projectName || '',
          strategy: response.data.strategy || ''
        }];
      }

      return [];
    } catch (error) {
      console.error('프로젝트 기본 정보 로드 실패:', error);
      return [];
    }
  },

  // 전체 저장 (Auto-save용)
  saveAll: async (sessionId: string, data: ProjectBasicInfo[]): Promise<void> => {
    // 배열의 첫 번째 항목만 사용 (단일 기본 정보)
    const basicInfo = data[0] || { projectName: '', strategy: '' };

    const response = await fetch('/api/time-management/project-plans', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data: basicInfo }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('[ProjectBasicInfo saveAll] Server error:', error);
      console.error('[ProjectBasicInfo saveAll] Request data:', { sessionId, data: basicInfo });
      throw new Error(error.message || '저장에 실패했습니다.');
    }
  }
};

//===========================================
// 기본 항목 생성 함수들
//===========================================
export const createDefaultProjectBasicInfo = (): ProjectBasicInfo => ({
  id: uuidv4(),
  projectName: '',
  strategy: ''
});

//===========================================
// 검증 함수들
//===========================================
export const validateProjectBasicInfo = (items: ProjectBasicInfo[]) => {
  const hasData = items.length > 0 && !!items[0]?.projectName?.trim();
  const missingItems: string[] = [];

  if (items.length > 0 && items[0]) {
    const item = items[0];
    if (!item.projectName?.trim()) missingItems.push('프로젝트명이 비어있습니다');
    if (!item.strategy?.trim()) missingItems.push('전략이 비어있습니다');
  }

  return {
    hasData,
    isValid: hasData && missingItems.length === 0,
    missingItems
  };
};

//===========================================
// 프로젝트 계획 전체 저장 API
//===========================================
export const projectPlansApi = {
  // 프로젝트 계획 전체 저장 (목표 + 학습 계획 + 기타 계획)
  save: async (data: {
    projectName: string;
    projectGoal?: string;
    strategy: string;
    projectGoals: ProjectGoal[];
    studyPlans: StudyPlan[];
    otherPlans: OtherPlan[];
    sessionId?: string;
  }): Promise<any> => {
    const endpoint = '/time-management/project-plans';
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint, {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        sessionId: data.sessionId || null
      }),
    });

    if (!response.success) {
      throw new Error(response.message || '프로젝트 계획 저장에 실패했습니다.');
    }

    return response.data;
  },

  // 프로젝트 계획 전체 조회
  get: async (sessionId: string): Promise<any> => {
    const endpoint = `/time-management/project-plans?sessionId=${sessionId}`;
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint);

    if (!response.success) {
      throw new Error(response.message || '프로젝트 계획을 불러오는데 실패했습니다.');
    }

    return response.data;
  }
};