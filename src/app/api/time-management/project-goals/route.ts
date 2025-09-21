import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

/**
 * GET /api/time-management/project-goals
 * 프로젝트 목표 조회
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

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // ProjectPlan을 통해 ProjectGoal 조회
    const projectPlan = await prisma.projectPlan.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      },
      include: {
        projectGoals: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    // ProjectPlan이 없으면 빈 배열 반환
    const projectGoals = projectPlan?.projectGoals || [];

    return NextResponse.json({
      success: true,
      data: projectGoals,
    });

  } catch (error) {
    console.error('프로젝트 목표 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}