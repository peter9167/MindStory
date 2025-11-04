/**
 * 학교 시간표 관련 타입 정의
 */

// 요일 타입
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

// 요일 표시명 (한글)
export const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: '월',
  tuesday: '화',
  wednesday: '수',
  thursday: '목',
  friday: '금',
};

// 요일 순서
export const DAYS_OF_WEEK: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
];

// 시간표 스케줄 타입 (JSON으로 저장됨)
export type TimetableSchedule = {
  [key in DayOfWeek]: string[];  // 각 요일별 교시 배열 (과목명)
};

// 학교 시간표 인터페이스
export interface SchoolTimetable {
  id: string;
  userId: string;
  sessionId: string;
  periodsPerDay: number;  // 하루 교시 수
  schedule: TimetableSchedule;
  isActive?: boolean;  // 활성 상태 (기본: true)
  createdAt?: Date;
  updatedAt?: Date;
}

// 학교 시간표 생성 타입 (id 없이)
export type SchoolTimetableCreate = Omit<SchoolTimetable, 'id' | 'createdAt' | 'updatedAt'>;

// 학교 시간표 업데이트 타입
export type SchoolTimetableUpdate = Partial<SchoolTimetableCreate> & {
  id: string;
};

// 빈 시간표 생성 헬퍼
export const createEmptySchedule = (periodsPerDay: number): TimetableSchedule => {
  const emptyPeriods = Array(periodsPerDay).fill('');

  return {
    monday: [...emptyPeriods],
    tuesday: [...emptyPeriods],
    wednesday: [...emptyPeriods],
    thursday: [...emptyPeriods],
    friday: [...emptyPeriods],
  };
};

// 기본 학교 시간표 생성 (클라이언트 UUID 사용)
export const createDefaultSchoolTimetable = (
  userId: string,
  sessionId: string,
  periodsPerDay: number = 7
): Omit<SchoolTimetable, 'id' | 'createdAt' | 'updatedAt'> => {
  return {
    userId,
    sessionId,
    periodsPerDay,
    schedule: createEmptySchedule(periodsPerDay),
    isActive: true,
  };
};
