import { z } from 'zod';
import type { SchoolTimetable, TimetableCell } from '@/types/time-management/school-timetable.types';

/**
 * 학교 시간표 Zod 검증 스키마 (Cell-based)
 */

// 요일 스키마 (Prisma DayOfWeek enum과 일치)
const dayOfWeekSchema = z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']);

// 시간표 셀 스키마
const timetableCellSchema = z.object({
  id: z.string().uuid(),
  timetableId: z.string().uuid(),
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  dayOfWeek: dayOfWeekSchema,
  period: z.number().int().min(1).max(10), // 1교시부터 시작
  subject: z.string(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

// 학교 시간표 기본 스키마
export const schoolTimetableSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  periodsPerDay: z.number().int().min(1).max(10),
  cells: z.array(timetableCellSchema),
  isActive: z.boolean().optional(),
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
 * 학교 시간표 검증 함수 (Cell-based)
 *
 * 학교 시간표는 필수가 아니므로 데이터가 없어도 유효함
 * 데이터가 있는 경우:
 * - periodsPerDay는 1~10 사이
 * - cells의 period는 1 ~ periodsPerDay 범위 내
 * - cells의 dayOfWeek는 유효한 요일
 * - cells에 중복된 (dayOfWeek, period) 조합이 없어야 함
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

  // cells 검증
  if (!data.cells || !Array.isArray(data.cells)) {
    // cells가 없어도 유효 (빈 시간표)
    return {
      hasData: true,
      isValid: missingItems.length === 0,
      missingItems,
    };
  }

  // period 범위 검증
  const invalidPeriods = data.cells.filter(
    cell => cell.period < 1 || cell.period > data.periodsPerDay
  );

  if (invalidPeriods.length > 0) {
    missingItems.push(
      `일부 셀의 교시 번호가 유효 범위(1~${data.periodsPerDay})를 벗어났습니다`
    );
  }

  // 중복 검증 (같은 dayOfWeek + period 조합)
  const cellKeys = data.cells.map(cell => `${cell.dayOfWeek}-${cell.period}`);
  const duplicates = cellKeys.filter((key, index) => cellKeys.indexOf(key) !== index);

  if (duplicates.length > 0) {
    missingItems.push('중복된 시간표 셀이 있습니다');
  }

  return {
    hasData: true,
    isValid: missingItems.length === 0,
    missingItems,
  };
}

/**
 * 학교 시간표 셀 배열 검증 함수 (useAutoSave용)
 *
 * TimetableCell[] 형태의 데이터를 검증합니다.
 * periodsPerDay는 별도 파라미터로 전달받습니다.
 */
export function validateTimetableCells(
  cells: TimetableCell[],
  periodsPerDay: number
): ValidationResult {
  const missingItems: string[] = [];

  // 데이터가 없어도 유효함 (학교 시간표는 선택사항)
  const hasData = cells.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      isValid: true,
      missingItems: [],
    };
  }

  // periodsPerDay 검증
  if (!periodsPerDay || periodsPerDay < 1 || periodsPerDay > 10) {
    missingItems.push('하루 교시 수는 1~10 사이여야 합니다');
  }

  // period 범위 검증
  const invalidPeriods = cells.filter(
    cell => cell.period < 1 || cell.period > periodsPerDay
  );

  if (invalidPeriods.length > 0) {
    missingItems.push(
      `일부 셀의 교시 번호가 유효 범위(1~${periodsPerDay})를 벗어났습니다`
    );
  }

  // 중복 검증 (같은 dayOfWeek + period 조합)
  const cellKeys = cells.map(cell => `${cell.dayOfWeek}-${cell.period}`);
  const duplicates = cellKeys.filter((key, index) => cellKeys.indexOf(key) !== index);

  if (duplicates.length > 0) {
    missingItems.push('중복된 시간표 셀이 있습니다');
  }

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems,
  };
}
