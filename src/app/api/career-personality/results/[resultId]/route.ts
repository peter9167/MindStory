import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

export async function DELETE(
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

    // 트랜잭션으로 관련 데이터 삭제
    await prisma.$transaction(async (tx) => {
      // 응답 삭제
      await tx.careerPersonalityResponse.deleteMany({
        where: { resultId },
      });

      // 상세 점수 삭제
      await tx.careerPersonalityResultDetail.deleteMany({
        where: { resultId },
      });

      // 자기유형탐구에서 해당 결과 참조 제거
      await tx.selfTypeExploration.updateMany({
        where: {
          userId,
          careerPersonalityResultId: resultId,
        },
        data: {
          careerPersonalityResultId: null,
          isCareerPersonalityCompleted: false,
        },
      });

      // 메인 결과 삭제
      await tx.careerPersonalityResult.delete({
        where: { id: resultId },
      });
    });

    return NextResponse.json({
      success: true,
      message: '진로성격 테스트 결과가 성공적으로 삭제되었습니다',
    });
  } catch (error) {
    console.error('진로성격 결과 삭제 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}