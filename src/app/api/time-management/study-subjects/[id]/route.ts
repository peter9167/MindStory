import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { StudySubjectResponse } from '@/types/time-management';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/time-management/study-subjects/[id] - 특정 학습 현황 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<StudySubjectResponse>> {
  try {
    const { id } = await params;
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const studySubject = await prisma.studySubject.findFirst({
      where: {
        id,
        userId: authResult.user.id,
      },
    });

    if (!studySubject) {
      return NextResponse.json(
        { success: false, message: '학습 현황을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: studySubject,
    });

  } catch (error) {
    console.error('학습 현황 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}



