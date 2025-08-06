// 진로성격 관련 타입 정의

export interface HollandCodeMaster {
  code: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
  nameKr: string;
  nameEn: string;
  description: string;
  characteristics: string;
}

export interface CareerPersonalityQuestion {
  id: bigint;
  questionText: string;
  questionType: 'personality' | 'ability';
  hollandCode: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
  correctScore: number;
  incorrectScore: number;
  isActive: boolean;
  createdAt: Date;
}

export interface CareerPersonalityResult {
  id: bigint;
  userId: string;
  recommendedCareerCode: string | null;
  summary: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CareerPersonalityResultDetail {
  id: bigint;
  resultId: bigint;
  rPersonalityScore: number;
  rAbilityScore: number;
  rTotalScore: number;
  iPersonalityScore: number;
  iAbilityScore: number;
  iTotalScore: number;
  aPersonalityScore: number;
  aAbilityScore: number;
  aTotalScore: number;
  sPersonalityScore: number;
  sAbilityScore: number;
  sTotalScore: number;
  ePersonalityScore: number;
  eAbilityScore: number;
  eTotalScore: number;
  cPersonalityScore: number;
  cAbilityScore: number;
  cTotalScore: number;
}

export interface CareerPersonalityResponse {
  id: bigint;
  resultId: bigint;
  questionId: bigint;
  personalityResponse: boolean; // 나의 성격과 같다
  abilityResponse: boolean;     // 내가 잘하거나 잘 할 수 있다
  createdAt: Date;
}

export interface SelfTypeExploration {
  id: bigint;
  userId: string;
  careerPersonalityResultId: bigint | null;
  isCareerPersonalityCompleted: boolean;
  overallSummary: string | null;
  recommendedCareers: string | null;
  developmentSuggestions: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// API 요청/응답 타입
export interface CareerPersonalityResponseRequest {
  questionId: bigint;
  personalityResponse: boolean; // 나의 성격과 같다
  abilityResponse: boolean;     // 내가 잘하거나 잘 할 수 있다
}

export interface CareerPersonalityResponsesRequest {
  resultId: bigint;
  responses: CareerPersonalityResponseRequest[];
}

export interface CareerPersonalityCalculateRequest {
  resultId: bigint;
}

export interface QuestionSummary {
  total: number;
  byType: {
    personality: number;
    ability: number;
  };
  byHollandCode: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
  };
}

export interface CareerPersonalityQuestionsResponse {
  questions: CareerPersonalityQuestion[];
  total: number;
  byType: {
    personality: number;
    ability: number;
  };
  byHollandCode: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
  };
}

