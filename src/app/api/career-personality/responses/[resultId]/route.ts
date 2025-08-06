import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { resultId: string } }
) {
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
    const resultId = parseInt(params.resultId);

    if (isNaN(resultId)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: '유효하지 않은 결과 ID입니다' } },
        { status: 400 }
      );
    }

    // 테스트 결과 소유권 확인
    const result = await prisma.careerPersonalityResult.findFirst({
      where: {
        id: resultId,
        userId,
      },
    });

    if (!result) {
      return NextResponse.json(
        { error: { code: 'RESULT_NOT_FOUND', message: '테스트 결과를 찾을 수 없습니다' } },
        { status: 404 }
      );
    }

    // 응답 조회
    const responses = await prisma.careerPersonalityResponse.findMany({
      where: { resultId },
      include: {
        careerPersonalityQuestion: true,
      },
      orderBy: {
        careerPersonalityQuestion: {
          hollandCode: 'asc',
        },
      },
    });

    // 전체 질문 수 조회
    const totalQuestions = await prisma.careerPersonalityQuestion.count({
      where: { isActive: true },
    });

    const formattedResponses = responses.map(response => ({
      id: response.id,
      questionId: response.questionId,
      questionText: response.careerPersonalityQuestion.questionText,
      questionType: response.careerPersonalityQuestion.questionType,
      hollandCode: response.careerPersonalityQuestion.hollandCode,
      personalityResponse: response.personalityResponse,
      abilityResponse: response.abilityResponse,
      createdAt: response.createdAt.toISOString(),
    }));

    return NextResponse.json({
      resultId,
      responses: formattedResponses,
      total: totalQuestions,
      completed: responses.length,
    });
  } catch (error) {
    console.error('진로성격 응답 조회 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}