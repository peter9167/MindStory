import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_CATEGORIES } from '@/lib/constants/activity-categories';

/**
 * GET /api/time-management/custom-activities?sessionId={sessionId}
 *
 * DB에 저장된 TimeSlot과 SelfObservationRecord에서
 * DEFAULT_CATEGORIES에 없는 사용자 정의 활동들을 추출하고,
 * 각 활동의 사용 횟수를 함께 반환합니다.
 */
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    // DEFAULT_CATEGORIES의 모든 activities를 평탄화
    const defaultActivities = new Set(
      DEFAULT_CATEGORIES.flatMap(category => category.activities)
    );

    // TimeSlot에서 activity와 개수 추출
    const timeSlots = await prisma.timeSlot.findMany({
      where: {
        fixedScheduleSettings: {
          userId,
          sessionId
        }
      },
      select: {
        activity: true
      }
    });

    // SelfObservationRecord에서 activity와 개수 추출
    const selfObservationRecords = await prisma.selfObservationRecord.findMany({
      where: {
        selfObservation: {
          userId,
          sessionId
        }
      },
      select: {
        activity: true
      }
    });

    // 활동별 사용 횟수 계산
    const activityCounts = new Map<string, number>();

    timeSlots.forEach(slot => {
      if (slot.activity && slot.activity.trim()) {
        const activity = slot.activity.trim();
        activityCounts.set(activity, (activityCounts.get(activity) || 0) + 1);
      }
    });

    selfObservationRecords.forEach(record => {
      if (record.activity && record.activity.trim()) {
        const activity = record.activity.trim();
        activityCounts.set(activity, (activityCounts.get(activity) || 0) + 1);
      }
    });

    // DEFAULT_CATEGORIES에 없는 활동만 필터링하고 사용 횟수와 함께 반환
    const customActivities = Array.from(activityCounts.entries())
      .filter(([activity]) => !defaultActivities.has(activity))
      .filter(([activity]) => activity !== 'custom') // 'custom'은 제외
      .map(([activity, count]) => ({
        name: activity,
        usageCount: count
      }))
      .sort((a, b) => a.name.localeCompare(b.name)); // 이름 순 정렬

    return NextResponse.json(customActivities);
  } catch (error) {
    console.error('Failed to fetch custom activities:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/time-management/custom-activities?sessionId={sessionId}&activity={activityName}
 *
 * 사용자 정의 활동을 삭제합니다.
 * 해당 활동을 사용하는 모든 TimeSlot과 SelfObservationRecord를 삭제합니다.
 */
export async function DELETE(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const activityName = searchParams.get('activity');

    if (!sessionId || !activityName) {
      return NextResponse.json(
        { error: 'sessionId and activity are required' },
        { status: 400 }
      );
    }

    // 트랜잭션으로 안전하게 삭제
    await prisma.$transaction(async (tx) => {
      // TimeSlot에서 해당 활동을 사용하는 레코드 삭제
      await tx.timeSlot.deleteMany({
        where: {
          fixedScheduleSettings: {
            userId,
            sessionId
          },
          activity: activityName
        }
      });

      // SelfObservationRecord에서 해당 활동을 사용하는 레코드 삭제
      await tx.selfObservationRecord.deleteMany({
        where: {
          selfObservation: {
            userId,
            sessionId
          },
          activity: activityName
        }
      });
    });

    return NextResponse.json({ success: true, message: '활동이 삭제되었습니다.' });
  } catch (error) {
    console.error('Failed to delete custom activity:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