export interface CareerPersonalityResultWithDetails {
  id: number;
  userId: string;
  recommendedCareerCode: string | null;
  summary: string | null;
  details: CareerPersonalityResultDetail;
  responses?: Array<CareerPersonalityResponse & {
    questionText: string;
    questionType: 'personality' | 'ability';
    hollandCode: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CareerPersonalityResultsResponse {
  results: Array<{
    id: number;
    recommendedCareerCode: string | null;
    summary: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
  total: number;
}

export interface CareerPersonalityResponsesResponse {
  resultId: number;
  responses: Array<{
    id: number;
    questionId: number;
    questionText: string;
    questionType: 'personality' | 'ability';
    hollandCode: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
    personalityResponse: boolean; // 나의 성격과 같다
    abilityResponse: boolean;     // 내가 잘하거나 잘 할 수 있다
    createdAt: Date;
  }>;
  total: number;
  completed: number;
}

// Holland Code 매핑
export const HOLLAND_CODE_NAMES = {
  R: { kr: '현실형', en: 'Realistic' },
  I: { kr: '탐구형', en: 'Investigative' },
  A: { kr: '예술형', en: 'Artistic' },
  S: { kr: '사회형', en: 'Social' },
  E: { kr: '진취형', en: 'Enterprising' },
  C: { kr: '관습형', en: 'Conventional' }
} as const;

// Holland 유형 타입
export type HollandType = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

// Holland RIASEC 유형별 특징
export const HOLLAND_TYPE_CHARACTERISTICS: Record<HollandType, {
  name: string;
  description: string;
  personality: string[];
  ability: string[];
  preferredWork: string[];
  examples: string[];
}> = {
  R: {
    name: '현실형 (Realistic)',
    description: '손재능을 발휘하여 기계나 도구를 다루는 구체적인 활동을 선호합니다.',
    personality: ['우직함', '솔직함', '검소함', '지구력', '소박함', '고집'],
    ability: ['탐구심', '지적 능력', '기계를 다루는 능력', '농사능력 등'],
    preferredWork: ['도구, 기계, 동물, 식물을 활용하는 일', '야외 활동'],
    examples: ['기계 공학자', '항공기 조종사', '치과 위생사', '전기 기사', '농부', '운동 선수']
  },
  I: {
    name: '탐구형 (Investigative)',
    description: '탐구심이 강하고 논리적이며 지적 호기심이 높아 문제 해결을 즐깁니다.',
    personality: ['탐구적', '논리적', '분석적', '지적', '비판적', '합리적', '정확함', '지적 호기심'],
    ability: ['지적 능력 및 분석적 능력', '창의적 능력'],
    preferredWork: ['탐구, 지식, 학문, 이해', '연구 활동'],
    examples: ['의사', '과학자', '물리학자', '생물학자', '인류학자', '지질학자']
  },
  A: {
    name: '예술형 (Artistic)',
    description: '상상력이 풍부하고 감수성이 예민하며 자유로운 활동과 자기표현을 추구합니다.',
    personality: ['예술적', '직관적', '창의적', '표현적', '독창적', '자유분방', '개방적'],
    ability: ['예술, 음악, 문학, 조예', '창의력', '미적 감각'],
    preferredWork: ['예술가', '음악가', '작가', '배우', '화가'],
    examples: ['예술가', '음악가', '작가', '배우', '화가', '작곡가']
  },
  S: {
    name: '사회형 (Social)',
    description: '타인의 문제를 들어주고 이해하며 도와주고 봉사하는 일을 선호합니다.',
    personality: ['사교적', '봉사적', '친절함', '이해심', '협동적', '관대함', '감정이입'],
    ability: ['대인관계 기술', '봉사하는 능력', '교육 능력'],
    preferredWork: ['사회복지', '의료', '교육', '종교 활동'],
    examples: ['교사', '상담가', '사회복지사', '간호사', '목사', '심리치료사']
  },
  E: {
    name: '진취형 (Enterprising)',
    description: '지도력과 설득력이 있으며 조직의 목적 달성을 위해 영향력을 발휘합니다.',
    personality: ['야심적', '외향적', '낙관적', '자신감', '열정적', '설득력', '모험적', '통솔력'],
    ability: ['지도력', '통솔력', '설득력', '언어능력'],
    preferredWork: ['관리', '기획', '조직', '지시', '통제'],
    examples: ['기업경영인', '정치가', '영업사원', '언론인', '보험회사원', '변호사']
  },
  C: {
    name: '관습형 (Conventional)',
    description: '자료를 기록, 정리, 조직하는 일과 체계적이고 세부적인 작업을 선호합니다.',
    personality: ['체계적', '정확함', '신중함', '책임감', '성실함', '보수적', '안정 추구'],
    ability: ['사무 능력', '산술 능력', '정확성', '꼼꼼함'],
    preferredWork: ['정해진 원칙과 절차에 따라 반복적이고 구체적인 일'],
    examples: ['회계사', '은행원', '비서', '세무사', '감사', '사서']
  }
};

// 에러 코드
export const CAREER_PERSONALITY_ERROR_CODES = {
  EXPLORATION_NOT_FOUND: 'EXPLORATION_NOT_FOUND',
  RESULT_NOT_FOUND: 'RESULT_NOT_FOUND',
  QUESTION_NOT_FOUND: 'QUESTION_NOT_FOUND',
  INVALID_HOLLAND_CODE: 'INVALID_HOLLAND_CODE',
  INVALID_QUESTION_TYPE: 'INVALID_QUESTION_TYPE',
  INCOMPLETE_RESPONSES: 'INCOMPLETE_RESPONSES',
  ALREADY_COMPLETED: 'ALREADY_COMPLETED',
  CALCULATION_ERROR: 'CALCULATION_ERROR'
} as const;