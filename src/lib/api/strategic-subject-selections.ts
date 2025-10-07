export interface StrategicSubjectSelection {
  id: string;
  userId: string;
  sessionId: string;
  gradeLevel: number;
  semester: number;
  examType: string;
  educationStage: string;
  ratingSystem: string;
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
  }
};
