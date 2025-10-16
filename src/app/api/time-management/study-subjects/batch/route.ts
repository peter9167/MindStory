import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { z } from 'zod';
import { studySubjectCreateSchema, studySubjectUpdateSchema } from '@/lib/validations/study-subject';

export const POST = createBatchApiHandler({
  modelName: 'studySubject',
  validate: (data, operation) => {
    try {
      if (operation === 'create') {
        studySubjectCreateSchema.parse(data);
      } else if (operation === 'update') {
        studySubjectUpdateSchema.parse(data);
      }
      return null; // 검증 성공
    } catch (error) {
      if (error instanceof z.ZodError) {
        // 첫 번째 에러 메시지 반환
        return error.issues[0]?.message || '검증 실패';
      }
      return '검증 중 오류가 발생했습니다.';
    }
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