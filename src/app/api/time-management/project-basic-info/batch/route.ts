import { createBatchApiHandler } from '@/lib/batch-api-handler';

export const POST = createBatchApiHandler({
  modelName: 'projectPlan',
  validate: (data, operation) => {
    if (operation === 'create' && !data.projectName?.trim()) {
      return '프로젝트명은 필수입니다.';
    }
    if (operation === 'update' && data.projectName !== undefined && !data.projectName?.trim()) {
      return '프로젝트명은 필수입니다.';
    }
    return null;
  },
  // 세션당 하나만 허용하도록 기존 데이터 확인
  getRelationData: async (authResult, sessionId) => {
    const { prisma } = await import('@/lib/prisma');
    const existingProjectPlan = await prisma.projectPlan.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
    });
    return { existingProjectPlan };
  },
  mapCreateFields: (data, userId, sessionId, relationData) => {
    // 이미 존재하면 생성하지 않고 null 반환 (스킵)
    if (relationData?.existingProjectPlan) {
      console.log('🔄 ProjectPlan 이미 존재함 - 생성 스킵:', {
        existingId: relationData.existingProjectPlan.id,
        sessionId,
        userId
      });
      return null;
    }

    console.log('✨ 새 ProjectPlan 생성:', {
      projectName: data.projectName?.trim(),
      strategy: data.strategy?.trim(),
      sessionId,
      userId
    });

    return {
      userId,
      sessionId,
      projectName: data.projectName?.trim() || '',
      strategy: data.strategy?.trim() || ''
    };
  },
  mapUpdateFields: (data) => {
    const updateData: any = {};
    if (data.projectName !== undefined) {
      updateData.projectName = data.projectName?.trim() || '';
    }
    if (data.strategy !== undefined) {
      updateData.strategy = data.strategy?.trim() || '';
    }
    return updateData;
  }
});