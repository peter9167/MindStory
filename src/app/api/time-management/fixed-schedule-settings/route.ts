import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { FixedScheduleSettings } from '@/types/time-management';

/**
 * GET /api/time-management/fixed-schedule-settings
 * 고정 스케줄 설정 목록 조회 (세션별 필터링 가능)
 */
export async function GET(request: NextRequest): Promise<NextResponse<{ success: boolean; data: FixedScheduleSettings[] }>> {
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

    // 3. 데이터베이스에서 조회
    const whereClause: { userId: string; sessionId?: string } = { userId: authResult.user.id };
    if (sessionId) {
      whereClause.sessionId = sessionId;
    }

    const fixedScheduleSettings = await prisma.fixedScheduleSettings.findMany({
      where: whereClause,
      include: {
        timeSlots: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // 4. 응답 반환
    return NextResponse.json({
      success: true,
      data: fixedScheduleSettings
    });

  } catch (error) {
    console.error('고정 스케줄 설정 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, data: [] },
      { status: 500 }
    );
  }
}