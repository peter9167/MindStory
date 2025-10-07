import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: 세션의 모든 StrategicSubjectPlan 조회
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

    // StrategicSubjectSelection 찾기
    const strategicSelection = await prisma.strategicSubjectSelection.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
    });

    if (!strategicSelection) {
      // 없으면 빈 배열 반환
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    // StrategicSubjectPlan 조회
    const plans = await prisma.strategicSubjectPlan.findMany({
      where: {
        strategicSelectionId: strategicSelection.id
      },
      orderBy: {
        rankOrder: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: plans
    });

  } catch (error) {
    console.error('StrategicSubjectPlan 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
