// 시간관리 API 클라이언트 라이브러리

import type {
  StudySubject,
  StudySubjectCreateInput,
  StudySubjectUpdateInput,
  StudySubjectResponse,
  StudySubjectListResponse,
  BatchOperationRequest,
  BatchOperationResponse,
  WeeklySchedule,
  WeeklyScheduleCreateInput,
  WeeklyScheduleListResponse,
  MonthlyPlan,
  MonthlyPlanCreateInput,
  MonthlyPlanListResponse,
  FixedScheduleSettings,
  FixedScheduleSettingsBatchOperationRequest,
  FixedScheduleSettingsBatchOperationResponse,
  WeeklyTimeTable,
  WeeklyTimeTableBatchOperationRequest,
  WeeklyTimeTableBatchOperationResponse,
  TimeSlotWithSchedule,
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
        // HTML 응답인지 확인
        if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html')) {
          console.error('HTML 응답을 받았습니다:', responseText.substring(0, 200));
          errorData = { message: '서버에서 HTML 응답을 반환했습니다. API 경로를 확인해주세요.' };
        } else {
          try {
            errorData = JSON.parse(responseText);
          } catch (jsonError) {
            console.error('JSON 파싱 실패:', jsonError);
            errorData = { message: '서버 응답을 파싱할 수 없습니다.', rawResponse: responseText.substring(0, 200) };
          }
        }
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
      responseText,
      errorData,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    console.error('Full error context:', {
      requestUrl: fullUrl,
      requestOptions
    });
    
    // 상태코드별 구체적인 에러 메시지
    let errorMessage = (errorData as any)?.message || `HTTP error! status: ${response.status} ${response.statusText}`;
    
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
// 고정 시간표 설정 (Fixed Schedule Settings) API (StudySubject 패턴 복제)
//===========================================

export const fixedScheduleSettingsApi = {
  /**
   * 🚀 고정 시간표 설정 배치 처리 API (StudySubject batch 패턴 완전 복제)
   * Create, Update, Delete 작업을 하나의 요청으로 통합
   */
  async batch(operations: Omit<FixedScheduleSettingsBatchOperationRequest, 'sessionId'> & { sessionId: string }): Promise<FixedScheduleSettingsBatchOperationResponse> {
    const response = await apiRequest<FixedScheduleSettingsBatchOperationResponse>('/fixed-schedule-settings/batch', {
      method: 'POST',
      body: JSON.stringify(operations),
    });

    if (!response.success) {
      throw new Error('고정 시간표 설정 배치 처리에 실패했습니다.');
    }

    return response;
  },
};

//===========================================
// 주간 시간표 (Weekly Time Table) API (StudySubject 패턴 복제)
//===========================================

export const weeklyTimeTableApi = {
  /**
   * 세션별 주간 시간표 전체 조회
   */
  async getAll(sessionId: string): Promise<TimeSlotWithSchedule[]> {
    return this.getBySession(sessionId);
  },

  /**
   * 세션별 주간 시간표 조회
   */
  async getBySession(sessionId: string): Promise<TimeSlotWithSchedule[]> {
    const response = await apiRequest<{ success: boolean; data: TimeSlotWithSchedule[] }>(`/weekly-time-table?sessionId=${sessionId}`);
	console.log(response);

    if (!response.success) {
      throw new Error('주간 시간표 조회에 실패했습니다.');
    }

    return response.data || [];
  },

  /**
   * 🚀 주간 시간표 배치 처리 API (Refetch 방식)
   * Create, Update, Delete 작업을 하나의 요청으로 통합
   * 처리 완료 후 최신 데이터를 자동으로 다시 조회
   */
  async batch(operations: Omit<WeeklyTimeTableBatchOperationRequest, 'sessionId'> & { sessionId: string }): Promise<WeeklyTimeTableBatchOperationResponse> {
    const response = await apiRequest<WeeklyTimeTableBatchOperationResponse>('/weekly-time-table/batch', {
      method: 'POST',
      body: JSON.stringify(operations),
    });

    if (!response.success) {
      throw new Error('주간 시간표 배치 처리에 실패했습니다.');
    }

    return response;
  },

  /**
   * 🔄 배치 처리 + 자동 Refetch 함수
   * 배치 처리 후 최신 데이터를 자동으로 다시 조회
   */
  async batchWithRefetch(
    operations: Omit<WeeklyTimeTableBatchOperationRequest, 'sessionId'> & { sessionId: string }
  ): Promise<{ batchResult: WeeklyTimeTableBatchOperationResponse; freshData: TimeSlotWithSchedule[] }> {
    // 1. 배치 처리 실행
    const batchResult = await this.batch(operations);

    // 2. 최신 데이터 조회
    const freshData = await this.getBySession(operations.sessionId);

    return { batchResult, freshData };
  },
};

