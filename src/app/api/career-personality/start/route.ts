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

    // 자기유형탐구 데이터 확인/생성
    let exploration = await prisma.selfTypeExploration.findUnique({
      where: { userId },
    });

    if (!exploration) {
      exploration = await prisma.selfTypeExploration.create({
        data: {
          userId,
          careerPersonalityResultId: null,
          isCareerPersonalityCompleted: false,
        },
      });
    }

    // 기존에 완료되지 않은 테스트가 있는지 확인
    const existingResult = await prisma.careerPersonalityResult.findFirst({
      where: {
        userId,
        // 결과가 계산되지 않은 것 (추천 코드가 없는 것)
        recommendedCareerCode: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingResult) {
      // 기존 미완료 테스트 반환
      return NextResponse.json({
        resultId: Number(existingResult.id),
        userId: existingResult.userId,
        recommendedCareerCode: existingResult.recommendedCareerCode,
        summary: existingResult.summary,
        createdAt: existingResult.createdAt.toISOString(),
        updatedAt: existingResult.updatedAt.toISOString(),
      });
    }

    // 새로운 진로성격 테스트 생성
    const newResult = await prisma.careerPersonalityResult.create({
      data: {
        userId,
        recommendedCareerCode: null,
        summary: null,
      },
    });

    return NextResponse.json({
      resultId: Number(newResult.id),
      userId: newResult.userId,
      recommendedCareerCode: newResult.recommendedCareerCode,
      summary: newResult.summary,
      createdAt: newResult.createdAt.toISOString(),
      updatedAt: newResult.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('진로성격 테스트 시작 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}