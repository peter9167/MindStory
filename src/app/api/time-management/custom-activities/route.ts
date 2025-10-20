import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_CATEGORIES } from '@/lib/constants/activity-categories';

/**
 * GET /api/time-management/custom-activities?sessionId={sessionId}
 *
 * DB에 저장된 TimeSlot과 SelfObservationRecord에서
 * DEFAULT_CATEGORIES에 없는 사용자 정의 활동들을 추출합니다.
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

    // TimeSlot에서 activity 추출
    const timeSlots = await prisma.timeSlot.findMany({
      where: {
        fixedScheduleSettings: {
          userId,
          sessionId
        }
      },
      select: {
        activity: true
      },
      distinct: ['activity']
    });

    // SelfObservationRecord에서 activity 추출
    const selfObservationRecords = await prisma.selfObservationRecord.findMany({
      where: {
        selfObservation: {
          userId,
          sessionId
        }
      },
      select: {
        activity: true
      },
      distinct: ['activity']
    });

    // 모든 activity 수집
    const allActivities = new Set<string>();

    timeSlots.forEach(slot => {
      if (slot.activity && slot.activity.trim()) {
        allActivities.add(slot.activity.trim());
      }
    });

    selfObservationRecords.forEach(record => {
      if (record.activity && record.activity.trim()) {
        allActivities.add(record.activity.trim());
      }
    });

    // DEFAULT_CATEGORIES에 없는 활동만 필터링
    const customActivities = Array.from(allActivities)
      .filter(activity => !defaultActivities.has(activity))
      .filter(activity => activity !== 'custom') // 'custom'은 제외
      .sort(); // 알파벳 순 정렬

    return NextResponse.json(customActivities);
  } catch (error) {
    console.error('Failed to fetch custom activities:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
