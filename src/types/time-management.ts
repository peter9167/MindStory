// 시간관리 시스템 타입 정의
import { Prisma, Priority, DayOfWeek, ActivityCategory } from '@prisma/client';
// AttitudeType, StudyTimeType enum 삭제됨

// Prisma 생성 타입들
export type StudySubject = Prisma.StudySubjectGetPayload<{}>;
export type WeeklySchedule = Prisma.WeeklyScheduleGetPayload<{
  include: {
    timeSlots: true;
    dailyTimeSummaries: true;
  };
}>;
export type TimeSlot = Prisma.TimeSlotGetPayload<{}>;
export type DailyTimeSummary = Prisma.DailyTimeSummaryGetPayload<{}>;
// StudyTimeEntry 삭제됨 - TimeSlot으로 통합
export type MonthlyPlan = Prisma.MonthlyPlanGetPayload<{
  include: {
    dailyStudyPlan: {
      include: {
        subjectContents: true;
      };
    };
  };
}>;
export type DailyStudyPlan = Prisma.DailyStudyPlanGetPayload<{
  include: {
    subjectContents: true;
  };
}>;
// 삭제된 모델들
// export type LearningAttitude = Prisma.LearningAttitudeGetPayload<{}>;
export type SubjectContent = Prisma.SubjectContentGetPayload<{}>;
// export type WeeklyPlanRow = Prisma.WeeklyPlanRowGetPayload<{}>;

// Enum 타입들
export { Priority, DayOfWeek, ActivityCategory };
// AttitudeType, StudyTimeType enum 삭제됨

// 생성/업데이트용 타입들
export type StudySubjectCreateInput = Prisma.StudySubjectCreateInput;
export type StudySubjectUpdateInput = Prisma.StudySubjectUpdateInput;

export type WeeklyScheduleCreateInput = Prisma.WeeklyScheduleCreateInput;
export type WeeklyScheduleUpdateInput = Prisma.WeeklyScheduleUpdateInput;

export type TimeSlotCreateInput = Prisma.TimeSlotCreateInput;
export type TimeSlotUpdateInput = Prisma.TimeSlotUpdateInput;

export type DailyTimeSummaryCreateInput = Prisma.DailyTimeSummaryCreateInput;
export type DailyTimeSummaryUpdateInput = Prisma.DailyTimeSummaryUpdateInput;

// StudyTimeEntry 타입들 삭제됨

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

/**
 * 시간 스케줄 행 - TimeSlot 기반으로 단순화
 */
export interface TimeScheduleRow {
  timeSlot: string; // 예: "07:00-08:00"
  entries: TimeSlot[]; // 해당 시간대의 모든 요일 TimeSlot들
}

// ==============================================
// Fixed Schedule Sub-Section Types (실제 Prisma 스키마 기반)
// ==============================================

/**
 * 1. 고정 시간표 설정 (WeeklySchedule 스키마 기반)
 */
export interface FixedScheduleSettings {
  id: string;
  userId: string;
  sessionId: string | null;
  name: string;               // DB 스키마의 name 필드
  startDate: Date;            // DB 스키마의 startDate 필드 (Date 타입)
  endDate: Date;              // DB 스키마의 endDate 필드 (Date 타입)
  createdAt: Date;
  updatedAt: Date;
  timeSlots?: TimeSlot[];     // 관계 필드 (옵셔널)
}

/**
 * 2. 주간 시간표 - TimeSlot으로 단순화
 * WeeklyTimeTable 모델 제거, StudyTimeEntry 삭제, TimeSlot만 사용
 */
export interface WeeklyTimeTable {
  weeklyScheduleId: string;   // WeeklySchedule의 ID
  timeSlots: TimeSlot[];      // TimeSlot 배열 (순공시간 포함)
}

// ==============================================
// Fixed Schedule Batch Operation Types (StudySubject batch 패턴 참고)
// ==============================================

/**
 * 고정 시간표 설정 배치 작업 요청 (WeeklySchedule 스키마 기반)
 */
export interface FixedScheduleSettingsBatchOperationRequest {
  sessionId: string;
  operations: {
    create?: Omit<FixedScheduleSettings, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[];
    update?: { id: string; data: Partial<Omit<FixedScheduleSettings, 'id' | 'userId' | 'sessionId' | 'createdAt' | 'updatedAt'>> }[];
    delete?: string[]; // ID 배열
  };
}

