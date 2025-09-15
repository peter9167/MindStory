// 시간관리 시스템 타입 정의
import { Prisma, Priority, DayOfWeek, ActivityCategory } from '@prisma/client';
// AttitudeType은 삭제된 enum

// Prisma 생성 타입들
export type StudySubject = Prisma.StudySubjectGetPayload<{}>;
export type WeeklySchedule = Prisma.WeeklyScheduleGetPayload<{
  include: {
    timeSlots: true;
  };
}>;
export type TimeSlot = Prisma.TimeSlotGetPayload<{}>;
export type MonthlyPlan = Prisma.MonthlyPlanGetPayload<{
  include: {
    dailyStudyPlan: {
      include: {
        learningAttitudes: true;
        subjectContents: true;
      };
    };
  };
}>;
export type DailyStudyPlan = Prisma.DailyStudyPlanGetPayload<{
  include: {
    learningAttitudes: true;
    subjectContents: true;
  };
}>;
// 삭제된 모델들
// export type LearningAttitude = Prisma.LearningAttitudeGetPayload<{}>;
export type SubjectContent = Prisma.SubjectContentGetPayload<{}>;
// export type WeeklyPlanRow = Prisma.WeeklyPlanRowGetPayload<{}>;

// Enum 타입들
export { Priority, DayOfWeek, ActivityCategory };
// AttitudeType은 삭제된 enum

// 생성/업데이트용 타입들
export type StudySubjectCreateInput = Prisma.StudySubjectCreateInput;
export type StudySubjectUpdateInput = Prisma.StudySubjectUpdateInput;

export type WeeklyScheduleCreateInput = Prisma.WeeklyScheduleCreateInput;
export type WeeklyScheduleUpdateInput = Prisma.WeeklyScheduleUpdateInput;

export type TimeSlotCreateInput = Prisma.TimeSlotCreateInput;
export type TimeSlotUpdateInput = Prisma.TimeSlotUpdateInput;

export type MonthlyPlanCreateInput = Prisma.MonthlyPlanCreateInput;
export type MonthlyPlanUpdateInput = Prisma.MonthlyPlanUpdateInput;

export type DailyStudyPlanCreateInput = Prisma.DailyStudyPlanCreateInput;
export type DailyStudyPlanUpdateInput = Prisma.DailyStudyPlanUpdateInput;

// 삭제된 모델들
// export type WeeklyPlanRowCreateInput = Prisma.WeeklyPlanRowCreateInput;
// export type WeeklyPlanRowUpdateInput = Prisma.WeeklyPlanRowUpdateInput;

// API 응답 타입들
export interface StudySubjectResponse {
  success: boolean;
  data?: StudySubject;
  message?: string;
}

export interface StudySubjectListResponse {
  success: boolean;
  data?: StudySubject[];
  message?: string;
}

export interface WeeklyScheduleResponse {
  success: boolean;
  data?: WeeklySchedule;
  message?: string;
}

export interface WeeklyScheduleListResponse {
  success: boolean;
  data?: WeeklySchedule[];
  message?: string;
}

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

// 프론트엔드에서 사용하는 변환된 타입들 (기존 컴포넌트와의 호환성을 위해)
export interface StudyStatus {
  id: string;
  subject: string;
  textbook: string;
  purpose: string;
  priority: '높음' | '보통' | '낮음';
  weeklyHours: number;
  periodStartDate: Date | null;
  periodEndDate: Date | null;
  progressStatus: '현재까지' | '종료' | '';
  rolePerformance: string;
}

export interface TimeScheduleRow {
  id: string;
  timeSlot: string; // 예: "07:00-08:00"
  isFixed?: boolean;
  monday?: string | boolean | number;
  tuesday?: string | boolean | number;
  wednesday?: string | boolean | number;
  thursday?: string | boolean | number;
  friday?: string | boolean | number;
  saturday?: string | boolean | number;
  sunday?: string | boolean | number;
  // 체크박스 상태
  mondayChecked?: boolean;
  tuesdayChecked?: boolean;
  wednesdayChecked?: boolean;
  thursdayChecked?: boolean;
  fridayChecked?: boolean;
  saturdayChecked?: boolean;
  sundayChecked?: boolean;
}

export interface MonthlyPlanEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD 형식
  description?: string;
  backgroundColor?: string;
  borderColor?: string;
  dailyPlan?: DailyStudyPlanInterface;
  extendedProps?: {
    dailyPlan?: DailyStudyPlanInterface;
    [key: string]: any;
  };
}

