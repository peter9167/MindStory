import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { TimeSlotWithSchedule } from '@/types/time-management';

/**
 * GET /api/time-management/weekly-time-table
 * 주간 시간표 목록 조회 (세션별 필터링 가능)
 */
export async function GET(request: NextRequest): Promise<NextResponse<{ success: boolean; data: TimeSlotWithSchedule[] }>> {
  try {
    // 1. 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, data: [] },
        { status: 401 }
      );
    }

    // 2. 쿼리 파라미터에서 sessionId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    // 3. TimeSlot 실제 DB 조회 (WeeklySchedule과 관계 포함)
    const timeSlots = await prisma.timeSlot.findMany({
      where: {
        fixedScheduleSettings: {
          userId: authResult.user.id,
          ...(sessionId && { sessionId })
        }
      },
      include: {
        fixedScheduleSettings: true
      },
      orderBy: [
        { day: 'asc' },
        { startTime: 'asc' }
      ]
    });

    // 4. 응답 반환
    return NextResponse.json({
      success: true,
      data: timeSlots
    });

  } catch (error) {
    console.error('주간 시간표 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, data: [] },
      { status: 500 }
    );
  }
}