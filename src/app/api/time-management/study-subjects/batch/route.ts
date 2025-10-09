import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { convertToTimeType } from '@/lib/time-utils';

export const POST = createBatchApiHandler({
  modelName: 'studySubject',
  validate: (data, operation) => {
    if (operation === 'create' && !data.subject?.trim()) {
      return '과목명은 필수입니다.';
    }
    if (operation === 'update' && data.subject !== undefined && !data.subject?.trim()) {
      return '과목명은 필수입니다.';
    }
    return null;
  },
  mapCreateFields: (data, userId, sessionId) => ({
    userId,
    sessionId,
    subject: data.subject.trim(),
    textbook: data.textbook?.trim() || '',
    purpose: data.purpose?.trim() || '',
    priority: data.priority || '보통',
    weeklyHours: convertToTimeType(data.weeklyHours),
    periodStartDate: data.periodStartDate ? new Date(data.periodStartDate) : null,
    periodEndDate: data.periodEndDate ? new Date(data.periodEndDate) : null,
    progressStatus: data.progressStatus || '현재까지',
    rolePerformance: data.rolePerformance || '스스로'
  }),
  mapUpdateFields: (data) => {
    const updateData: any = { ...data };
    if (data.weeklyHours !== undefined) {
      updateData.weeklyHours = convertToTimeType(data.weeklyHours);
    }
    if (data.periodStartDate !== undefined) {
      updateData.periodStartDate = data.periodStartDate ? new Date(data.periodStartDate) : null;
    }
    if (data.periodEndDate !== undefined) {
      updateData.periodEndDate = data.periodEndDate ? new Date(data.periodEndDate) : null;
    }
    return updateData;
  }
});