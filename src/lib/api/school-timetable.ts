import { v4 as uuidv4 } from 'uuid';
import type { SchoolTimetable, TimetableCell } from '@/types/time-management/school-timetable.types';
import { createDefaultSchoolTimetable } from '@/types/time-management/school-timetable.types';
import { timetableToArray, arrayToTimetable } from '@/lib/adapters/school-timetable';

/**
 * 학교 시간표 API 클라이언트
 */
export const schoolTimetableApi = {
  /**
   * 세션의 학교 시간표 가져오기 (useAutoSave용)
   * SchoolTimetable을 TimetableCell[] 배열로 변환하여 반환
   */
  getAll: async (sessionId: string): Promise<TimetableCell[]> => {
    const timetable = await schoolTimetableApi.get(sessionId);
    return timetableToArray(timetable);
  },

  /**
   * 학교 시간표 저장 (useAutoSave용)
   * TimetableCell[] 배열을 받아 SchoolTimetable로 변환 후 저장
   *
   * @param sessionId - 세션 ID
   * @param cells - 시간표 셀 배열
   * @param periodsPerDay - 하루 교시 수
   * @param userId - 사용자 ID
   * @param existingTimetableId - 기존 시간표 ID (옵션)
   */
  saveAll: async (
    sessionId: string,
    cells: TimetableCell[],
    periodsPerDay: number,
    userId: string,
    existingTimetableId?: string
  ): Promise<void> => {
    const timetable = arrayToTimetable(cells, periodsPerDay, userId, sessionId, existingTimetableId);
    await schoolTimetableApi.save(sessionId, timetable);
  },

  /**
   * 세션의 학교 시간표 가져오기
   * 없으면 null 반환
   */
  get: async (sessionId: string): Promise<SchoolTimetable | null> => {
    try {
      const response = await fetch(
        `/api/time-management/school-timetable?sessionId=${sessionId}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      // 데이터가 없으면 null 반환
      if (!result.success || !result.data) {
        return null;
      }

      return result.data;
    } catch (error) {
      console.error('Failed to fetch school timetable:', error);
      return null;
    }
  },

  /**
   * 학교 시간표 저장 (Upsert)
   * 존재하면 업데이트, 없으면 생성
   */
  save: async (sessionId: string, data: SchoolTimetable): Promise<SchoolTimetable> => {
    const response = await fetch('/api/time-management/school-timetable', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ sessionId, data }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '저장에 실패했습니다.');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * 학교 시간표 삭제
   */
  delete: async (sessionId: string): Promise<void> => {
    const response = await fetch(
      `/api/time-management/school-timetable?sessionId=${sessionId}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '삭제에 실패했습니다.');
    }
  },
};

/**
 * 기본 학교 시간표 생성 함수 (클라이언트 UUID 사용)
 */
export const createDefaultSchoolTimetableItem = (
  userId: string,
  sessionId: string,
  periodsPerDay: number = 7
): SchoolTimetable => {
  // createDefaultSchoolTimetable이 이미 id를 생성하므로 그대로 반환
  return createDefaultSchoolTimetable(userId, sessionId, periodsPerDay);
};

// Zod 검증 함수 re-export
export { validateSchoolTimetable } from '@/lib/validations/school-timetable';
