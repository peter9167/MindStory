import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { convertToTimeType } from '@/lib/time-utils';

export const POST = createBatchApiHandler({
  modelName: 'studySubject',
  validate: (data, operation) => {
    if (operation === 'create') {
      if (!data.subject?.trim()) return '과목명은 필수입니다.';
      if (!data.priority) return '우선순위는 필수입니다.';
      if (!data.weeklyHours) return '주간 평균시간은 필수입니다.';
      if (!data.rolePerformance) return '역할 수행은 필수입니다.';
    }
    if (operation === 'update') {
      if (data.subject !== undefined && !data.subject?.trim()) return '과목명은 필수입니다.';
      if (data.priority !== undefined && !data.priority) return '우선순위는 필수입니다.';
      if (data.weeklyHours !== undefined && !data.weeklyHours) return '주간 평균시간은 필수입니다.';
      if (data.rolePerformance !== undefined && !data.rolePerformance) return '역할 수행은 필수입니다.';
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