import type {
  WeeklyTimeTableBatchOperationResponse
} from '@/types/time-management';

// 새로운 TimeSlot API exports
export {
  createDefaultTimeSlot,
  validateTimeSlots,
  timeSlotsApi
} from './timeSlots';

const API_BASE = '/api/time-management/weekly-time-table';

export const weeklyTimeTableApi = {
  /**
   * 주간 시간표 배치 저장 (TimeSlot 기반)
   */
  async batch(request: {
    sessionId: string;
    weeklyScheduleId: string;
    operations: any
  }): Promise<WeeklyTimeTableBatchOperationResponse> {
    try {
      const response = await fetch(`${API_BASE}/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Weekly time table batch error:', error);
      throw error;
    }
  }
};