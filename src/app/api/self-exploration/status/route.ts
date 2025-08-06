import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;

    // 자기유형탐구 현황 조회
    const exploration = await prisma.selfTypeExploration.findUnique({
      where: { userId },
      include: {
        careerPersonalityResult: {
          select: {
            id: true,
            recommendedCareerCode: true,
            summary: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!exploration) {
      return NextResponse.json(
        { error: { code: 'EXPLORATION_NOT_FOUND', message: '자기유형탐구 데이터를 찾을 수 없습니다' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: exploration.id,
      userId: exploration.userId,
      careerPersonalityResultId: exploration.careerPersonalityResultId,
      isCareerPersonalityCompleted: exploration.isCareerPersonalityCompleted,
      overallSummary: exploration.overallSummary,
      recommendedCareers: exploration.recommendedCareers,
      developmentSuggestions: exploration.developmentSuggestions,
      careerPersonalityResult: exploration.careerPersonalityResult,
      createdAt: exploration.createdAt.toISOString(),
      updatedAt: exploration.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('자기유형탐구 현황 조회 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}