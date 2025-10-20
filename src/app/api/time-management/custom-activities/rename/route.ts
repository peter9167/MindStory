import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const renameSchema = z.object({
  oldName: z.string().min(1, '기존 활동 이름이 필요합니다'),
  newName: z.string().min(1, '새 활동 이름이 필요합니다'),
  sessionId: z.string().min(1, 'sessionId가 필요합니다')
});

/**
 * PUT /api/time-management/custom-activities/rename
 *
 * 사용자 정의 활동의 이름을 변경합니다.
 * 해당 sessionId의 모든 TimeSlot과 SelfObservationRecord에서
 * oldName을 newName으로 일괄 변경합니다.
 */
export async function PUT(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;
    const body = await request.json();

    // 요청 데이터 검증
    const validation = renameSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { oldName, newName, sessionId } = validation.data;

    // 트랜잭션으로 일괄 업데이트
    const result = await prisma.$transaction(async (tx) => {
      // 1. TimeSlot 업데이트
      const timeSlotUpdateResult = await tx.timeSlot.updateMany({
        where: {
          fixedScheduleSettings: {
            userId,
            sessionId
          },
          activity: oldName
        },
        data: {
          activity: newName
        }
      });

      // 2. SelfObservationRecord 업데이트
      const selfObservationUpdateResult = await tx.selfObservationRecord.updateMany({
        where: {
          selfObservation: {
            userId,
            sessionId
          },
          activity: oldName
        },
        data: {
          activity: newName
        }
      });

      return {
        timeSlotsUpdated: timeSlotUpdateResult.count,
        selfObservationRecordsUpdated: selfObservationUpdateResult.count
      };
    });

    return NextResponse.json({
      success: true,
      message: '활동 이름이 변경되었습니다.',
      ...result
    });
  } catch (error) {
    console.error('Failed to rename custom activity:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
