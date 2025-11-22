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

    // TimeSlot에서 activity, isFixed, isNetStudy 추출
    const timeSlots = await prisma.timeSlot.findMany({
      where: {
        fixedScheduleSettings: {
          userId,
          sessionId
        }
      },
      select: {
        activity: true,
        isFixed: true,
        isNetStudy: true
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

    // 활동별 타입별 사용 횟수 계산 (같은 이름의 활동은 하나의 타입만 가져야 함)
    const activityTypeCount = new Map<string, Map<string, { count: number; isFixed: boolean; isNetStudy: boolean }>>();

    timeSlots.forEach(slot => {
      if (slot.activity && slot.activity.trim()) {
        const activity = slot.activity.trim();
        const typeKey = `${slot.isFixed}-${slot.isNetStudy}`;

        if (!activityTypeCount.has(activity)) {
          activityTypeCount.set(activity, new Map());
        }
        const typeMap = activityTypeCount.get(activity)!;

        if (typeMap.has(typeKey)) {
          typeMap.get(typeKey)!.count++;
        } else {
          typeMap.set(typeKey, {
            count: 1,
            isFixed: slot.isFixed,
            isNetStudy: slot.isNetStudy
          });
        }
      }
    });

    // SelfObservationRecord 처리 (가용시간으로 간주)
    selfObservationRecords.forEach(record => {
      if (record.activity && record.activity.trim()) {
        const activity = record.activity.trim();
        const typeKey = 'false-false'; // 가용시간

        if (!activityTypeCount.has(activity)) {
          activityTypeCount.set(activity, new Map());
        }
        const typeMap = activityTypeCount.get(activity)!;

        if (typeMap.has(typeKey)) {
          typeMap.get(typeKey)!.count++;
        } else {
          typeMap.set(typeKey, {
            count: 1,
            isFixed: false,
            isNetStudy: false
          });
        }
      }
    });

    // 활동별로 가장 많이 사용된 타입 선택
    const activityData = new Map<string, { count: number; isFixed: boolean; isNetStudy: boolean }>();

    for (const [activity, typeMap] of activityTypeCount.entries()) {
      let maxCount = 0;
      let selectedType = { isFixed: false, isNetStudy: false };
      let totalCount = 0;

      for (const typeData of typeMap.values()) {
        totalCount += typeData.count;
        if (typeData.count > maxCount) {
          maxCount = typeData.count;
          selectedType = { isFixed: typeData.isFixed, isNetStudy: typeData.isNetStudy };
        }
      }

      activityData.set(activity, {
        count: totalCount,
        ...selectedType
      });
    }

    // DEFAULT_CATEGORIES에 없는 활동만 필터링하고 타입 정보와 사용 횟수 함께 반환
    const customActivities = Array.from(activityData.entries())
      .filter(([activity]) => !defaultActivities.has(activity))
      .filter(([activity]) => activity !== 'custom') // 'custom'은 제외
      .map(([activity, data]) => ({
        name: activity,
        isFixed: data.isFixed,
        isNetStudy: data.isNetStudy,
        usageCount: data.count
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
    const result = await prisma.$transaction(async (tx) => {
      // TimeSlot에서 해당 활동을 사용하는 레코드 삭제
      const timeSlotsDeleted = await tx.timeSlot.deleteMany({
        where: {
          fixedScheduleSettings: {
            userId,
            sessionId
          },
          activity: activityName
        }
      });

      // SelfObservationRecord에서 해당 활동을 사용하는 레코드 삭제
      const selfObservationDeleted = await tx.selfObservationRecord.deleteMany({
        where: {
          selfObservation: {
            userId,
            sessionId
          },
          activity: activityName
        }
      });

      return {
        timeSlotsDeleted: timeSlotsDeleted.count,
        selfObservationRecordsDeleted: selfObservationDeleted.count
      };
    });

    return NextResponse.json({
      success: true,
      message: '활동이 삭제되었습니다.',
      ...result
    });
  } catch (error) {
    console.error('Failed to delete custom activity:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
