// 시간관리 API 클라이언트 라이브러리

import type {
  StudySubject,
  StudySubjectCreateInput,
  StudySubjectUpdateInput,
  StudySubjectResponse,
  StudySubjectListResponse,
  WeeklySchedule,
  WeeklyScheduleCreateInput,
  WeeklyScheduleListResponse,
  MonthlyPlan,
  MonthlyPlanCreateInput,
  MonthlyPlanListResponse,
} from '@/types/time-management';

const BASE_URL = '/api/time-management';

// API 요청 헬퍼 (쿠키 기반 인증 사용)
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const fullUrl = `${BASE_URL}${endpoint}`;
  const requestOptions = {
    ...options,
    credentials: 'include' as RequestCredentials, // 쿠키 기반 인증 사용
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  console.log('API 요청 시작:', {
    url: fullUrl,
    method: options.method || 'GET',
    headers: requestOptions.headers,
    body: options.body
  });

  let response: Response;
  
  try {
    response = await fetch(fullUrl, requestOptions);
    console.log('API 응답 수신:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      url: response.url,
      headers: Object.fromEntries(response.headers.entries())
    });
  } catch (networkError) {
    console.error('네트워크 오류:', {
      error: networkError,
      message: networkError instanceof Error ? networkError.message : 'Unknown error',
      stack: networkError instanceof Error ? networkError.stack : undefined
    });
    throw new Error('서버에 연결할 수 없습니다. 네트워크 연결을 확인해주세요.');
  }

  if (!response.ok) {
    let errorData = {};
    let responseText = '';
    
    try {
      // 응답 텍스트를 먼저 가져오기
      responseText = await response.text();
      console.log('Raw response text:', responseText);
      
      // JSON 파싱 시도
      if (responseText) {
        errorData = JSON.parse(responseText);
      }
    } catch (parseError) {
      console.error('JSON 파싱 실패:', parseError);
      console.error('Raw response:', responseText);
      errorData = { message: '서버 응답을 파싱할 수 없습니다.' };
    }
    
    console.error('API 에러 상세:', {
      status: response.status,
      statusText: response.statusText,
      url: response.url,
      method: options?.method || 'GET',
      requestBody: options?.body || 'No body',
      responseText: responseText,
      errorData: errorData,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    console.error('Full error context:', {
      requestUrl: fullUrl,
      requestOptions: requestOptions
    });
    
    // 상태코드별 구체적인 에러 메시지
    let errorMessage = errorData.message || `HTTP error! status: ${response.status} ${response.statusText}`;
    
    if (response.status === 0) {
      errorMessage = '네트워크 연결을 확인해주세요.';
    } else if (response.status === 401) {
      errorMessage = '인증이 필요합니다. 로그인해주세요.';
    } else if (response.status === 403) {
      errorMessage = '접근 권한이 없습니다.';
    } else if (response.status === 404) {
      errorMessage = '요청한 리소스를 찾을 수 없습니다.';
    } else if (response.status === 500) {
      errorMessage = '서버 내부 오류가 발생했습니다.';
    } else if (!responseText) {
      errorMessage = '서버로부터 응답을 받지 못했습니다.';
    }
    
    throw new Error(errorMessage);
  }

  return response.json();
}

//===========================================
// 학습 현황 (Study Subjects) API
//===========================================

export const studySubjectsApi = {
  // 학습 현황 목록 조회
  async getAll(sessionId?: string): Promise<StudySubject[]> {
    const params = new URLSearchParams();
    if (sessionId) {
      params.append('sessionId', sessionId);
    }
    
    const endpoint = `/study-subjects-simple${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<StudySubjectListResponse>(endpoint);
    if (!response.success || !response.data) {
      throw new Error(response.message || '학습 현황을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 특정 학습 현황 조회
  async getById(id: string): Promise<StudySubject> {
    const response = await apiRequest<StudySubjectResponse>(`/study-subjects/${id}`);
    if (!response.success || !response.data) {
      throw new Error(response.message || '학습 현황을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 학습 현황 추가
  async create(data: Omit<StudySubjectCreateInput, 'userId' | 'user'> & { sessionId?: string }): Promise<StudySubject> {
    const response = await apiRequest<StudySubjectResponse>('/study-subjects-simple', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '학습 현황 추가에 실패했습니다.');
    }
    return response.data;
  },

  // 학습 현황 수정
  async update(id: string, data: StudySubjectUpdateInput): Promise<StudySubject> {
    const response = await apiRequest<StudySubjectResponse>(`/study-subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '학습 현황 수정에 실패했습니다.');
    }
    return response.data;
  },

  // 학습 현황 삭제
  async delete(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean; message: string }>(`/study-subjects/${id}`, {
      method: 'DELETE',
    });
    if (!response.success) {
      throw new Error(response.message || '학습 현황 삭제에 실패했습니다.');
    }
  },
};

