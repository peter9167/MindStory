import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { prisma } from '@/lib/prisma';

export const POST = createBatchApiHandler({
  modelName: 'projectGoal',
  validate: (data, operation) => {
    if (operation === 'create') {
      if (!data.category?.trim() || !data.goal?.trim()) {
        return '카테고리와 목표는 필수입니다.';
      }
    }
    if (operation === 'update') {
      if (data.category !== undefined && !data.category?.trim()) {
        return '카테고리는 필수입니다.';
      }
      if (data.goal !== undefined && !data.goal?.trim()) {
        return '목표는 필수입니다.';
      }
    }
    return null;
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
  mapCreateFields: (data, userId, sessionId, relationData) => ({
    projectPlanId: relationData.id,
    category: data.category.trim(),
    goal: data.goal.trim(),
    confirmed: data.confirmed || false
  }),
  mapUpdateFields: (data) => data
});