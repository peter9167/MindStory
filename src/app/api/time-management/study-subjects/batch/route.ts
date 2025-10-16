import { createBatchApiHandler } from '@/lib/batch-api-handler';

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
    weeklyHours: data.weeklyHours,
    learningPeriod: data.learningPeriod || '1주',
    rolePerformance: data.rolePerformance || '스스로'
  }),
  mapUpdateFields: (data) => {
    const updateData: any = { ...data };
    if (data.weeklyHours !== undefined) {
      updateData.weeklyHours = data.weeklyHours;
    }
    if (data.learningPeriod !== undefined) {
      updateData.learningPeriod = data.learningPeriod;
    }
    return updateData;
  }
});