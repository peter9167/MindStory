import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/time-management/time-slots?sessionId={sessionId}&startDate={YYYY-MM-DD}&endDate={YYYY-MM-DD}
 * 세션별 시간슬롯 조회 (날짜 범위 필터링 지원)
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
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 날짜 범위 필터링 조건 생성
    let dateFilter: any = {};
    if (startDateStr && endDateStr) {
      const startDate = new Date(startDateStr);
      const endDate = new Date(endDateStr);

      // 종료일의 23:59:59까지 포함
      endDate.setHours(23, 59, 59, 999);

      dateFilter = {
        startDateTime: {
          gte: startDate,
          lte: endDate
        }
      };
    }

    // sessionId로 FixedScheduleSettings를 먼저 찾고, 해당 스케줄의 TimeSlot들 조회
    const fixedScheduleSettings = await prisma.fixedScheduleSettings.findFirst({
      where: {
        sessionId,
        userId: authResult.user.id
      },
      include: {
        timeSlots: {
          where: dateFilter,
          include: {
            fixedScheduleSettings: {
              select: {
                startDate: true,
                endDate: true,
                name: true
              }
            }
          },
          orderBy: {
            startDateTime: 'asc'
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

    // TimeSlot 데이터를 그대로 반환 (DB 스키마와 일치)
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