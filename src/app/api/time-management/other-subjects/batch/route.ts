import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { prisma } from '@/lib/prisma';

export const POST = createBatchApiHandler({
  modelName: 'otherSubject',
  validate: (data, operation) => {
    if (operation === 'create') {
      if (!data.subjectName?.trim()) {
        return '과목은 필수입니다.';
      }
    }
    if (operation === 'update') {
      if (data.subjectName !== undefined && !data.subjectName?.trim()) {
        return '과목은 필수입니다.';
      }
    }
    return null;
  },
  getRelationData: async (authResult, sessionId) => {
    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== authResult.user.id) {
      throw new Error('세션에 대한 권한이 없습니다.');
    }

    // StrategicSubjectSelection 찾기 또는 생성
    let strategicSelection = await prisma.strategicSubjectSelection.findFirst({
      where: {
        sessionId
      }
    });

    if (!strategicSelection) {
      // 기본값으로 생성
      strategicSelection = await prisma.strategicSubjectSelection.create({
        data: {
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
    subjectName: data.subjectName.trim(),
    score: data.score ? parseInt(data.score) : null,
    gradeLevel: data.gradeLevel?.trim() || '',
    notes: data.notes?.trim() || null
  }),
  mapUpdateFields: (data) => {
    const updateData: any = {};

    if (data.subjectName !== undefined) {
      updateData.subjectName = data.subjectName.trim();
    }
    if (data.score !== undefined) {
      updateData.score = data.score ? parseInt(data.score) : null;
    }
    if (data.gradeLevel !== undefined) {
      updateData.gradeLevel = data.gradeLevel?.trim() || '';
    }
    if (data.notes !== undefined) {
      updateData.notes = data.notes?.trim() || null;
    }

    return updateData;
  }
});
