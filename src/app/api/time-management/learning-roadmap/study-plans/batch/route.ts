import { createBatchApiHandler } from '@/lib/batch-api-handler';

export const POST = createBatchApiHandler({
  modelName: 'roadmapOtherPlan',

  validate: (data, operation) => {
    // 기본적으로 모든 필드는 선택사항
    return null;
  },

  mapCreateFields: (data, userId, sessionId) => ({
    userId,
    sessionId,
    plan: data.plan?.trim() || '',
    expectedTime: data.expectedTime?.trim() || '',
    focusItems: data.focusItems?.trim() || '',
    achievementStrategy: data.achievementStrategy?.trim() || '',
    thingsToGiveUp: data.thingsToGiveUp?.trim() || ''
  }),

  mapUpdateFields: (data) => {
    const updateData: any = {};

    if (data.plan !== undefined) {
      updateData.plan = data.plan?.trim?.() || data.plan;
    }
    if (data.expectedTime !== undefined) {
      updateData.expectedTime = data.expectedTime?.trim?.() || data.expectedTime;
    }
    if (data.focusItems !== undefined) {
      updateData.focusItems = data.focusItems?.trim?.() || data.focusItems;
    }
    if (data.achievementStrategy !== undefined) {
      updateData.achievementStrategy = data.achievementStrategy?.trim?.() || data.achievementStrategy;
    }
    if (data.thingsToGiveUp !== undefined) {
      updateData.thingsToGiveUp = data.thingsToGiveUp?.trim?.() || data.thingsToGiveUp;
    }

    return updateData;
  }
});
