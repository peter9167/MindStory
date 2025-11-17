import { v4 as uuidv4 } from 'uuid';
import type { SchoolTimetable, TimetableCell } from '@/types/time-management/school-timetable.types';
import { createEmptyCells } from '@/types/time-management/school-timetable.types';

/**
 * 학교 시간표 Adapter
 * useAutoSave 훅이 평면 배열(T[])을 요구하므로,
 * 중첩 객체(SchoolTimetable) ↔ 평면 배열(TimetableCell[]) 변환 제공
 */

/**
 * SchoolTimetable → TimetableCell[] 변환
 * useAutoSave의 loadData에서 사용
 */
export const timetableToArray = (timetable: SchoolTimetable | null): TimetableCell[] => {
  return timetable?.cells || [];
};

/**
 * TimetableCell[] → SchoolTimetable 변환
 * useAutoSave의 saveData에서 사용
 *
 * @param cells - 시간표 셀 배열
 * @param periodsPerDay - 하루 교시 수
 * @param userId - 사용자 ID
 * @param sessionId - 세션 ID
 * @param existingTimetableId - 기존 시간표 ID (없으면 새로 생성)
 */
export const arrayToTimetable = (
  cells: TimetableCell[],
  periodsPerDay: number,
  userId: string,
  sessionId: string,
  existingTimetableId?: string
): SchoolTimetable => {
  const timetableId = existingTimetableId || uuidv4();

  // 셀이 없으면 빈 셀 배열 생성
  const finalCells = cells.length > 0
    ? cells.map(cell => ({ ...cell, timetableId })) // timetableId 동기화
    : createEmptyCells(timetableId, userId, sessionId, periodsPerDay);

  return {
    id: timetableId,
    userId,
    sessionId,
    periodsPerDay,
    cells: finalCells,
    isActive: true,
  };
};
