import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { prisma } from '@/lib/prisma';
import { convertToTimeType } from '@/lib/time-utils';

export const POST = createBatchApiHandler({
  modelName: 'studyPlan',
  validate: (data, operation) => {
    const errors = [];

    if (operation === 'create') {
      if (!data.subject?.trim()) errors.push('과목');
      if (!data.learningContent?.trim()) errors.push('학습 내용');
      if (!data.targetGoal?.trim()) errors.push('도달 목표');
      if (!data.resources?.trim()) errors.push('활용 자원');
      if (!data.expectedHours) errors.push('예상 시간');
      if (!data.projectGoalId) errors.push('연결된 목표');
    }

    if (operation === 'update') {
      if (data.subject !== undefined && !data.subject?.trim()) errors.push('과목');
      if (data.learningContent !== undefined && !data.learningContent?.trim()) errors.push('학습 내용');
      if (data.targetGoal !== undefined && !data.targetGoal?.trim()) errors.push('도달 목표');
      if (data.resources !== undefined && !data.resources?.trim()) errors.push('활용 자원');
      if (data.projectGoalId !== undefined && !data.projectGoalId) errors.push('연결된 목표');
    }

    return errors.length > 0 ? `다음 항목을 확인해주세요: ${errors.join(', ')}` : null;
  },
  getRelationData: async (authResult, sessionId) => {
    // ProjectPlan 찾기 또는 생성
    let projectPlan = await prisma.projectPlan.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
    });

    if (!projectPlan) {
      projectPlan = await prisma.projectPlan.create({
        data: {
          userId: authResult.user.id,
          sessionId,
          projectName: '',
          strategy: ''
        }
      });
    }

    return projectPlan;
  },
  relationField: 'projectPlan',
  mapCreateFields: (data, userId, sessionId, relationData) => {
    const mappedData = {
      projectPlanId: relationData.id,
      projectGoalId: data.projectGoalId || null,
      subject: data.subject.trim(),
      learningContent: data.learningContent.trim(),
      targetGoal: data.targetGoal.trim(),
      resources: data.resources.trim(),
      expectedHours: convertToTimeType(data.expectedHours),
      confirmed: data.confirmed || false
    };

    console.log('🎯 StudyPlan mapCreateFields:', {
      input: data,
      output: mappedData,
      relationData: relationData?.id
    });

    return mappedData;
  },
  mapUpdateFields: (data) => {
    const updateData: any = {};

    // undefined인 필드는 업데이트하지 않음 (기존 값 유지)
    if (data.projectGoalId !== undefined) {
      updateData.projectGoalId = data.projectGoalId || null;
    }
    if (data.subject !== undefined) {
      updateData.subject = data.subject?.trim?.() || data.subject;
    }
    if (data.learningContent !== undefined) {
      updateData.learningContent = data.learningContent?.trim?.() || data.learningContent;
    }
    if (data.targetGoal !== undefined) {
      updateData.targetGoal = data.targetGoal?.trim?.() || data.targetGoal;
    }
    if (data.resources !== undefined) {
      updateData.resources = data.resources?.trim?.() || data.resources;
    }
    if (data.expectedHours !== undefined) {
      updateData.expectedHours = convertToTimeType(data.expectedHours);
    }
    if (data.confirmed !== undefined) {
      updateData.confirmed = data.confirmed;
    }

    return updateData;
  }
});