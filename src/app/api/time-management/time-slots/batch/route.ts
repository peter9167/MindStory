import { createBatchApiHandler } from '@/lib/batch-api-handler';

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

  relationField: 'fixedScheduleSettings', // fixedScheduleId 필드 참조

  validate: (data, operation) => {
    if (operation === 'create') {
      // 시간 형식 검증
      const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

      if (!data.startTime?.trim()) {
        return '시작 시간은 필수입니다.';
      }
      if (!data.endTime?.trim()) {
        return '종료 시간은 필수입니다.';
      }

      if (!timePattern.test(data.startTime.trim())) {
        return '올바른 시작 시간 형식이 아닙니다. (예: 09:00)';
      }
      if (!timePattern.test(data.endTime.trim())) {
        return '올바른 종료 시간 형식이 아닙니다. (예: 10:00)';
      }

      // 요일 검증
      const validDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
      if (!validDays.includes(data.day)) {
        return '올바른 요일이 아닙니다.';
      }

      // 시간 순서 검증
      const [startHour, startMin] = data.startTime.split(':').map(Number);
      const [endHour, endMin] = data.endTime.split(':').map(Number);
      const startMinutes = startHour * 60 + startMin;
      const endMinutes = endHour * 60 + endMin;

      if (startMinutes >= endMinutes) {
        return '종료 시간은 시작 시간보다 늦어야 합니다.';
      }
    }

    return null; // 검증 통과
  },

  mapCreateFields: (data, userId, sessionId, relationData) => {
    if (!relationData) {
      throw new Error('FixedScheduleSettings를 찾을 수 없습니다. 먼저 고정 스케줄 설정을 완료해주세요.');
    }

    return {
      fixedScheduleId: relationData.id,
      day: data.day,
      startTime: data.startTime?.trim() || '',
      endTime: data.endTime?.trim() || '',
      activity: data.activity || '',
      isFixed: data.isFixed || false,
      studyHours: data.studyHours || null,
      netStudyDuration: data.netStudyDuration || 0,
      scheduleStartDate: data.scheduleStartDate || null,
      scheduleEndDate: data.scheduleEndDate || null
    };
  },

  mapUpdateFields: (data) => {
    const updateFields: any = {};

    if (data.day !== undefined) updateFields.day = data.day;
    if (data.startTime !== undefined) {
      updateFields.startTime = data.startTime?.trim?.() || data.startTime;
    }
    if (data.endTime !== undefined) {
      updateFields.endTime = data.endTime?.trim?.() || data.endTime;
    }
    if (data.activity !== undefined) updateFields.activity = data.activity;
    if (data.isFixed !== undefined) updateFields.isFixed = data.isFixed;
    if (data.studyHours !== undefined) updateFields.studyHours = data.studyHours;
    if (data.netStudyDuration !== undefined) updateFields.netStudyDuration = data.netStudyDuration;
    if (data.scheduleStartDate !== undefined) updateFields.scheduleStartDate = data.scheduleStartDate;
    if (data.scheduleEndDate !== undefined) updateFields.scheduleEndDate = data.scheduleEndDate;

    return updateFields;
  }
});