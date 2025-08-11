// Camp 유저 진로성격 API 클라이언트 함수들

import { 
  RiasecScoresInput, 
  CareerPersonalityAnalysisInput, 
  CareerPersonalityCompleteData,
  ApiResponse 
} from '@/types/career-personality-camp';

/**
 * API 기본 설정
 */
const getApiBaseUrl = () => {
  const publicApiUrl = process.env.NEXT_PUBLIC_API_URL || '';
  return `${publicApiUrl}/api/career-personality/camp`;
};

/**
 * 인증 토큰 가져오기 (쿠키에서)
 */
function getAuthToken(): string | null {
  if (typeof document === 'undefined') return null;
  
  const cookies = document.cookie.split(';');
  const tokenCookie = cookies.find(cookie => cookie.trim().startsWith('access_token='));
  
  return tokenCookie ? (tokenCookie.split('=')[1] || null) : null;
}

/**
 * API 요청 공통 함수
 */
async function apiRequest<T>(
  endpoint: string, 
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getAuthToken();
  
  const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error?.message || '요청에 실패했습니다.');
  }
  
  return data;
}

/**
 * 1. RIASEC 점수 저장
 * @param scores RIASEC 점수 데이터
 * @returns 저장된 결과 정보
 */
export async function saveRiasecScores(scores: RiasecScoresInput) {
  return apiRequest<{
    resultId: number;
    careerCode: string;
    scores: {
      personality: typeof scores.personality;
      ability: typeof scores.ability;
      total: Record<string, number>;
    };
    createdAt: string;
  }>('/riasec-scores', {
    method: 'POST',
    body: JSON.stringify(scores),
  });
}

/**
 * 2. 진로 분석 데이터 저장/수정
 * @param resultId 결과 ID
 * @param analysisData 분석 데이터
 * @returns 저장된 분석 데이터
 */
export async function saveAnalysisData(
  resultId: number, 
  analysisData: CareerPersonalityAnalysisInput
) {
  return apiRequest<{
    resultId: number;
    analysis: CareerPersonalityAnalysisInput & { comprehensiveProfile: string | null };
    updatedAt: string;
  }>(`/analysis/${resultId}`, {
    method: 'PUT',
    body: JSON.stringify(analysisData),
  });
}

/**
 * 3. 종합 프로파일 생성
 * @param resultId 결과 ID
 * @returns 생성된 종합 프로파일
 */
export async function generateComprehensiveProfile(resultId: number) {
  return apiRequest<{
    resultId: number;
    comprehensiveProfile: string;
    updatedAt: string;
  }>(`/generate-profile/${resultId}`, {
    method: 'POST',
  });
}

/**
 * 4. AI 종합 프로파일 생성
 * @param resultId 결과 ID
 * @returns AI 생성 종합 프로파일
 */
export async function generateAIProfile(resultId: number) {
  return apiRequest<{
    resultId: number;
    comprehensiveProfile: string;
    updatedAt: string;
  }>(`/ai-profile/${resultId}`, {
    method: 'POST'
  });
}

/**
 * 5. 완전한 진로성격 데이터 조회
 * @param latest 최신 데이터만 조회할지 여부 (기본: true)
 * @returns 완전한 진로성격 데이터
 */
export async function getCompleteData(latest: boolean = true) {
  const queryParam = latest ? '?latest=true' : '?latest=false';
  
  return apiRequest<CareerPersonalityCompleteData>(`/complete${queryParam}`, {
    method: 'GET',
  });
}

/**
 * 5. 진로성격 데이터 삭제
 * @param resultId 결과 ID
 * @returns 삭제 성공 여부
 */
export async function deleteCareerPersonalityData(resultId: number) {
  return apiRequest<void>(`/${resultId}`, {
    method: 'DELETE',
  });
}

/**
 * API 에러 타입 체크
 */
export function isApiError(error: unknown): error is { message: string } {
  return typeof error === 'object' && error !== null && 'message' in error;
}