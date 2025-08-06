import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { CareerPersonalityResponsesRequest } from '@/types/career-personality';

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
    const body: CareerPersonalityResponsesRequest = await request.json();

    // 요청 데이터 유효성 검사
    if (!body.resultId || !body.responses || !Array.isArray(body.responses)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: '필수 데이터가 누락되었습니다' } },
        { status: 400 }
      );
    }

    if (body.responses.length === 0) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: '응답 데이터가 비어있습니다' } },
        { status: 400 }
      );
    }

    // 테스트 결과 소유권 확인
    const result = await prisma.careerPersonalityResult.findFirst({
      where: {
        id: body.resultId,
        userId,
      },
    });

    if (!result) {
      return NextResponse.json(
        { error: { code: 'RESULT_NOT_FOUND', message: '테스트 결과를 찾을 수 없습니다' } },
        { status: 404 }
      );
    }

    // 이미 완료된 테스트인지 확인
    if (result.recommendedCareerCode) {
      return NextResponse.json(
        { error: { code: 'ALREADY_COMPLETED', message: '이미 완료된 테스트입니다' } },
        { status: 400 }
      );
    }

    // 질문 ID 유효성 검사
    const questionIds = body.responses.map(r => r.questionId);
    const questions = await prisma.careerPersonalityQuestion.findMany({
      where: {
        id: { in: questionIds },
        isActive: true,
      },
    });

    if (questions.length !== questionIds.length) {
      return NextResponse.json(
        { error: { code: 'QUESTION_NOT_FOUND', message: '유효하지 않은 질문이 포함되어 있습니다' } },
        { status: 400 }
      );
    }

    // 트랜잭션으로 응답 저장
    const savedResponses = await prisma.$transaction(async (tx) => {
      // 기존 응답 삭제 (같은 질문에 대한 중복 응답 방지)
      await tx.careerPersonalityResponse.deleteMany({
        where: {
          resultId: body.resultId,
          questionId: { in: questionIds },
        },
      });

      // 새 응답 저장
      const responses = await Promise.all(
        body.responses.map(response =>
          tx.careerPersonalityResponse.create({
            data: {
              resultId: body.resultId,
              questionId: response.questionId,
              personalityResponse: response.personalityResponse,
              abilityResponse: response.abilityResponse,
            },
          })
        )
      );

      return responses;
    });

    return NextResponse.json({
      success: true,
      savedResponses: savedResponses.length,
      message: '응답이 성공적으로 저장되었습니다',
    });
  } catch (error) {
    console.error('진로성격 응답 저장 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}