//===========================================
// 일간 시간 요약 (Daily Time Summary) API
//===========================================

export const dailyTimeSummaryApi = {
  /**
   * 특정 WeeklySchedule의 DailyTimeSummary 조회
   */
  async getByWeeklySchedule(weeklyScheduleId: string): Promise<any[]> {
    const response = await apiRequest<{ success: boolean; data: any[] }>(`/daily-time-summary?weeklyScheduleId=${weeklyScheduleId}`);

    if (!response.success) {
      throw new Error('일간 시간 요약 조회에 실패했습니다.');
    }

    return response.data || [];
  },

  /**
   * DailyTimeSummary 저장/업데이트
   */
  async save(data: { weeklyScheduleId: string; summaries: any[] }): Promise<any[]> {
    const response = await apiRequest<{ success: boolean; data: any[] }>('/daily-time-summary', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (!response.success) {
      throw new Error('일간 시간 요약 저장에 실패했습니다.');
    }

    return response.data || [];
  },
};

//===========================================
// 고정 시간표 통합 완료 배치 API
//===========================================

export interface FixedScheduleCompleteBatchRequest {
  sessionId: string;
  fixedScheduleSettings: {
    scheduleName: string;
    startDate: string;
    endDate: string;
  };
  weeklyTimeTable: {
    timeSlots: any[];
  };
}

export interface FixedScheduleCompleteBatchResponse {
  success: boolean;
  results: {
    fixedScheduleSettings: FixedScheduleSettings | null;
    weeklyTimeTable: WeeklyTimeTable | null;
    errors: Array<{
      component: 'fixedScheduleSettings' | 'weeklyTimeTable';
      error: string;
    }>;
  };
  message?: string;
}

export const fixedScheduleCompleteBatchApi = {
  /**
   * 🚀 고정 시간표 통합 완료 배치 처리 API
   * 고정 시간표 설정과 주간 시간표를 한 번에 완전히 처리 (완료하기 버튼용)
   */
  async completeBatch(data: FixedScheduleCompleteBatchRequest): Promise<FixedScheduleCompleteBatchResponse> {
    const response = await apiRequest<FixedScheduleCompleteBatchResponse>('/fixed-schedule/complete-batch', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (!response.success) {
      throw new Error(response.message || '고정 시간표 통합 완료 처리에 실패했습니다.');
    }

    return response;
  },
};

//===========================================
// 학습 현황 (Study Subjects) API
//===========================================

export const studySubjectsApi = {
  /**
   * 📖 학습 현황 목록 조회 API
   * 
   * 🔧 매개변수 해석:
   * - sessionId?: string = 선택적(Optional) 매개변수, 특정 세션의 데이터만 필터링
   * - Promise<StudySubject[]> = 비동기 함수, StudySubject 배열을 반환하는 프로미스
   * 
   * 🌐 HTTP 요청 과정:
   * 1. URLSearchParams로 쿼리 스트링 생성 (?sessionId=abc123)
   * 2. GET 요청을 /api/time-management/study-subjects로 전송
   * 3. 서버 응답을 JSON으로 파싱
   * 4. 성공 여부 검증 후 데이터 반환
   */
  async getAll(sessionId?: string): Promise<StudySubject[]> {
    // 🔧 URLSearchParams = 브라우저 내장 객체, 쿼리 스트링을 쉽게 만들어주는 도구
    const params = new URLSearchParams();
    
    // 🔍 조건부 매개변수 추가 - sessionId가 있으면 쿼리에 포함
    if (sessionId) {
      params.append('sessionId', sessionId); // ?sessionId=abc123 형태로 추가
    }
    
    // 🌐 최종 엔드포인트 구성
    // 예시: /study-subjects 또는 /study-subjects?sessionId=abc123
    const endpoint = `/study-subjects${params.toString() ? `?${params.toString()}` : ''}`;
    
    // 🚀 실제 HTTP 요청 전송 - apiRequest 함수로 GET 요청
    const response = await apiRequest<StudySubjectListResponse>(endpoint);
    
    // ✅ 응답 검증 - success 플래그와 data 존재 여부 확인
    if (!response.success || !response.data) {
      throw new Error(response.message || '학습 현황을 불러오는데 실패했습니다.');
    }
    
    console.log("🎯 API Client에서 받은 최종 데이터:", response.data);
    
    // 📦 성공한 데이터 반환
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

  /**
   * 🚀 배치 처리 API - 여러 작업을 한 번에 처리
   * Create, Update, Delete 작업을 하나의 요청으로 통합
   */
  async batch(operations: Omit<BatchOperationRequest, 'sessionId'> & { sessionId: string }): Promise<BatchOperationResponse> {
    const response = await apiRequest<BatchOperationResponse>('/study-subjects/batch', {
      method: 'POST',
      body: JSON.stringify(operations),
    });
    
    if (!response.success) {
      throw new Error('배치 처리에 실패했습니다.');
    }
    
    return response;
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

  // 주간 일정표 업데이트 (upsert 방식)
  async update(data: any): Promise<WeeklySchedule> {
    const response = await apiRequest<{ success: boolean; data?: WeeklySchedule; message?: string }>('/weekly-schedules', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.success || !response.data) {
      throw new Error(response.message || '주간 일정표 업데이트에 실패했습니다.');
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
    
    const endpoint = `/weekly-schedules${params.toString() ? `?${params.toString()}` : ''}`;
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

/**
 * 🔄 DB 데이터를 프론트엔드 형식으로 변환하는 유틸리티 함수
 * 
 * 🎯 목적: 
 * - 데이터베이스의 영문 값을 사용자 친화적인 한글로 변환
 * - 백엔드와 프론트엔드 간의 데이터 형식 차이 해결
 * 
 * 🔧 타입스크립트 문법 해석:
 * - as const = 리터럴 타입 보장, '높음'을 정확히 '높음' 타입으로 인식
 * - 삼항연산자 체인 = condition ? value1 : condition2 ? value2 : value3
 * - StudySubject = DB 스키마에서 가져온 타입 (Prisma 자동 생성)
 */
// convertStudySubjectToFrontend와 convertStudySubjectFromFrontend 함수 제거됨
// 이제 DB와 UI에서 동일한 Priority 타입('높음', '보통', '낮음')을 사용하므로 변환 불필요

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

// 자기관찰 API
export const selfObservationsApi = {
  // 자기관찰 데이터 조회
  async get(sessionId?: string): Promise<any | null> {
    const endpoint = sessionId ? `/self-observations?sessionId=${sessionId}` : '/self-observations';
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(endpoint);
    if (!response.success) {
      throw new Error(response.message || '자기관찰 데이터 조회 실패');
    }
    return response.data;
  },

  // 자기관찰 데이터 저장
  async save(data: {
    observationDate: string;
    observationRecords: any[];
    sessionId: string;
  }): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(
      '/self-observations',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    
    if (!response.success) {
      throw new Error(response.message || '자기관찰 데이터 저장 실패');
    }
    return response.data;
  }
};

//===========================================
// 자기 관찰 통합 API (FixedScheduleSection 패턴)
//===========================================

export const selfObservationBatchApi = {
  // 자기 관찰 데이터 조회 (기본 설정 + 기록 통합)
  async get(sessionId: string): Promise<any> {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(
      `/self-observations?sessionId=${sessionId}`
    );
    if (!response.success) {
      throw new Error(response.message || '자기 관찰 데이터 조회 실패');
    }
    return response.data;
  },

  // 배치 작업 (기본 설정 + 기록 통합 처리)
  async batch(operations: {
    sessionId: string;
    settingsOperations?: {
      create?: any[];
      update?: any[];
      delete?: string[];
    };
    recordsOperations?: {
      create?: any[];
      update?: any[];
      delete?: string[];
    };
  }): Promise<any> {
    const response = await apiRequest<{ success: boolean; results?: any; message?: string }>(
      '/self-observations',
      {
        method: 'POST',
        body: JSON.stringify(operations),
      }
    );
    if (!response.success) {
      throw new Error(response.message || '자기 관찰 데이터 배치 작업에 실패했습니다.');
    }
    return response.results;
  }
};