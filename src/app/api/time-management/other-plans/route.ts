import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/other-plans - 기타 계획 조회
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

    // ProjectPlan을 통해 OtherPlan 조회
    const projectPlan = await prisma.projectPlan.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      },
      include: {
        otherPlans: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    const otherPlans = projectPlan?.otherPlans || [];

    return NextResponse.json({
      success: true,
      data: otherPlans,
    });

  } catch (error) {
    console.error('기타 계획 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '기타 계획을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}