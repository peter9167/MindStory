/**
 * 시간관리 시스템 공통 타입 정의
 */

import { Prisma, Priority, DayOfWeek, ActivityCategory } from '@prisma/client';

// Prisma Enum 타입들 re-export
export { Priority, DayOfWeek, ActivityCategory };

// 정렬을 위한 타입들
export type StudySubjectSortKey = 'subject' | 'priority' | 'weeklyHours' | 'createdAt';
export type FixedScheduleSortKey = 'name' | 'startDate' | 'createdAt';
export type MonthlyPlanSortKey = 'title' | 'date' | 'createdAt';

export interface SortOptions<T> {
  key: T;
  direction: 'asc' | 'desc';
}
