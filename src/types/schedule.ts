// 고정 시간 관리 관련 타입 정의
// 새로운 DB 타입들과 호환성을 위해 기존 타입들을 확장

import type {
  TimeSlot as DBTimeSlot,
  FixedScheduleSettings as DBFixedScheduleSettings,
  ActivityCategory,
  DayOfWeek as DBDayOfWeek
} from './time-management';

// 레거시 인터페이스 (기존 컴포넌트와의 호환성 유지)
export interface TimeSlot {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  activity: string;
  // category: string; // 제거된 필드
  // color?: string; // 제거된 필드
  // description?: string; // 제거된 필드
}

export interface ScheduleActivity {
  id: string;
  name: string;
  category: string;
  color: string;
  icon?: string;
  description?: string;
}

export interface WeeklySchedule {
  id: string;
  name: string;
  timeSlots: TimeSlot[];
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

// DB 타입에서 프론트엔드 타입으로 변환하는 함수들
export const convertDBTimeSlotToFrontend = (dbTimeSlot: DBTimeSlot): TimeSlot => {
  const startDateTime = new Date(dbTimeSlot.startDateTime);
  const endDateTime = new Date(dbTimeSlot.endDateTime);

  // 요일 계산 (0=일요일, 1=월요일, ..., 6=토요일)
  const dayOfWeek = startDateTime.getDay();
  const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

  // 시간 포맷 (HH:MM)
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  return {
    id: dbTimeSlot.id,
    day: dayNames[dayOfWeek],
    startTime: formatTime(startDateTime),
    endTime: formatTime(endDateTime),
    activity: dbTimeSlot.activity,
  };
};

export const convertDBFixedScheduleToFrontend = (dbSchedule: DBFixedScheduleSettings): WeeklySchedule => ({
  id: dbSchedule.id,
  name: dbSchedule.name,
  timeSlots: dbSchedule.timeSlots?.map(convertDBTimeSlotToFrontend) || [],
  startDate: dbSchedule.startDate,
  endDate: dbSchedule.endDate,
  createdAt: dbSchedule.createdAt,
  updatedAt: dbSchedule.updatedAt,
});

// 시간별 주간 스케줄 행 데이터
export interface TimeScheduleRow {
  id: string;
  timeSlot: string; // 예: "07:00-08:00"
  isFixed?: boolean; // 고정 행 여부 (고정시간, 가용시간 등)
  timeType?: 'fixed' | 'available' | 'study'; // 시간 유형 (고정시간, 가용시간, 학습시간)
  MONDAY?: string | boolean | number; // string for activities, boolean for fixed time checkbox, number for net time
  TUESDAY?: string | boolean | number;
  WEDNESDAY?: string | boolean | number;
  THURSDAY?: string | boolean | number;
  FRIDAY?: string | boolean | number;
  SATURDAY?: string | boolean | number;
  SUNDAY?: string | boolean | number;
  // 체크박스 상태를 별도로 관리
  MONDAY_CHECKED?: boolean;
  TUESDAY_CHECKED?: boolean;
  WEDNESDAY_CHECKED?: boolean;
  THURSDAY_CHECKED?: boolean;
  FRIDAY_CHECKED?: boolean;
  SATURDAY_CHECKED?: boolean;
  SUNDAY_CHECKED?: boolean;
  // 각 요일별 개별 시간 유형 관리
  MONDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
  TUESDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
  WEDNESDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
  THURSDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
  FRIDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
  SATURDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
  SUNDAY_TIME_TYPE?: 'fixed' | 'available' | 'study';
}

// 고정 행 타입
export const FIXED_ROWS: TimeScheduleRow[] = [
  {
    id: 'fixed-time',
    timeSlot: '고정시간',
    isFixed: true,
    MONDAY: '', TUESDAY: '', WEDNESDAY: '', THURSDAY: '', FRIDAY: '', SATURDAY: '', SUNDAY: '',
    MONDAY_CHECKED: false, TUESDAY_CHECKED: false, WEDNESDAY_CHECKED: false,
    THURSDAY_CHECKED: false, FRIDAY_CHECKED: false, SATURDAY_CHECKED: false, SUNDAY_CHECKED: false
  },
  {
    id: 'available-time',
    timeSlot: '가용시간',
    isFixed: true,
    MONDAY: '', TUESDAY: '', WEDNESDAY: '', THURSDAY: '', FRIDAY: '', SATURDAY: '', SUNDAY: '',
    MONDAY_CHECKED: false, TUESDAY_CHECKED: false, WEDNESDAY_CHECKED: false,
    THURSDAY_CHECKED: false, FRIDAY_CHECKED: false, SATURDAY_CHECKED: false, SUNDAY_CHECKED: false
  },
  {
    id: 'net-time',
    timeSlot: '순공시간',
    isFixed: true,
    MONDAY: 0, TUESDAY: 0, WEDNESDAY: 0, THURSDAY: 0, FRIDAY: 0, SATURDAY: 0, SUNDAY: 0,
    MONDAY_CHECKED: false, TUESDAY_CHECKED: false, WEDNESDAY_CHECKED: false,
    THURSDAY_CHECKED: false, FRIDAY_CHECKED: false, SATURDAY_CHECKED: false, SUNDAY_CHECKED: false
  }
];

export const DAYS_OF_WEEK = [
  { key: 'MONDAY', label: '월', fullLabel: '월요일' },
  { key: 'TUESDAY', label: '화', fullLabel: '화요일' },
  { key: 'WEDNESDAY', label: '수', fullLabel: '수요일' },
  { key: 'THURSDAY', label: '목', fullLabel: '목요일' },
  { key: 'FRIDAY', label: '금', fullLabel: '금요일' },
  { key: 'SATURDAY', label: '토', fullLabel: '토요일' },
  { key: 'SUNDAY', label: '일', fullLabel: '일요일' },
] as const;

export const TIME_SLOTS = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
  '19:00', '20:00', '21:00', '22:00'
] as const;

export const ACTIVITY_CATEGORIES = [
  { id: 'study', name: '학습', color: '#3b82f6' },
  { id: 'work', name: '업무', color: '#ef4444' },
  { id: 'exercise', name: '운동', color: '#10b981' },
  { id: 'meal', name: '식사', color: '#f59e0b' },
  { id: 'rest', name: '휴식', color: '#8b5cf6' },
  { id: 'hobby', name: '취미', color: '#ec4899' },
  { id: 'social', name: '사회활동', color: '#06b6d4' },
  { id: 'self-care', name: '자기관리', color: '#84cc16' },
  { id: 'other', name: '기타', color: '#6b7280' },
] as const;

export type DayOfWeek = typeof DAYS_OF_WEEK[number]['key'];
export type TimeSlotValue = typeof TIME_SLOTS[number];
export type ActivityCategoryId = typeof ACTIVITY_CATEGORIES[number]['id'];