// 고정 시간 관리 관련 타입 정의

export interface TimeSlot {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  activity: string;
  category: string;
  color?: string;
  description?: string;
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

// 시간별 주간 스케줄 행 데이터
export interface TimeScheduleRow {
  id: string;
  timeSlot: string; // 예: "07:00-08:00"
  monday?: string;
  tuesday?: string;
  wednesday?: string;
  thursday?: string;
  friday?: string;
  saturday?: string;
  sunday?: string;
}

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