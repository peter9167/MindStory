import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * DELETE: 퀴즈 결과 삭제
 * Params: id (quizResultId)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyTokenFromRequest(req);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'id가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // 퀴즈 결과 존재 여부 및 소유권 확인
    const existingQuiz = await prisma.quizResult.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!existingQuiz) {
      return NextResponse.json(
        { success: false, message: '퀴즈 결과를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (existingQuiz.userId !== userId) {
      return NextResponse.json(
        { success: false, message: '삭제 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 삭제 (Cascade로 questions, userAnswers도 자동 삭제됨)
    await prisma.quizResult.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: '퀴즈 결과가 삭제되었습니다.',
    });
  } catch (error) {
    console.error('퀴즈 결과 삭제 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
