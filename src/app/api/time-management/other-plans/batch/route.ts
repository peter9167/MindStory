import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { prisma } from '@/lib/prisma';

export const POST = createBatchApiHandler({
  modelName: 'otherPlan',
  validate: (data, operation) => {
    const errors = [];

    if (operation === 'create') {
      if (!data.planContent?.trim()) errors.push('계획 내용');
      if (!data.expectedPeriodStartDate) errors.push('시작일');
      if (!data.expectedPeriodEndDate) errors.push('종료일');
    }
    if (operation === 'update') {
      if (data.planContent !== undefined && !data.planContent?.trim()) errors.push('계획 내용');
      if (data.expectedPeriodStartDate !== undefined && !data.expectedPeriodStartDate) errors.push('시작일');
      if (data.expectedPeriodEndDate !== undefined && !data.expectedPeriodEndDate) errors.push('종료일');
    }

    // 날짜 유효성 체크
    if (operation === 'create' && data.expectedPeriodStartDate && data.expectedPeriodEndDate) {
      const startDate = new Date(data.expectedPeriodStartDate);
      const endDate = new Date(data.expectedPeriodEndDate);
      if (startDate > endDate) {
        errors.push('시작일이 종료일보다 늦음');
      }
    }

    if (operation === 'update' && data.expectedPeriodStartDate !== undefined && data.expectedPeriodEndDate !== undefined) {
      if (data.expectedPeriodStartDate && data.expectedPeriodEndDate) {
        const startDate = new Date(data.expectedPeriodStartDate);
        const endDate = new Date(data.expectedPeriodEndDate);
        if (startDate > endDate) {
          errors.push('시작일이 종료일보다 늦음');
        }
      }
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
  mapCreateFields: (data, userId, sessionId, relationData) => ({
    projectPlanId: relationData.id,
    planContent: data.planContent.trim(),
    expectedPeriodStartDate: data.expectedPeriodStartDate ? new Date(data.expectedPeriodStartDate) : null,
    expectedPeriodEndDate: data.expectedPeriodEndDate ? new Date(data.expectedPeriodEndDate) : null,
    confirmed: data.confirmed || false
  }),
  mapUpdateFields: (data) => data
});