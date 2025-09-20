import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { DayOfWeek } from '@prisma/client';

/**
 * GET /api/time-management/daily-time-summary
 * 특정 WeeklySchedule의 DailyTimeSummary 조회
 */
export async function GET(request: NextRequest) {
  try {
    // 1. 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, data: [] },
        { status: 401 }
      );
    }

    // 2. 쿼리 파라미터에서 weeklyScheduleId 추출
    const { searchParams } = new URL(request.url);
    const weeklyScheduleId = searchParams.get('weeklyScheduleId');

    if (!weeklyScheduleId) {
      return NextResponse.json(
        { success: false, message: 'weeklyScheduleId is required' },
        { status: 400 }
      );
    }

    // 3. DailyTimeSummary 조회
    const summaries = await prisma.dailyTimeSummary.findMany({
      where: {
        weeklyScheduleId,
        weeklySchedule: {
          userId: authResult.user.id
        }
      },
      orderBy: {
        day: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: summaries
    });

  } catch (error) {
    console.error('DailyTimeSummary 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, data: [] },
      { status: 500 }
    );
  }
}

/**
 * POST /api/time-management/daily-time-summary
 * DailyTimeSummary 저장/업데이트
 */
export async function POST(request: NextRequest) {
  try {
    // 1. 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. 요청 데이터 파싱
    const { weeklyScheduleId, summaries } = await request.json();

    if (!weeklyScheduleId || !summaries) {
      return NextResponse.json(
        { success: false, message: 'weeklyScheduleId and summaries are required' },
        { status: 400 }
      );
    }

    // 3. 트랜잭션으로 처리
    const result = await prisma.$transaction(async (tx) => {
      const updatedSummaries = [];

      for (const summary of summaries) {
        const { day, fixedTimeMinutes, availableTimeMinutes, netStudyTimeMinutes } = summary;

        // upsert로 존재하면 업데이트, 없으면 생성
        const upserted = await tx.dailyTimeSummary.upsert({
          where: {
            weeklyScheduleId_day: {
              weeklyScheduleId,
              day: day as DayOfWeek
            }
          },
          update: {
            fixedTimeMinutes: fixedTimeMinutes || 0,
            availableTimeMinutes: availableTimeMinutes || 0,
            netStudyTimeMinutes: netStudyTimeMinutes || 0
          },
          create: {
            weeklyScheduleId,
            day: day as DayOfWeek,
            fixedTimeMinutes: fixedTimeMinutes || 0,
            availableTimeMinutes: availableTimeMinutes || 0,
            netStudyTimeMinutes: netStudyTimeMinutes || 0
          }
        });

        updatedSummaries.push(upserted);
      }

      return updatedSummaries;
    });

    return NextResponse.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('DailyTimeSummary 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}