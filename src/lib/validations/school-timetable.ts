import { z } from 'zod';
import type { SchoolTimetable, TimetableSchedule } from '@/types/time-management/school-timetable.types';

/**
 * 학교 시간표 Zod 검증 스키마
 */

// 요일 스키마
const dayOfWeekSchema = z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday']);

// 시간표 스케줄 스키마 (각 요일별 과목 배열)
const timetableScheduleSchema = z.object({
  monday: z.array(z.string()),
  tuesday: z.array(z.string()),
  wednesday: z.array(z.string()),
  thursday: z.array(z.string()),
  friday: z.array(z.string()),
});

// 학교 시간표 기본 스키마
export const schoolTimetableSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  periodsPerDay: z.number().int().min(1).max(10),
  schedule: timetableScheduleSchema,
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

// 생성용 스키마 (id 제외)
export const schoolTimetableCreateSchema = schoolTimetableSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// 업데이트용 스키마
export const schoolTimetableUpdateSchema = schoolTimetableSchema
  .partial()
  .required({ id: true });

// 검증 결과 타입
export interface ValidationResult {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
}

/**
 * 학교 시간표 검증 함수
 *
 * 학교 시간표는 필수가 아니므로 데이터가 없어도 유효함
 * 데이터가 있는 경우:
 * - periodsPerDay는 1~10 사이
 * - schedule의 각 요일 배열 길이가 periodsPerDay와 일치해야 함
 */
export function validateSchoolTimetable(
  data: SchoolTimetable | null
): ValidationResult {
  const missingItems: string[] = [];

  // 데이터가 없으면 유효함 (학교 시간표는 선택사항)
  if (!data) {
    return {
      hasData: false,
      isValid: true,
      missingItems: [],
    };
  }

  // periodsPerDay 검증
  if (!data.periodsPerDay || data.periodsPerDay < 1 || data.periodsPerDay > 10) {
    missingItems.push('하루 교시 수는 1~10 사이여야 합니다');
  }

  // schedule 검증
  if (!data.schedule) {
    missingItems.push('시간표 데이터가 필요합니다');
  } else {
    const days: Array<keyof TimetableSchedule> = [
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
    ];

    days.forEach((day) => {
      const periods = data.schedule[day];
      if (!Array.isArray(periods)) {
        missingItems.push(`${day} 시간표가 올바르지 않습니다`);
      } else if (periods.length !== data.periodsPerDay) {
        missingItems.push(
          `${day} 시간표의 교시 수(${periods.length})가 설정된 교시 수(${data.periodsPerDay})와 다릅니다`
        );
      }
    });
  }

  return {
    hasData: true,
    isValid: missingItems.length === 0,
    missingItems,
  };
}
