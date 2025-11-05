// 시간관리 세션 API

export interface TimeManagementSessionData {
  id: string;
  userId: string;
  sessionName: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  currentStep: number;
  isCompleted: boolean;
  disabledSections?: string[];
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
    startDate?: string;
    endDate?: string;
    disabledSections?: string[];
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