/**
 * 주간 시간표 배치 작업 요청 (TimeSlot 스키마 기반)
 */
export interface WeeklyTimeTableBatchOperationRequest {
  sessionId: string;
  weeklyScheduleId: string; // TimeSlot들이 속할 WeeklySchedule ID
  operations: {
    create?: Omit<TimeSlot, 'id' | 'createdAt' | 'updatedAt'>[];
    update?: { id: string; data: Partial<Omit<TimeSlot, 'id' | 'weeklyScheduleId' | 'createdAt' | 'updatedAt'>> }[];
    delete?: string[]; // TimeSlot ID 배열
  };
}

/**
 * 고정 시간표 설정 배치 작업 응답
 */
export interface FixedScheduleSettingsBatchOperationResponse {
  success: boolean;
  results: {
    created: FixedScheduleSettings[];
    updated: FixedScheduleSettings[];
    deleted: string[];
    errors: BatchOperationError[];
  };
}

/**
 * 주간 시간표 배치 작업 응답
 */
export interface WeeklyTimeTableBatchOperationResponse {
  success: boolean;
  message?: string;
  stats?: {
    created: number;
    updated: number;
    deleted: number;
    errors: number;
  };
  errors?: BatchOperationError[];
  // 기존 호환성을 위한 옵셔널 필드
  results?: {
    created: TimeSlot[];
    updated: TimeSlot[];
    deleted: string[];
    errors: BatchOperationError[];
  };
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
  MONDAY: string;
  TUESDAY: string;
  WEDNESDAY: string;
  THURSDAY: string;
  FRIDAY: string;
  SATURDAY: string;
  SUNDAY: string;
  // 완료 상태
  MONDAY_COMPLETED?: boolean;
  TUESDAY_COMPLETED?: boolean;
  WEDNESDAY_COMPLETED?: boolean;
  THURSDAY_COMPLETED?: boolean;
  FRIDAY_COMPLETED?: boolean;
  SATURDAY_COMPLETED?: boolean;
  SUNDAY_COMPLETED?: boolean;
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

// 순공시간 통계 - TimeSlot.studyHours 기반
export interface StudyTimeStats {
  totalTimeSlots: number;
  totalStudyHours: number;     // TimeSlot.studyHours 합계
  fixedHours: number;          // isFixed=true인 시간
  availableHours: number;      // isFixed=false인 시간
  dailyBreakdown: Record<DayOfWeek, {
    studyHours: number;
    fixedSlots: number;
    availableSlots: number;
  }>;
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

// StudyTimeEntryFilter 삭제됨 - TimeSlotFilter 사용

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

// ==============================================
// Fixed Schedule Batch API Types
// ==============================================

/**
 * 고정 시간표 배치 작업 요청 인터페이스
 */
export interface FixedScheduleBatchOperationRequest {
  sessionId: string;
  operations: {
    weeklySchedule: {
      action: 'upsert'; // 항상 upsert (업데이트 또는 생성)
      data: {
        name: string;
        startDate: string;
        endDate: string;
        timeSlots: Array<{
          day: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
          startTime: string;
          endTime: string;
          activity: string;
        }>;
      };
    };
    weeklyPlanRows: {
      create: Array<{
        weekLabel: string;
        startDate: string;
        endDate: string;
        MONDAY: string;
        TUESDAY: string;
        WEDNESDAY: string;
        THURSDAY: string;
        FRIDAY: string;
        SATURDAY: string;
        SUNDAY: string;
      }>;
      delete: string[]; // weekLabel 배열
    };
  };
}

/**
 * 고정 시간표 배치 작업 응답 인터페이스
 */
export interface FixedScheduleBatchOperationResponse {
  success: boolean;
  results: {
    weeklySchedule: WeeklySchedule | null;
    weeklyPlanRows: {
      created: any[];
      deleted: string[];
      errors: FixedScheduleBatchOperationError[];
    };
  };
  message?: string;
}

/**
 * 고정 시간표 배치 작업 에러 인터페이스
 */
export interface FixedScheduleBatchOperationError {
  operation: 'weeklySchedule' | 'weeklyPlanRow_create' | 'weeklyPlanRow_delete';
  context?: string; // weekLabel 또는 기타 컨텍스트
  error: string; // 구체적인 에러 메시지
}