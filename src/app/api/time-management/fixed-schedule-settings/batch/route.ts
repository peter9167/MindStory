import { createBatchApiHandler } from '@/lib/batch-api-handler';

/**
 * POST /api/time-management/fixed-schedule-settings/batch
 * 고정 시간표 설정 배치 처리 - 배치 API 가이드 패턴 적용
 */
export const POST = createBatchApiHandler({
  modelName: 'fixedScheduleSettings',

  validate: (data, operation) => {
    if (operation === 'create') {
      if (!data.name?.trim()) {
        return '스케줄 이름은 필수입니다.';
      }
      if (!data.startDate || !data.endDate) {
        return '시작일과 종료일은 필수입니다.';
      }

      const start = new Date(data.startDate);
      const end = new Date(data.endDate);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return '올바른 날짜 형식이 아닙니다.';
      }

      if (start >= end) {
        return '종료일은 시작일보다 늦어야 합니다.';
      }
    }

    return null; // 검증 통과
  },

  mapCreateFields: (data, userId, sessionId) => ({
    userId,
    sessionId,
    name: data.name?.trim() || '',
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate)
  }),

  mapUpdateFields: (data) => {
    const updateFields: any = {};

    if (data.name !== undefined) {
      updateFields.name = data.name?.trim?.() || data.name;
    }
    if (data.startDate !== undefined) {
      updateFields.startDate = new Date(data.startDate);
    }
    if (data.endDate !== undefined) {
      updateFields.endDate = new Date(data.endDate);
    }

    return updateFields;
  }
});