//===========================================
// 주간 일정표 (Weekly Schedules) API
//===========================================

export const weeklySchedulesApi = {
  // 주간 일정표 목록 조회
  async getAll(includeInactive = false, sessionId?: string): Promise<WeeklySchedule[]> {
    const params = new URLSearchParams();
    if (includeInactive) {
      params.append('includeInactive', 'true');
    }
    if (sessionId) {
      params.append('sessionId', sessionId);
    }
    
    const endpoint = `/weekly-schedules${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<WeeklyScheduleListResponse>(endpoint);
    
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 일정표를 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 주간 일정표 추가
  async create(data: any): Promise<WeeklySchedule> {
    const response = await apiRequest<{ success: boolean; data?: WeeklySchedule; message?: string }>('/weekly-schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 일정표 추가에 실패했습니다.');
    }
    return response.data;
  },
};

//===========================================
// 월간 계획 (Monthly Plans) API
//===========================================

export const monthlyPlansApi = {
  // 월간 계획 목록 조회
  async getAll(filters?: {
    year?: number;
    month?: number;
    dateFrom?: string;
    dateTo?: string;
    sessionId?: string;
  }): Promise<MonthlyPlan[]> {
    const params = new URLSearchParams();
    
    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.month) params.append('month', filters.month.toString());
    if (filters?.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.append('dateTo', filters.dateTo);
    if (filters?.sessionId) params.append('sessionId', filters.sessionId);
    
    const endpoint = `/monthly-plans${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<MonthlyPlanListResponse>(endpoint);
    
    if (!response.success || !response.data) {
      throw new Error(response.message || '월간 계획을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 월간 계획 추가
  async create(data: any): Promise<MonthlyPlan> {
    const response = await apiRequest<{ success: boolean; data?: MonthlyPlan; message?: string }>('/monthly-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '월간 계획 추가에 실패했습니다.');
    }
    return response.data;
  },

  // 월간 계획 수정
  async update(id: string, data: any): Promise<MonthlyPlan> {
    const response = await apiRequest<{ success: boolean; data?: MonthlyPlan; message?: string }>(`/monthly-plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '월간 계획 수정에 실패했습니다.');
    }
    return response.data;
  },

  // 월간 계획 삭제
  async delete(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean; message: string }>(`/monthly-plans/${id}`, {
      method: 'DELETE',
    });
    if (!response.success) {
      throw new Error(response.message || '월간 계획 삭제에 실패했습니다.');
    }
  },
};

//===========================================
// 주간 계획 행 (Weekly Plan Rows) API
//===========================================

export const weeklyPlanRowsApi = {
  // 주간 계획 행 목록 조회
  async getAll(sessionId?: string): Promise<any[]> {
    const params = new URLSearchParams();
    if (sessionId) {
      params.append('sessionId', sessionId);
    }
    
    const endpoint = `/weekly-plan-rows${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiRequest<{ success: boolean; data?: any[]; message?: string }>(endpoint);
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 계획을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 새 주간 계획 행 추가
  async create(data: any): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>('/weekly-plan-rows', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 계획 추가에 실패했습니다.');
    }
    return response.data;
  },

  // 주간 계획 행 수정
  async update(id: string, data: any): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(`/weekly-plan-rows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 계획 수정에 실패했습니다.');
    }
    return response.data;
  },

  // 주간 계획 행 삭제
  async delete(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean; message: string }>(`/weekly-plan-rows/${id}`, {
      method: 'DELETE',
    });
    if (!response.success) {
      throw new Error(response.message || '주간 계획 삭제에 실패했습니다.');
    }
  },
};

//===========================================
// 프로젝트 계획 (Project Plans) API
//===========================================

export const projectPlansApi = {
  // 프로젝트 계획 조회 (세션별)
  async get(sessionId?: string): Promise<any | null> {
    const endpoint = sessionId ? `/project-plans?sessionId=${sessionId}` : '/project-plans';
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint);
    if (!response.success) {
      throw new Error(response.message || '프로젝트 계획을 불러오는데 실패했습니다.');
    }
    return response.data;
  },

  // 프로젝트 계획 저장 (세션별)
  async save(data: {
    projectName: string;
    projectGoal?: string;
    strategy: string;
    projectGoals: any[];
    studyPlans: any[];
    otherPlans: any[];
    sessionId?: string;
  }): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>('/project-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '프로젝트 계획 저장에 실패했습니다.');
    }
    return response.data;
  },
};

//===========================================
// AI 관련 API
//===========================================

export const aiApi = {
  // AI 학습 로드맵 생성
  async generateLearningRoadmap(): Promise<any> {
    // AI API는 별도 경로이므로 BASE_URL을 사용하지 않고 직접 호출
    const response = await fetch('/api/ai/generate-learning-roadmap', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI 학습 로드맵 생성 API 에러:', response.status, errorText);
      throw new Error(`AI 학습 로드맵 생성에 실패했습니다. (${response.status})`);
    }

    const result = await response.json();
    if (!result.success || !result.data) {
      throw new Error(result.message || 'AI 학습 로드맵 생성에 실패했습니다.');
    }
    return result.data;
  },

  // AI 월간 계획 생성 (기존 데이터 기반)
  async generateMonthlyPlan(selectedMonth?: string): Promise<any> {
    // AI API는 별도 경로이므로 BASE_URL을 사용하지 않고 직접 호출
    const response = await fetch('/api/ai/generate-monthly-plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ selectedMonth })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI 월간 계획 생성 API 에러:', response.status, errorText);
      throw new Error(`AI 월간 계획 생성에 실패했습니다. (${response.status})`);
    }

    const result = await response.json();
    if (!result.success || !result.data) {
      throw new Error(result.message || 'AI 월간 계획 생성에 실패했습니다.');
    }
    return result.data;
  }
};

//===========================================
// 배치 처리 API
//===========================================

export const batchApi = {
  // 세션의 모든 데이터를 한 번에 저장
  async saveAll(data: {
    sessionId: string;
    studySubjects?: any[];
    weeklySchedules?: any[];
    monthlyPlans?: any[];
    weeklyPlanRows?: any[];
    projectPlanning?: any;
    strategicSubjects?: any;
    selfObservation?: any;
  }): Promise<any> {
    console.log('[batchApi.saveAll] 저장 요청 데이터:', data);
    
    // 프론트엔드 데이터를 DB 형식으로 변환
    const transformedData = { ...data };
    if (data.studySubjects) {
      transformedData.studySubjects = data.studySubjects.map((item: any) => {
        // ID가 temp-로 시작하는 경우 임시 ID이므로 제거
        const dbItem = item.id?.startsWith('temp-') ? 
          { ...item, id: undefined } : item;
        
        // 우선순위 변환
        if (dbItem.priority) {
          dbItem.priority = dbItem.priority === '높음' ? 'HIGH' : 
                           dbItem.priority === '보통' ? 'MEDIUM' : 'LOW';
        }
        
        return dbItem;
      });
    }
    
    console.log('[batchApi.saveAll] 변환된 데이터:', transformedData);
    
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>('/batch-save', {
      method: 'POST',
      body: JSON.stringify(transformedData),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '배치 저장에 실패했습니다.');
    }
    return response.data;
  },

  // 세션의 모든 데이터를 한 번에 로드
  async loadAll(sessionId: string): Promise<{
    session: any;
    studySubjects: any[];
    weeklySchedules: any[];
    monthlyPlans: any[];
    weeklyPlanRows: any[];
    summary: {
      studySubjectsCount: number;
      weeklySchedulesCount: number;
      monthlyPlansCount: number;
      weeklyPlanRowsCount: number;
      totalItems: number;
    };
  }> {
    const params = new URLSearchParams({ sessionId });
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(`/batch-load?${params.toString()}`);
    if (!response.success || !response.data) {
      throw new Error(response.message || '배치 로드에 실패했습니다.');
    }
    return response.data;
  },
};

//===========================================
// 유틸리티 함수들
//===========================================

// 학습 현황을 프론트엔드 형식으로 변환
export function convertStudySubjectToFrontend(subject: StudySubject) {
  return {
    id: subject.id,
    subject: subject.subject,
    textbook: subject.textbook,
    purpose: subject.purpose,
    priority: subject.priority === 'HIGH' ? '높음' as const : 
              subject.priority === 'MEDIUM' ? '보통' as const : '낮음' as const,
    weeklyHours: subject.weeklyHours,
    period: subject.period,
    rolePerformance: subject.rolePerformance,
  };
}

// 프론트엔드 형식을 DB 형식으로 변환
export function convertStudySubjectFromFrontend(frontendData: {
  subject: string;
  textbook: string;
  purpose: string;
  priority: '높음' | '보통' | '낮음';
  weeklyHours: number;
  period: string;
  rolePerformance: string;
}) {
  return {
    subject: frontendData.subject,
    textbook: frontendData.textbook,
    purpose: frontendData.purpose,
    priority: frontendData.priority === '높음' ? 'HIGH' as const :
              frontendData.priority === '보통' ? 'MEDIUM' as const : 'LOW' as const,
    weeklyHours: frontendData.weeklyHours,
    period: frontendData.period,
    rolePerformance: frontendData.rolePerformance,
  };
}

// =============================================================================
// 시간관리 세션 API
// =============================================================================

export interface TimeManagementSessionData {
  id: string;
  userId: string;
  sessionName: string;
  description?: string;
  currentStep: number;
  isCompleted: boolean;
  timeManagementCompleted: boolean;
  projectPlanningCompleted: boolean;
  fixedScheduleCompleted: boolean;
  selfObservationCompleted: boolean;
  strategicSubjectsCompleted: boolean;
  learningRoadmapCompleted: boolean;
  monthlyPlanningCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export const timeManagementSessionsApi = {
  // 모든 세션 조회
  getAll: async (): Promise<TimeManagementSessionData[]> => {
    const response = await fetch('/api/time-management/sessions');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  },

  // 특정 세션 조회
  get: async (sessionId: string): Promise<TimeManagementSessionData> => {
    const response = await fetch(`/api/time-management/sessions/${sessionId}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  },

  // 새 세션 생성
  create: async (data: {
    sessionName: string;
    description?: string;
  }): Promise<TimeManagementSessionData> => {
    const response = await fetch('/api/time-management/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  },

  // 세션 상태 업데이트
  update: async (
    sessionId: string,
    data: Partial<Omit<TimeManagementSessionData, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<TimeManagementSessionData> => {
    const response = await fetch(`/api/time-management/sessions/${sessionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  },

  // 세션 삭제
  delete: async (sessionId: string): Promise<void> => {
    const response = await fetch(`/api/time-management/sessions/${sessionId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  }
};