import { createBatchApiHandler } from '@/lib/batch-api-handler';
import dayjs from '@/utils/dayjs';

/**
 * POST /api/time-management/time-slots/batch
 * 시간슬롯 배치 처리 - 배치 API 가이드 패턴 적용
 */
export const POST = createBatchApiHandler({
  modelName: 'timeSlot',

  // WeeklySchedule 관계 처리
  getRelationData: async (authResult, sessionId) => {
    const { prisma } = await import('@/lib/prisma');

    // sessionId로 WeeklySchedule 찾기
    const weeklySchedule = await prisma.fixedScheduleSettings.findFirst({
      where: {
        sessionId: sessionId,
        userId: authResult.user!.id
      }
    });

    return weeklySchedule;
  },

  relationField: 'fixedSchedule', // fixedScheduleId 필드 참조

  validate: (data, operation) => {
    if (operation === 'create') {
      // startDateTime과 endDateTime 검증
      if (!data.startDateTime) {
        return '시작 시간은 필수입니다.';
      }
      if (!data.endDateTime) {
        return '종료 시간은 필수입니다.';
      }

      // 시간 순서 검증
      const start = new Date(data.startDateTime);
      const end = new Date(data.endDateTime);

      if (start >= end) {
        return '종료 시간은 시작 시간보다 늦어야 합니다.';
      }
    }

    return null; // 검증 통과
  },

  mapCreateFields: (data, userId, sessionId, relationData) => {
    if (!relationData) {
      throw new Error('FixedScheduleSettings를 찾을 수 없습니다. 먼저 고정 스케줄 설정을 완료해주세요.');
    }

    // 프론트에서 전송된 ISO string을 그대로 Date로 변환
    const startDateTime = dayjs(data.startDateTime).toDate();
    const endDateTime = dayjs(data.endDateTime).toDate();

    return {
      fixedScheduleId: relationData.id,
      startDateTime,
      endDateTime,
      activity: data.activity || '',
      isFixed: data.isFixed || false,
      studyHours: data.studyHours || null,
      netStudyDuration: data.netStudyDuration || 0
    };
  },

  mapUpdateFields: (data) => {
    const updateFields: any = {};

    // DateTime 업데이트 - 프론트에서 전송된 ISO string을 그대로 Date로 변환
    if (data.startDateTime !== undefined) {
      updateFields.startDateTime = dayjs(data.startDateTime).toDate();
    }

    if (data.endDateTime !== undefined) {
      updateFields.endDateTime = dayjs(data.endDateTime).toDate();
    }

    if (data.activity !== undefined) updateFields.activity = data.activity;
    if (data.isFixed !== undefined) updateFields.isFixed = data.isFixed;
    if (data.studyHours !== undefined) updateFields.studyHours = data.studyHours;
    if (data.netStudyDuration !== undefined) updateFields.netStudyDuration = data.netStudyDuration;

    return updateFields;
  }
});