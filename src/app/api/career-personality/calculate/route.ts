import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { calculateHollandScores, generateRecommendedCareerCode, generateCareerPersonalitySummary } from '@/lib/career-personality-utils';
import { CareerPersonalityCalculateRequest } from '@/types/career-personality';

export async function POST(request: NextRequest) {
  console.log('🧮 진로성격 결과 계산 시작');
  try {
    // 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      console.log('❌ 인증 실패');
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;
    console.log('👤 사용자 ID:', userId);
    
    const body: CareerPersonalityCalculateRequest = await request.json();
    console.log('📝 요청 데이터:', body);

    // 요청 데이터 유효성 검사
    if (!body.resultId) {
      console.log('❌ resultId가 없음');
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'resultId가 필요합니다' } },
        { status: 400 }
      );
    }

    console.log('🔍 테스트 결과 소유권 확인 중...');
    // 테스트 결과 소유권 확인
    const result = await prisma.careerPersonalityResult.findFirst({
      where: {
        id: body.resultId,
        userId,
      },
      include: {
        careerPersonalityResponses: {
          include: {
            careerPersonalityQuestion: true,
          },
        },
      },
    });

    console.log('📊 테스트 결과 조회:', result ? '발견됨' : '없음');
    if (!result) {
      console.log('❌ 테스트 결과 없음 - resultId:', body.resultId, 'userId:', userId);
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

    // 응답한 질문들과 실제 제공된 질문들 비교 (테스트용 10개 질문 고려)
    const providedQuestions = await prisma.careerPersonalityQuestion.findMany({
      where: { isActive: true },
      orderBy: [
        { hollandCode: 'asc' },
        { questionType: 'asc' },
        { id: 'asc' },
      ],
      take: 10, // 테스트용으로 10개만
      select: { id: true }
    });

    const responseCount = result.careerPersonalityResponses.length;
    const totalQuestions = providedQuestions.length;

    console.log('📝 응답 검증:', { responseCount, totalQuestions });

    if (responseCount < totalQuestions) {
      console.log('❌ 응답 불완전:', `${responseCount}/${totalQuestions}`);
      return NextResponse.json(
        { 
          error: { 
            code: 'INCOMPLETE_RESPONSES', 
            message: `모든 질문에 응답해야 합니다. (${responseCount}/${totalQuestions})` 
          } 
        },
        { status: 400 }
      );
    }

    // 응답 데이터 변환
    const responsesWithQuestions = result.careerPersonalityResponses.map(response => ({
      personalityResponse: response.personalityResponse,
      abilityResponse: response.abilityResponse,
      question: response.careerPersonalityQuestion,
    }));

    // 모든 질문 조회 (점수 계산용)
    const allQuestions = await prisma.careerPersonalityQuestion.findMany({
      where: { isActive: true },
    });

    // Holland Code별 점수 계산
    const calculatedScores = calculateHollandScores(responsesWithQuestions, allQuestions);

    // 추천 진로 코드 생성
    const recommendedCareerCode = generateRecommendedCareerCode(calculatedScores);

    // 결과 요약 생성
    const summary = generateCareerPersonalitySummary(recommendedCareerCode, calculatedScores);

    // 트랜잭션으로 결과 저장
    const updatedResult = await prisma.$transaction(async (tx) => {
      // 기존 상세 점수 삭제
      await tx.careerPersonalityResultDetail.deleteMany({
        where: { resultId: body.resultId },
      });

      // 새 상세 점수 저장
      const detailResult = await tx.careerPersonalityResultDetail.create({
        data: {
          resultId: body.resultId,
          rPersonalityScore: calculatedScores.rPersonalityScore,
          rAbilityScore: calculatedScores.rAbilityScore,
          rTotalScore: calculatedScores.rTotalScore,
          iPersonalityScore: calculatedScores.iPersonalityScore,
          iAbilityScore: calculatedScores.iAbilityScore,
          iTotalScore: calculatedScores.iTotalScore,
          aPersonalityScore: calculatedScores.aPersonalityScore,
          aAbilityScore: calculatedScores.aAbilityScore,
          aTotalScore: calculatedScores.aTotalScore,
          sPersonalityScore: calculatedScores.sPersonalityScore,
          sAbilityScore: calculatedScores.sAbilityScore,
          sTotalScore: calculatedScores.sTotalScore,
          ePersonalityScore: calculatedScores.ePersonalityScore,
          eAbilityScore: calculatedScores.eAbilityScore,
          eTotalScore: calculatedScores.eTotalScore,
          cPersonalityScore: calculatedScores.cPersonalityScore,
          cAbilityScore: calculatedScores.cAbilityScore,
          cTotalScore: calculatedScores.cTotalScore,
        },
      });

      // 메인 결과 업데이트
      const mainResult = await tx.careerPersonalityResult.update({
        where: { id: body.resultId },
        data: {
          recommendedCareerCode,
          summary,
          updatedAt: new Date(),
        },
      });

      // 자기유형탐구 진행상황 업데이트
      await tx.selfTypeExploration.updateMany({
        where: { userId },
        data: {
          careerPersonalityResultId: body.resultId,
          isCareerPersonalityCompleted: true,
          updatedAt: new Date(),
        },
      });

      return { mainResult, detailResult };
    });

    return NextResponse.json({
      id: Number(updatedResult.mainResult.id),
      userId: updatedResult.mainResult.userId,
      recommendedCareerCode: updatedResult.mainResult.recommendedCareerCode,
      summary: updatedResult.mainResult.summary,
      details: {
        rPersonalityScore: updatedResult.detailResult.rPersonalityScore,
        rAbilityScore: updatedResult.detailResult.rAbilityScore,
        rTotalScore: updatedResult.detailResult.rTotalScore,
        iPersonalityScore: updatedResult.detailResult.iPersonalityScore,
        iAbilityScore: updatedResult.detailResult.iAbilityScore,
        iTotalScore: updatedResult.detailResult.iTotalScore,
        aPersonalityScore: updatedResult.detailResult.aPersonalityScore,
        aAbilityScore: updatedResult.detailResult.aAbilityScore,
        aTotalScore: updatedResult.detailResult.aTotalScore,
        sPersonalityScore: updatedResult.detailResult.sPersonalityScore,
        sAbilityScore: updatedResult.detailResult.sAbilityScore,
        sTotalScore: updatedResult.detailResult.sTotalScore,
        ePersonalityScore: updatedResult.detailResult.ePersonalityScore,
        eAbilityScore: updatedResult.detailResult.eAbilityScore,
        eTotalScore: updatedResult.detailResult.eTotalScore,
        cPersonalityScore: updatedResult.detailResult.cPersonalityScore,
        cAbilityScore: updatedResult.detailResult.cAbilityScore,
        cTotalScore: updatedResult.detailResult.cTotalScore,
      },
      createdAt: updatedResult.mainResult.createdAt.toISOString(),
      updatedAt: updatedResult.mainResult.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('❌ 진로성격 결과 계산 에러:', error);
    console.error('❌ 에러 스택:', error instanceof Error ? error.stack : 'Unknown error');
    return NextResponse.json(
      { error: { code: 'CALCULATION_ERROR', message: '점수 계산 중 오류가 발생했습니다', details: error instanceof Error ? error.message : 'Unknown error' } },
      { status: 500 }
    );
  }
}