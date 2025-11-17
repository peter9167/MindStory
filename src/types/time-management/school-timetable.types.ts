/**
 * 학교 시간표 관련 타입 정의 (Cell-based Structure)
 */

import { v4 as uuidv4 } from 'uuid';

// 요일 타입 (Prisma DayOfWeek enum과 일치)
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY';

// 요일 표시명 (한글)
export const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: '월',
  TUESDAY: '화',
  WEDNESDAY: '수',
  THURSDAY: '목',
  FRIDAY: '금',
};

// 요일 순서
export const DAYS_OF_WEEK: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
];

// 시간표 셀 (개별 교시)
export interface TimetableCell {
  id: string;           // UUID (클라이언트에서 생성)
  timetableId: string;  // 소속 시간표 ID
  userId: string;
  sessionId: string;
  dayOfWeek: DayOfWeek; // 요일
  period: number;       // 교시 (1부터 시작: 1교시, 2교시, ...)
  subject: string;      // 과목명
  createdAt?: Date;
  updatedAt?: Date;
}

// 학교 시간표 인터페이스
export interface SchoolTimetable {
  id: string;
  userId: string;
  sessionId: string;
  periodsPerDay: number;  // 하루 교시 수
  cells: TimetableCell[];  // 셀 배열 (ID-based)
  isActive?: boolean;      // 활성 상태 (기본: true)
  createdAt?: Date;
  updatedAt?: Date;
}

// 시간표 셀 생성 타입 (id 없이)
export type TimetableCellCreate = Omit<TimetableCell, 'id' | 'createdAt' | 'updatedAt'>;

// 기본 시간표 셀 생성 함수 (클라이언트 UUID 사용)
export const createDefaultTimetableCell = (
  timetableId: string,
  userId: string,
  sessionId: string,
  dayOfWeek: DayOfWeek,
  period: number,
  subject: string = ''
): TimetableCell => {
  return {
    id: uuidv4(),  // 클라이언트 UUID (CLAUDE.md 표준)
    timetableId,
    userId,
    sessionId,
    dayOfWeek,
    period,
    subject,
  };
};

// 빈 시간표 셀 배열 생성 헬퍼
export const createEmptyCells = (
  timetableId: string,
  userId: string,
  sessionId: string,
  periodsPerDay: number
): TimetableCell[] => {
  const cells: TimetableCell[] = [];

  for (const day of DAYS_OF_WEEK) {
    for (let period = 1; period <= periodsPerDay; period++) {
      cells.push(
        createDefaultTimetableCell(
          timetableId,
          userId,
          sessionId,
          day,
          period,
          ''  // 빈 과목명
        )
      );
    }
  }

  return cells;
};

// 기본 학교 시간표 생성 (클라이언트 UUID 사용)
export const createDefaultSchoolTimetable = (
  userId: string,
  sessionId: string,
  periodsPerDay: number = 7
): Omit<SchoolTimetable, 'createdAt' | 'updatedAt'> => {
  const id = uuidv4();  // 시간표 ID (클라이언트 UUID)

  return {
    id,
    userId,
    sessionId,
    periodsPerDay,
    cells: createEmptyCells(id, userId, sessionId, periodsPerDay),
    isActive: true,
  };
};

// 유틸리티: 셀 찾기
export const findCell = (
  cells: TimetableCell[],
  dayOfWeek: DayOfWeek,
  period: number
): TimetableCell | undefined => {
  return cells.find(c => c.dayOfWeek === dayOfWeek && c.period === period);
};

// 유틸리티: 셀 업데이트
export const updateCell = (
  cells: TimetableCell[],
  dayOfWeek: DayOfWeek,
  period: number,
  subject: string
): TimetableCell[] => {
  return cells.map(cell =>
    cell.dayOfWeek === dayOfWeek && cell.period === period
      ? { ...cell, subject }
      : cell
  );
};
