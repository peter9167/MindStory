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
    const { searchParams } = new URL(request.url);
    const resultId = searchParams.get('resultId');
    const latest = searchParams.get('latest') === 'true';

    if (resultId) {
      // 특정 결과 조회
      const result = await prisma.careerPersonalityResult.findFirst({
        where: {
          id: parseInt(resultId),
          userId,
        },
        include: {
          careerPersonalityResultDetails: true,
          careerPersonalityResponses: {
            include: {
              careerPersonalityQuestion: true,
            },
            orderBy: {
              careerPersonalityQuestion: {
                hollandCode: 'asc',
              },
            },
          },
        },
      });

      if (!result) {
        return NextResponse.json(
          { error: { code: 'RESULT_NOT_FOUND', message: '테스트 결과를 찾을 수 없습니다' } },
          { status: 404 }
        );
      }

      const detail = result.careerPersonalityResultDetails[0];
      const responses = result.careerPersonalityResponses.map(response => ({
        questionId: Number(response.questionId),
        questionText: response.careerPersonalityQuestion.questionText,
        questionType: response.careerPersonalityQuestion.questionType,
        hollandCode: response.careerPersonalityQuestion.hollandCode,
        personalityResponse: response.personalityResponse,
        abilityResponse: response.abilityResponse,
        createdAt: response.createdAt.toISOString(),
      }));

      return NextResponse.json({
        id: Number(result.id),
        userId: result.userId,
        recommendedCareerCode: result.recommendedCareerCode,
        summary: result.summary,
        details: detail ? {
          rPersonalityScore: detail.rPersonalityScore,
          rAbilityScore: detail.rAbilityScore,
          rTotalScore: detail.rTotalScore,
          iPersonalityScore: detail.iPersonalityScore,
          iAbilityScore: detail.iAbilityScore,
          iTotalScore: detail.iTotalScore,
          aPersonalityScore: detail.aPersonalityScore,
          aAbilityScore: detail.aAbilityScore,
          aTotalScore: detail.aTotalScore,
          sPersonalityScore: detail.sPersonalityScore,
          sAbilityScore: detail.sAbilityScore,
          sTotalScore: detail.sTotalScore,
          ePersonalityScore: detail.ePersonalityScore,
          eAbilityScore: detail.eAbilityScore,
          eTotalScore: detail.eTotalScore,
          cPersonalityScore: detail.cPersonalityScore,
          cAbilityScore: detail.cAbilityScore,
          cTotalScore: detail.cTotalScore,
        } : null,
        responses,
        createdAt: result.createdAt.toISOString(),
        updatedAt: result.updatedAt.toISOString(),
      });
    }

    if (latest) {
      // 최신 결과 조회
      const result = await prisma.careerPersonalityResult.findFirst({
        where: {
          userId,
          recommendedCareerCode: { not: null },
        },
        include: {
          careerPersonalityResultDetails: true,
          careerPersonalityResponses: {
            include: {
              careerPersonalityQuestion: true,
            },
            orderBy: {
              careerPersonalityQuestion: {
                hollandCode: 'asc',
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!result) {
        return NextResponse.json(
          { error: { code: 'RESULT_NOT_FOUND', message: '완료된 테스트 결과를 찾을 수 없습니다' } },
          { status: 404 }
        );
      }

      const detail = result.careerPersonalityResultDetails[0];
      const responses = result.careerPersonalityResponses.map(response => ({
        questionId: Number(response.questionId),
        questionText: response.careerPersonalityQuestion.questionText,
        questionType: response.careerPersonalityQuestion.questionType,
        hollandCode: response.careerPersonalityQuestion.hollandCode,
        personalityResponse: response.personalityResponse,
        abilityResponse: response.abilityResponse,
        createdAt: response.createdAt.toISOString(),
      }));

      return NextResponse.json({
        id: Number(result.id),
        userId: result.userId,
        recommendedCareerCode: result.recommendedCareerCode,
        summary: result.summary,
        details: detail ? {
          rPersonalityScore: detail.rPersonalityScore,
          rAbilityScore: detail.rAbilityScore,
          rTotalScore: detail.rTotalScore,
          iPersonalityScore: detail.iPersonalityScore,
          iAbilityScore: detail.iAbilityScore,
          iTotalScore: detail.iTotalScore,
          aPersonalityScore: detail.aPersonalityScore,
          aAbilityScore: detail.aAbilityScore,
          aTotalScore: detail.aTotalScore,
          sPersonalityScore: detail.sPersonalityScore,
          sAbilityScore: detail.sAbilityScore,
          sTotalScore: detail.sTotalScore,
          ePersonalityScore: detail.ePersonalityScore,
          eAbilityScore: detail.eAbilityScore,
          eTotalScore: detail.eTotalScore,
          cPersonalityScore: detail.cPersonalityScore,
          cAbilityScore: detail.cAbilityScore,
          cTotalScore: detail.cTotalScore,
        } : null,
        responses,
        createdAt: result.createdAt.toISOString(),
        updatedAt: result.updatedAt.toISOString(),
      });
    }

    // 전체 결과 목록 조회
    const results = await prisma.careerPersonalityResult.findMany({
      where: { userId },
      select: {
        id: true,
        recommendedCareerCode: true,
        summary: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      results: results.map(result => ({
        id: Number(result.id),
        recommendedCareerCode: result.recommendedCareerCode,
        summary: result.summary,
        createdAt: result.createdAt.toISOString(),
        updatedAt: result.updatedAt.toISOString(),
      })),
      total: results.length,
    });
  } catch (error) {
    console.error('진로성격 결과 조회 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}