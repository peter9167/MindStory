import { createBatchApiHandler } from '@/lib/batch-api-handler';

/**
 * POST /api/time-management/net-study-times/batch
 * 순공시간 배치 처리 - 배치 API 가이드 패턴 적용
 */
export const POST = createBatchApiHandler({
  modelName: 'netStudyTime',

  // NetStudyTime은 독립적이므로 관계 데이터 불필요
  getRelationData: async () => null,

  validate: (data, operation) => {
    if (operation === 'create') {
      // date 검증
      if (!data.date) {
        return '날짜는 필수입니다.';
      }

      // date가 유효한 날짜인지 검증
      const dateObj = new Date(data.date);
      if (isNaN(dateObj.getTime())) {
        return '유효하지 않은 날짜 형식입니다.';
      }

      // duration 검증
      if (data.duration === undefined || data.duration === null) {
        return '순공시간(duration)은 필수입니다.';
      }

      if (typeof data.duration !== 'number' || data.duration < 0) {
        return '순공시간은 0 이상의 숫자여야 합니다.';
      }
    }

    if (operation === 'update') {
      // update 시에는 duration만 검증
      if (data.duration !== undefined) {
        if (typeof data.duration !== 'number' || data.duration < 0) {
          return '순공시간은 0 이상의 숫자여야 합니다.';
        }
      }
    }

    return null; // 검증 통과
  },

  mapCreateFields: (data) => {
    return {
      date: new Date(data.date),
      duration: data.duration
    };
  },

  mapUpdateFields: (data) => {
    const updateFields: any = {};

    if (data.duration !== undefined) {
      updateFields.duration = data.duration;
    }

    // date는 unique 제약이 있으므로 업데이트 불가
    // date를 변경하려면 delete + create 해야 함

    return updateFields;
  }
});
