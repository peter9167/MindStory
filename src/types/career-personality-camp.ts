// Camp 유저 진로성격 시스템 타입 정의

export interface RiasecScores {
  R: number;
  I: number;
  A: number;
  S: number;
  E: number;
  C: number;
}

export interface RiasecScoresInput {
  personality: RiasecScores;
  ability: RiasecScores;
}

export interface CareerPersonalityAnalysisInput {
  majorField?: string;
  majorDepartment?: string;
  suitableJob?: string;
  personalityTraits?: string;
  workTraits?: string;
  learningPreference?: string;
  comprehensiveProfile?: string;
}

export interface CareerPersonalityCompleteData {
  resultId: number;
  userId: string;
  careerCode: string;
  inputMethod: 'direct';
  scores: {
    personality: RiasecScores;
    ability: RiasecScores;
    total: RiasecScores;
  };
  analysis?: {
    majorField: string | null;
    majorDepartment: string | null;
    suitableJob: string | null;
    personalityTraits: string | null;
    workTraits: string | null;
    learningPreference: string | null;
    comprehensiveProfile: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

// API 에러 코드
export enum CampApiErrorCode {
  CAMP_USER_ONLY = 'CAMP_USER_ONLY',
  INVALID_INPUT_METHOD = 'INVALID_INPUT_METHOD',
  RIASEC_VALIDATION_ERROR = 'RIASEC_VALIDATION_ERROR',
  ANALYSIS_NOT_FOUND = 'ANALYSIS_NOT_FOUND',
  PROFILE_GENERATION_ERROR = 'PROFILE_GENERATION_ERROR',
  INSUFFICIENT_DATA = 'INSUFFICIENT_DATA',
  RESULT_NOT_FOUND = 'RESULT_NOT_FOUND',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS'
}