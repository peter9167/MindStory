/**
 * 월간 계획 관련 타입 정의 (새 스키마 기반)
 */

// 과목별 학습 내용
export interface SubjectContent {
  id: string;
  monthlyPlanId: string;
  subject: string; // 과목명
  studyAmount?: string; // 학습 분량
  executionOrder?: number; // 실행순서
  startTime?: string; // 시작시간 (HH:mm)
  endTime?: string; // 끝시간 (HH:mm)
  createdAt?: string;
  updatedAt?: string;
}

// 월간 계획 (일일 학습 계획 포함)
export interface MonthlyPlan {
  id: string;
  userId: string;
  sessionId?: string | null;
  date: string; // YYYY-MM-DD 또는 Date 객체
  studyAmount?: string | null; // 학습 분량

  // 학습태도 점수 (1-5점)
  previewScore?: number | null; // 예습
  noteScore?: number | null; // 필기
  reviewScore?: number | null; // 복습
  understandScore?: number | null; // 이해
  rememberScore?: number | null; // 기억
  mediaScore?: number | null; // 미디어

  reflection?: string | null; // 공부 후 느낌/다짐/각오/소감

  createdAt?: string;
  updatedAt?: string;

  // 관계
  subjectContents?: SubjectContent[];
}

// 학습태도 점수 인터페이스 (편의용)
export interface LearningAttitudeScores {
  preview?: number; // 예습
  note?: number; // 필기
  review?: number; // 복습
  understand?: number; // 이해
  remember?: number; // 기억
  media?: number; // 미디어
}

// API 요청용 타입
export interface CreateMonthlyPlanRequest {
  sessionId?: string;
  date: string;
  studyAmount?: string;
  previewScore?: number;
  noteScore?: number;
  reviewScore?: number;
  understandScore?: number;
  rememberScore?: number;
  mediaScore?: number;
  reflection?: string;
  subjectContents?: Omit<SubjectContent, 'id' | 'monthlyPlanId' | 'createdAt' | 'updatedAt'>[];
}

export interface UpdateMonthlyPlanRequest extends Partial<CreateMonthlyPlanRequest> {
  id: string;
}

// API 응답용 타입
export interface MonthlyPlanResponse {
  success: boolean;
  data?: MonthlyPlan;
  message?: string;
}

export interface MonthlyPlanListResponse {
  success: boolean;
  data?: MonthlyPlan[];
  message?: string;
}

// FullCalendar 이벤트용 타입
export interface MonthlyPlanCalendarEvent {
  id: string;
  title: string; // 학습 분량을 표시
  date: string; // YYYY-MM-DD
  backgroundColor?: string;
  borderColor?: string;
  extendedProps?: {
    monthlyPlanId: string;
    studyAmount?: string;
    hasReflection: boolean;
    subjectCount: number;
    averageAttitudeScore?: number; // 학습태도 평균 점수
  };
}
