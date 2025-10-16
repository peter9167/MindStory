/**
 * Batch API 공통 타입 정의
 */

import type { StudySubject, StudySubjectCreateInput, StudySubjectUpdateInput } from './study-subject.types';
import type { FixedScheduleSettings, TimeSlot } from './fixed-schedule.types';

// ==============================================
// 기본 Batch API Types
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

// ==============================================
// Fixed Schedule Batch API Types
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
  fixedScheduleId: string; // TimeSlot들이 속할 FixedScheduleSettings ID
  operations: {
    create?: Omit<TimeSlot, 'id' | 'createdAt' | 'updatedAt'>[];
    update?: { id: string; data: Partial<Omit<TimeSlot, 'id' | 'fixedScheduleId' | 'createdAt' | 'updatedAt'>> }[];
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
    weeklySchedule: FixedScheduleSettings | null;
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
