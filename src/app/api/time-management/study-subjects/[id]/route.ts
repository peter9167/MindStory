import { requireSessionAccess } from '@/lib/api-auth';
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

    // 먼저 StudySubject를 조회하여 sessionId를 확인
    const studySubject = await prisma.studySubject.findUnique({
      where: { id },
    });

    if (!studySubject) {
      return NextResponse.json(
        { success: false, message: '학습 현황을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, studySubject.sessionId);
    if (authResult.error) return authResult.error;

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



