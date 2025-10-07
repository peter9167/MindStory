import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { prisma } from '@/lib/prisma';

export const POST = createBatchApiHandler({
  modelName: 'strategicSubjectPlan',
  validate: (data, operation) => {
    if (operation === 'create') {
      if (!data.subjectName?.trim()) {
        return '과목명은 필수입니다.';
      }
    }
    if (operation === 'update') {
      if (data.subjectName !== undefined && !data.subjectName?.trim()) {
        return '과목명은 필수입니다.';
      }
    }
    return null;
  },
  getRelationData: async (authResult, sessionId) => {
    // StrategicSubjectSelection 찾기 또는 생성
    let strategicSelection = await prisma.strategicSubjectSelection.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
    });

    if (!strategicSelection) {
      // 기본값으로 생성
      strategicSelection = await prisma.strategicSubjectSelection.create({
        data: {
          userId: authResult.user.id,
          sessionId,
          gradeLevel: 1,
          semester: 1,
          examType: '중간고사',
          educationStage: 'middle-high',
          ratingSystem: '9등급제'
        }
      });
    }

    return strategicSelection;
  },
  relationField: 'strategicSelection',
  mapCreateFields: (data, userId, sessionId, relationData) => ({
    strategicSelectionId: relationData.id,
    rankOrder: data.rankOrder ? parseInt(data.rankOrder) : 1,
    strategicSubject: data.strategicSubject?.trim() || '',
    subjectName: data.subjectName.trim(),
    targetScore: data.targetScore ? parseInt(data.targetScore) : null,
    gradeTarget: data.gradeTarget?.trim() || '',
    studyMaterials: data.studyMaterials?.trim() || null,
    supportResources: data.supportResources?.trim() || null
  }),
  mapUpdateFields: (data) => {
    const updateData: any = {};

    if (data.rankOrder !== undefined) {
      updateData.rankOrder = parseInt(data.rankOrder);
    }
    if (data.strategicSubject !== undefined) {
      updateData.strategicSubject = data.strategicSubject?.trim() || '';
    }
    if (data.subjectName !== undefined) {
      updateData.subjectName = data.subjectName.trim();
    }
    if (data.targetScore !== undefined) {
      updateData.targetScore = data.targetScore ? parseInt(data.targetScore) : null;
    }
    if (data.gradeTarget !== undefined) {
      updateData.gradeTarget = data.gradeTarget?.trim() || '';
    }
    if (data.studyMaterials !== undefined) {
      updateData.studyMaterials = data.studyMaterials?.trim() || null;
    }
    if (data.supportResources !== undefined) {
      updateData.supportResources = data.supportResources?.trim() || null;
    }

    return updateData;
  }
});
