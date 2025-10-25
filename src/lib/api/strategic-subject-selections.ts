export interface StrategicSubjectSelection {
  id: string;
  userId: string;
  sessionId: string;
  gradeLevel: number;
  semester: number;
  examType: string;
  educationStage: string;
  ratingSystem: string;
  otherSubjectsText: string | null;
  totalScore: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStrategicSubjectSelectionData {
  sessionId: string;
  gradeLevel: number;
  semester: number;
  examType: string;
  educationStage: string;
  ratingSystem: string;
  otherSubjectsText?: string | null;
  totalScore?: string | null;
}

const BASE_URL = '/api/time-management/strategic-subject-selections';

export const strategicSubjectSelectionApi = {
  /**
   * StrategicSubjectSelection 조회
   */
  async get(sessionId: string): Promise<StrategicSubjectSelection | null> {
    const response = await fetch(`${BASE_URL}?sessionId=${sessionId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('StrategicSubjectSelection 조회 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubjectSelection 생성 또는 수정
   */
  async createOrUpdate(data: CreateStrategicSubjectSelectionData): Promise<StrategicSubjectSelection> {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('StrategicSubjectSelection 저장 실패');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * StrategicSubjectSelection 자동 저장 (Auto-save용)
   */
  async saveAll(sessionId: string, data: Partial<CreateStrategicSubjectSelectionData>): Promise<void> {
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
      throw new Error(errorData.message || 'StrategicSubjectSelection 저장 실패');
    }
  }
};