export interface DailyStudyPlanInterface {
  attitude: LearningAttitudeInterface;
  subjects: SubjectContentInterface[];
  meta: string;
}

export interface LearningAttitudeInterface {
  preview: { checked: boolean; startTime: string; endTime: string };
  note: { checked: boolean; startTime: string; endTime: string };
  review: { checked: boolean; startTime: string; endTime: string };
  understand: { checked: boolean; startTime: string; endTime: string };
  remember: { checked: boolean; startTime: string; endTime: string };
  media: { checked: boolean; startTime: string; endTime: string };
}

export interface SubjectContentInterface {
  id: string;
  subject: string;
  content: string;
}

export interface WeeklyPlanRowInterface {
  id: string;
  weekLabel: string;
  startDate?: string;
  endDate?: string;
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
  // 완료 상태
  mondayCompleted?: boolean;
  tuesdayCompleted?: boolean;
  wednesdayCompleted?: boolean;
  thursdayCompleted?: boolean;
  fridayCompleted?: boolean;
  saturdayCompleted?: boolean;
  sundayCompleted?: boolean;
}

// 변환 함수들을 위한 유틸리티 타입들
export interface TimeSlotWithSchedule extends TimeSlot {
  weeklySchedule: {
    name: string;
    startDate: Date;
    endDate: Date;
  };
}

// 통계 및 요약 정보를 위한 타입들
export interface StudySubjectStats {
  totalSubjects: number;
  totalWeeklyHours: number;
  priorityDistribution: {
    high: number;
    medium: number;
    low: number;
  };
  avgHoursPerSubject: number;
}

export interface WeeklyScheduleStats {
  totalSchedules: number;
  activeSchedules: number;
  totalTimeSlots: number;
  categoryDistribution: Record<ActivityCategory, number>;
}

export interface MonthlyPlanStats {
  totalPlans: number;
  completedPlans: number;
  upcomingPlans: number;
  plansByMonth: Record<string, number>;
}

// 검색 및 필터링을 위한 타입들
export interface StudySubjectFilter {
  priority?: Priority;
  subject?: string;
  minWeeklyHours?: number;
  maxWeeklyHours?: number;
}

export interface TimeSlotFilter {
  day?: DayOfWeek;
  category?: ActivityCategory;
  startTimeFrom?: string;
  startTimeTo?: string;
}

export interface MonthlyPlanFilter {
  dateFrom?: string;
  dateTo?: string;
  hasStudyPlan?: boolean;
}

// 정렬을 위한 타입들
export type StudySubjectSortKey = 'subject' | 'priority' | 'weeklyHours' | 'createdAt';
export type WeeklyScheduleSortKey = 'name' | 'startDate' | 'createdAt';
export type MonthlyPlanSortKey = 'title' | 'date' | 'createdAt';

export interface SortOptions<T> {
  key: T;
  direction: 'asc' | 'desc';
}

// ==============================================
// Batch API Types
// ==============================================

/**
 * Batch 작업 요청 인터페이스
 */
export interface BatchOperationRequest {
  sessionId: string;
  operations: {
    create?: StudySubjectCreateInput[];
    update?: { id: string; data: StudySubjectUpdateInput }[];
    delete?: string[]; // ID 배열
  };
}

/**
 * Batch 작업 응답 인터페이스
 */
export interface BatchOperationResponse {
  success: boolean;
  results: {
    created: StudySubject[];
    updated: StudySubject[];
    deleted: string[];
    errors: BatchOperationError[];
  };
}

/**
 * Batch 작업 에러 인터페이스
 */
export interface BatchOperationError {
  operation: 'create' | 'update' | 'delete';
  index?: number;    // create 작업의 경우 배열 인덱스
  id?: string;       // update/delete 작업의 경우 ID
  error: string;     // 구체적인 에러 메시지
}

/**
 * 변경사항 추적을 위한 인터페이스
 */
export interface ChangeTracker {
  original: StudySubject[];           // 초기 데이터
  current: StudySubject[];            // 현재 데이터
  toCreate: StudySubject[];           // 새로 생성될 항목 (임시 ID)
  toUpdate: { id: string; data: StudySubject }[];  // 수정된 항목
  toDelete: string[];                 // 삭제할 ID들
}

/**
 * 임시 ID를 포함한 StudySubject (프론트엔드 전용)
 */
export interface StudySubjectWithTempId extends Omit<StudySubject, 'id'> {
  id: string; // 'temp-{timestamp}' 또는 실제 UUID
  isTemporary?: boolean; // 임시 항목 여부
}