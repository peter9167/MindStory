import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/time-management/time-slots?sessionId={sessionId}
 * 세션별 시간슬롯 조회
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

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // sessionId로 FixedScheduleSettings를 먼저 찾고, 해당 스케줄의 TimeSlot들 조회
    const fixedScheduleSettings = await prisma.fixedScheduleSettings.findFirst({
      where: {
        sessionId,
        userId: authResult.user.id
      },
      include: {
        timeSlots: {
          orderBy: [
            { day: 'asc' },
            { startTime: 'asc' }
          ],
          include: {
            fixedScheduleSettings: {
              select: {
                startDate: true,
                endDate: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (!fixedScheduleSettings) {
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    return NextResponse.json({
      success: true,
      data: fixedScheduleSettings.timeSlots
    });

  } catch (error) {
    console.error('TimeSlot 조회 오류:', error);
    return NextResponse.json(
      {
        success: false,
        message: '시간슬롯 조회 중 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}