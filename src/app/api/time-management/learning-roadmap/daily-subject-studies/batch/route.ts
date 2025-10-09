import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { convertToTimeType } from '@/lib/time-utils';

export const POST = createBatchApiHandler({
  modelName: 'dailySubjectStudy',

  validate: (data, operation) => {
    if (operation === 'create' && !data.subject?.trim()) {
      return '과목명은 필수입니다.';
    }
    return null;
  },

  mapCreateFields: (data, userId, sessionId) => ({
    userId,
    sessionId,
    subject: data.subject?.trim() || '',
    isCustomSubject: data.isCustomSubject ?? false,
    studyContent: data.studyContent?.trim() || '',
    studyAmount: data.studyAmount?.trim() || '',
    studyStartTime: convertToTimeType(data.studyStartTime),
    studyEndTime: convertToTimeType(data.studyEndTime),
    dailyGoal: data.dailyGoal?.trim() || '',
    studyDate: data.studyDate?.trim() || ''
  }),

  mapUpdateFields: (data) => {
    const updateData: any = {};

    if (data.subject !== undefined) {
      updateData.subject = data.subject?.trim?.() || data.subject;
    }
    if (data.isCustomSubject !== undefined) {
      updateData.isCustomSubject = data.isCustomSubject;
    }
    if (data.studyContent !== undefined) {
      updateData.studyContent = data.studyContent?.trim?.() || data.studyContent;
    }
    if (data.studyAmount !== undefined) {
      updateData.studyAmount = data.studyAmount?.trim?.() || data.studyAmount;
    }
    if (data.studyStartTime !== undefined) {
      updateData.studyStartTime = convertToTimeType(data.studyStartTime);
    }
    if (data.studyEndTime !== undefined) {
      updateData.studyEndTime = convertToTimeType(data.studyEndTime);
    }
    if (data.dailyGoal !== undefined) {
      updateData.dailyGoal = data.dailyGoal?.trim?.() || data.dailyGoal;
    }
    if (data.studyDate !== undefined) {
      updateData.studyDate = data.studyDate?.trim?.() || data.studyDate;
    }

    return updateData;
  }
});
