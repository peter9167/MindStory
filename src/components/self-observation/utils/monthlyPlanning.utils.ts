import { WeeklyPlanRow } from '../types/monthlyPlanning.types';

/**
 * 월간 계획 유틸리티 함수들
 */

// 기본 주간 계획 행 생성
export const createDefaultWeeklyPlanRow = (weekNumber: number): WeeklyPlanRow => ({
  id: `week-${Date.now()}-${Math.random()}`,
  weekLabel: `${weekNumber}주차`,
  monday: '',
  tuesday: '',
  wednesday: '',
  thursday: '',
  friday: '',
  saturday: '',
  sunday: '',
  mondayCompleted: false,
  tuesdayCompleted: false,
  wednesdayCompleted: false,
  thursdayCompleted: false,
  fridayCompleted: false,
  saturdayCompleted: false,
  sundayCompleted: false
});

// 날짜를 안전하게 문자열로 변환하는 헬퍼 함수
export const formatDateToString = (date: Date | string | undefined): string | undefined => {
  if (!date) return undefined;
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return undefined;
    return dateObj.toISOString().split('T')[0];
  } catch {
    return undefined;
  }
};

// 월의 주차 계산 함수
export const getWeekOfMonth = (date: Date): number => {
  const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstMonday = new Date(firstDayOfMonth);
  const daysUntilMonday = (1 - firstDayOfMonth.getDay() + 7) % 7;
  firstMonday.setDate(firstDayOfMonth.getDate() + daysUntilMonday);
  
  const diffTime = date.getTime() - firstMonday.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return Math.floor(diffDays / 7) + 1;
};

// 요일 이름 가져오기
export const getDayName = (dayIndex: number): string => {
  const dayNames = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
  return dayNames[dayIndex];
};

// 주차별 계획인지 확인하는 함수
export const isWeeklyPlan = (event: any): boolean => {
  return event.id?.includes('weekly-plan-') || 
         event.id?.includes('table-event-') || 
         event.description?.includes('주차 계획') || 
         event.title?.includes('[') || 
         event.extendedProps?.isWeeklyPlan;
};