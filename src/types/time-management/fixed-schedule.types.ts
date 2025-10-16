/**
 * FixedSchedule (고정 시간표) 및 TimeSlot 관련 타입 정의
 */

import { Prisma } from '@prisma/client';
import { DayOfWeek, ActivityCategory } from './common.types';

// Prisma 생성 타입들
export type FixedScheduleSettings = Prisma.FixedScheduleSettingsGetPayload<{
  include: {
    timeSlots: true;
  };
}>;

export type TimeSlot = Prisma.TimeSlotGetPayload<{
  include: {
    netStudyTime: true;
  };
}>;

export type NetStudyTime = Prisma.NetStudyTimeGetPayload<{}>;

// 생성/업데이트용 타입들
export type FixedScheduleSettingsCreateInput = Prisma.FixedScheduleSettingsCreateInput;
export type FixedScheduleSettingsUpdateInput = Prisma.FixedScheduleSettingsUpdateInput;

export type TimeSlotCreateInput = Prisma.TimeSlotCreateInput;
export type TimeSlotUpdateInput = Prisma.TimeSlotUpdateInput;

// TimeSlot 업데이트용 간소화 타입 (nested 관계 제외)
export type TimeSlotUpdateFields = Partial<Omit<TimeSlot, 'id' | 'createdAt' | 'updatedAt' | 'netStudyTime' | 'fixedSchedule'>>;

export type NetStudyTimeCreateInput = Prisma.NetStudyTimeCreateInput;
export type NetStudyTimeUpdateInput = Prisma.NetStudyTimeUpdateInput;

// API 응답 타입들
export interface WeeklyScheduleResponse {
  success: boolean;
  data?: FixedScheduleSettings;
  message?: string;
}

export interface WeeklyScheduleListResponse {
  success: boolean;
  data?: FixedScheduleSettings[];
  message?: string;
}

/**
 * 시간 스케줄 행 - TimeSlot 기반으로 단순화
 */
export interface TimeScheduleRow {
  timeSlot: string; // 예: "07:00-08:00"
  entries: TimeSlot[]; // 해당 시간대의 모든 요일 TimeSlot들
}

/**
 * 주간 시간표 - TimeSlot으로 단순화
 * WeeklyTimeTable 모델 제거, StudyTimeEntry 삭제, TimeSlot만 사용
 */
export interface WeeklyTimeTable {
  fixedScheduleId: string;   // FixedScheduleSettings의 ID
  timeSlots: TimeSlot[];      // TimeSlot 배열 (순공시간 포함)
}

// 변환 함수들을 위한 유틸리티 타입
export interface TimeSlotWithSchedule extends TimeSlot {
  weeklySchedule: {
    name: string;
    startDate: Date;
    endDate: Date;
  };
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

export interface FixedScheduleStats {
  totalSchedules: number;
  activeSchedules: number;
  totalTimeSlots: number;
  categoryDistribution: Record<ActivityCategory, number>;
}

// 검색 및 필터링을 위한 타입
export interface TimeSlotFilter {
  day?: DayOfWeek;
  category?: ActivityCategory;
  startTimeFrom?: string;
  startTimeTo?: string;
}
