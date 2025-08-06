import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

export async function POST(request: NextRequest) {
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

    // 기존 자기유형탐구 데이터 확인
    const existingExploration = await prisma.selfTypeExploration.findUnique({
      where: { userId },
    });

    let exploration;

    if (existingExploration) {
      // 기존 데이터가 있으면 초기화
      exploration = await prisma.selfTypeExploration.update({
        where: { userId },
        data: {
          careerPersonalityResultId: null,
          isCareerPersonalityCompleted: false,
          overallSummary: null,
          recommendedCareers: null,
          developmentSuggestions: null,
          updatedAt: new Date(),
        },
      });
    } else {
      // 새로운 데이터 생성
      exploration = await prisma.selfTypeExploration.create({
        data: {
          userId,
          careerPersonalityResultId: null,
          isCareerPersonalityCompleted: false,
          overallSummary: null,
          recommendedCareers: null,
          developmentSuggestions: null,
        },
      });
    }

    return NextResponse.json({
      id: exploration.id,
      userId: exploration.userId,
      careerPersonalityResultId: exploration.careerPersonalityResultId,
      isCareerPersonalityCompleted: exploration.isCareerPersonalityCompleted,
      overallSummary: exploration.overallSummary,
      recommendedCareers: exploration.recommendedCareers,
      developmentSuggestions: exploration.developmentSuggestions,
      createdAt: exploration.createdAt.toISOString(),
      updatedAt: exploration.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('자기유형탐구 초기화 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}