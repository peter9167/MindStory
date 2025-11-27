/**
 * 월간 계획 관련 타입 정의 (재설계된 스키마 기반)
 */

// 탭 타입 (UI용)
export type PlanType = 'monthly' | 'weekly' | 'daily';

// 과목별 학습 내용 (월간 계획 - 화면에 숨김)
export interface SubjectContent {
  id: string;
  monthlyPlanId: string;
  date?: string | Date | null; // 개별 날짜 (과목/할일 개별 이동용)
  subject: string; // 과목
  textbook?: string; // 교재명
  publisher?: string; // 출판사
  learningContent?: string; // 학습 내용
  chapter?: string; // 단원
  pages?: string; // 쪽
  allocatedDuration?: number | null; // 할당 시간 (분 단위)
  sourceSubjectStudyId?: string; // 학습 로드맵의 DailySubjectStudy ID
  sourceRoadmapOtherPlanId?: string; // 학습 로드맵의 RoadmapOtherPlan ID (할일)
  displayColor?: 'primary' | 'orange' | 'yellow'; // 달력 표시 색상
  planContent?: string; // 그 밖에 공부 외의 계획 - 계획 내용
  expectedPeriodStartDate?: Date | null; // 예상 시작일
  expectedPeriodEndDate?: Date | null; // 예상 종료일
  focusItems?: string; // 중점 사항
  achievementStrategy?: string; // 달성 전략
  thingsToGiveUp?: string; // 버려야 할 것들
  createdAt?: string;
  updatedAt?: string;
}

// 월간 계획 (일자별 학습태도 포함)
export interface MonthlyPlan {
  id: string;
  userId: string;
  sessionId?: string | null;
  date: string; // YYYY-MM-DD 또는 Date 객체

  // 학습태도 점수 (1-5점, 일자별 전체 평균)
  postureScore?: number | null; // 자세
  previewScore?: number | null; // 예습
  classScore?: number | null; // 수업
  reviewScore?: number | null; // 복습
  noteScore?: number | null; // 필기
  mediaScore?: number | null; // 미디어

  createdAt?: string;
  updatedAt?: string;

  // 관계
  subjectContents?: SubjectContent[];
}

// 학습태도 점수 인터페이스 (편의용)
export interface LearningAttitudeScores {
  posture?: number; // 자세
  preview?: number; // 예습
  class?: number; // 수업
  review?: number; // 복습
  note?: number; // 필기
  media?: number; // 미디어
}

// 주간 계획
export interface WeeklyPlan {
  id: string;
  userId: string;
  sessionId?: string | null;
  weekStartDate: string; // YYYY-MM-DD
  weekEndDate: string; // YYYY-MM-DD
  date: string; // YYYY-MM-DD (특정 날짜)
  subject: string;
  textbook?: string | null;
  publisher?: string | null;
  learningContent?: string | null;
  allocatedDuration?: number | null; // 할당 시간 (분 단위)
  startTime?: number | null; // 시작 시간 (자정부터 경과 분, 0-1439)
  endTime?: number | null; // 끝 시간 (자정부터 경과 분, 0-1439)
  executionOrder?: number | null; // 실행 순서
  studyChapters?: string | null; // 학습단원 수
  studyPages?: string | null; // 학습쪽 수
  sourceSubjectContentId?: string | null; // 월간 계획 출처 (SubjectContent ID)
  sourceDailyStudyId?: string | null; // 학습 로드맵 출처 (DailySubjectStudy ID)
  createdAt?: string;
  updatedAt?: string;
}

// 일일 계획
export interface DailyPlan {
  id: string;
  userId: string;
  sessionId?: string | null;
  date: string; // YYYY-MM-DD
  weeklyPlanId?: string | null;
  subject: string;
  textbook?: string | null;
  publisher?: string | null;
  learningContent?: string | null;
  startTime?: number | null; // 시작 시간 (자정부터 경과 분)
  endTime?: number | null; // 종료 시간 (자정부터 경과 분)
  executionOrder?: number | null;
  numberScore?: number | null; // 숫자 (1-9)
  progress?: number | null; // 1-9
  selfStudyStory?: string | null;
  coreTalk?: string | null;
  meta?: string | null;
  reflection?: string | null;
  sourceWeeklyPlanId?: string | null;
  previewScore?: number | null; // 예습 (1-5)
  noteScore?: number | null; // 필기 (1-5)
  reviewScore?: number | null; // 복습 (1-5)
  understandingScore?: number | null; // 이해 (1-5)
  memoryScore?: number | null; // 기억 (1-5)
  mediaScore?: number | null; // 미디어 (1-5)
  createdAt?: string;
  updatedAt?: string;
}

// API 요청용 타입
export interface CreateMonthlyPlanRequest {
  sessionId?: string;
  date: string;
  postureScore?: number;
  previewScore?: number;
  classScore?: number;
  reviewScore?: number;
  noteScore?: number;
  mediaScore?: number;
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
  title: string; // 과목 요약 표시
  date: string; // YYYY-MM-DD
  backgroundColor?: string;
  borderColor?: string;
  extendedProps?: {
    monthlyPlanId: string;
    subjectContentId?: string; // 개별 과목 ID
    subjectCount?: number;
    todoId?: string; // 개별 할일 ID
    todoCount?: number; // 할일 개수
    averageAttitudeScore?: number; // 학습태도 평균 점수
    eventType?: 'subjects' | 'todo'; // 이벤트 타입 (과목 또는 할일)
    targetDate?: string; // 이벤트의 실제 날짜 (드래그 이동 시 사용)
    order?: number; // 정렬 순서 (1: 과목-위쪽, 2: 할일-아래쪽)
  };
}
