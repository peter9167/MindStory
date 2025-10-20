/**
 * MonthlyPlan (월간 계획) 관련 타입 정의
 */

import { Prisma } from '@prisma/client';

// Prisma 생성 타입들
export type MonthlyPlan = Prisma.MonthlyPlanGetPayload<{
  include: {
    subjectContents: true;
  };
}>;

export type SubjectContent = Prisma.SubjectContentGetPayload<{}>;

// 생성/업데이트용 타입들
export type MonthlyPlanCreateInput = Prisma.MonthlyPlanCreateInput;
export type MonthlyPlanUpdateInput = Prisma.MonthlyPlanUpdateInput;

// API 응답 타입들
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

// 캘린더 이벤트 타입
export interface MonthlyPlanCalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD 형식
  backgroundColor: string;
  borderColor: string;
  extendedProps: {
    monthlyPlanId: string;
    hasReflection: boolean;
    subjectCount: number;
    averageAttitudeScore?: number;
  };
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

// 통계 정보를 위한 타입
export interface MonthlyPlanStats {
  totalPlans: number;
  completedPlans: number;
  upcomingPlans: number;
  plansByMonth: Record<string, number>;
}

// 검색 및 필터링을 위한 타입
export interface MonthlyPlanFilter {
  dateFrom?: string;
  dateTo?: string;
  hasStudyPlan?: boolean;
}
