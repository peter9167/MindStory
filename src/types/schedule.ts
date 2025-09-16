// 고정 시간 관리 관련 타입 정의
// 새로운 DB 타입들과 호환성을 위해 기존 타입들을 확장

import type { 
  TimeSlot as DBTimeSlot, 
  WeeklySchedule as DBWeeklySchedule,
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
export const convertDBTimeSlotToFrontend = (dbTimeSlot: DBTimeSlot): TimeSlot => ({
  id: dbTimeSlot.id,
  day: dbTimeSlot.day,
  startTime: dbTimeSlot.startTime,
  endTime: dbTimeSlot.endTime,
  activity: dbTimeSlot.activity,
});

export const convertDBWeeklyScheduleToFrontend = (dbSchedule: DBWeeklySchedule): WeeklySchedule => ({
  id: dbSchedule.id,
  name: dbSchedule.name,
  timeSlots: dbSchedule.timeSlots.map(convertDBTimeSlotToFrontend),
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
  monday?: string | boolean | number; // string for activities, boolean for fixed time checkbox, number for net time
  tuesday?: string | boolean | number;
  wednesday?: string | boolean | number;
  thursday?: string | boolean | number;
  friday?: string | boolean | number;
  saturday?: string | boolean | number;
  sunday?: string | boolean | number;
  // 체크박스 상태를 별도로 관리
  mondayChecked?: boolean;
  tuesdayChecked?: boolean;
  wednesdayChecked?: boolean;
  thursdayChecked?: boolean;
  fridayChecked?: boolean;
  saturdayChecked?: boolean;
  sundayChecked?: boolean;
  // 각 요일별 개별 시간 유형 관리
  mondayTimeType?: 'fixed' | 'available' | 'study';
  tuesdayTimeType?: 'fixed' | 'available' | 'study';
  wednesdayTimeType?: 'fixed' | 'available' | 'study';
  thursdayTimeType?: 'fixed' | 'available' | 'study';
  fridayTimeType?: 'fixed' | 'available' | 'study';
  saturdayTimeType?: 'fixed' | 'available' | 'study';
  sundayTimeType?: 'fixed' | 'available' | 'study';
}

// 고정 행 타입
export const FIXED_ROWS: TimeScheduleRow[] = [
  { 
    id: 'fixed-time', 
    timeSlot: '고정시간', 
    isFixed: true, 
    monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '',
    mondayChecked: false, tuesdayChecked: false, wednesdayChecked: false, 
    thursdayChecked: false, fridayChecked: false, saturdayChecked: false, sundayChecked: false
  },
  { 
    id: 'available-time', 
    timeSlot: '가용시간', 
    isFixed: true, 
    monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '',
    mondayChecked: false, tuesdayChecked: false, wednesdayChecked: false, 
    thursdayChecked: false, fridayChecked: false, saturdayChecked: false, sundayChecked: false
  },
  { 
    id: 'net-time', 
    timeSlot: '순공시간', 
    isFixed: true, 
    monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0, saturday: 0, sunday: 0,
    mondayChecked: false, tuesdayChecked: false, wednesdayChecked: false, 
    thursdayChecked: false, fridayChecked: false, saturdayChecked: false, sundayChecked: false
  }
];

export const DAYS_OF_WEEK = [
  { key: 'monday', label: '월', fullLabel: '월요일' },
  { key: 'tuesday', label: '화', fullLabel: '화요일' },
  { key: 'wednesday', label: '수', fullLabel: '수요일' },
  { key: 'thursday', label: '목', fullLabel: '목요일' },
  { key: 'friday', label: '금', fullLabel: '금요일' },
  { key: 'saturday', label: '토', fullLabel: '토요일' },
  { key: 'sunday', label: '일', fullLabel: '일요일' },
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