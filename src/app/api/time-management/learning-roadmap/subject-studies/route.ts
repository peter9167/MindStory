import { NextRequest, NextResponse } from 'next/server';
import { requireSessionAccess } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

// GET: 세션의 모든 SubjectStudy 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    const userId = authResult.targetUserId!;

    // SubjectStudy 조회
    const subjectStudies = await prisma.subjectStudy.findMany({
      where: {
        userId,
        sessionId
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: subjectStudies
    });

  } catch (error) {
    console.error('SubjectStudy 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
