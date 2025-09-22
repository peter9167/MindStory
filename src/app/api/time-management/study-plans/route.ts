import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/study-plans - 학습 계획 조회
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // URL에서 sessionId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // ProjectPlan을 통해 StudyPlan 조회
    const projectPlan = await prisma.projectPlan.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      },
      include: {
        studyPlans: {
          include: {
            projectGoal: true
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    const studyPlans = projectPlan?.studyPlans || [];

    return NextResponse.json({
      success: true,
      data: studyPlans,
    });

  } catch (error) {
    console.error('학습 계획 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '학습 계획을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}