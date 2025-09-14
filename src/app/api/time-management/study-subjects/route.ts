import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { StudySubjectListResponse } from '@/types/time-management';
/**
 * GET /api/time-management/study-subjects
 * 학습 현황 목록 조회
 */
export async function GET(request: NextRequest): Promise<NextResponse<StudySubjectListResponse>> {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    // DB 쿼리 조건 구성
    const whereClause: { userId: string; sessionId?: string | null } = { 
      userId: authResult.user.id
    };
    
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      whereClause.sessionId = null;
    }

    const studySubjects = await prisma.studySubject.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: studySubjects,
    });

  } catch (error) {
    console.error('학습 현황 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

