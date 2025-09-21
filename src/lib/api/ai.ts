// AI 관련 API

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