import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET: 선생님이 전체 학생의 진단 결과 조회
export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;

    // 사용자 권한 확인 (teacher 또는 admin만 접근 가능)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
      return NextResponse.json(
        { error: 'Forbidden: Only teachers and admins can access this resource' },
        { status: 403 }
      );
    }

    // Query params 파싱
    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get('groupId');
    const search = searchParams.get('search');

    // 기본 쿼리: 모든 진단 결과 + 사용자 정보
    let assessments;

    if (groupId) {
      // 그룹별 필터링
      assessments = await prisma.timeManagementAssessment.findMany({
        where: {
          user: {
            groupMemberships: {
              some: {
                groupId: groupId,
              },
            },
          },
        },
        include: {
          user: {
            select: {
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    } else {
      // 전체 조회
      assessments = await prisma.timeManagementAssessment.findMany({
        include: {
          user: {
            select: {
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    }

    // 검색 필터 적용
    if (search) {
      const searchLower = search.toLowerCase();
      assessments = assessments.filter(
        (a) =>
          a.userName.toLowerCase().includes(searchLower) ||
          a.user.email.toLowerCase().includes(searchLower)
      );
    }

    // 응답 데이터 포맷팅
    const formattedAssessments = assessments.map((a) => ({
      id: a.id,
      userId: a.userId,
      userName: a.userName,
      userGrade: a.userGrade,
      userEmail: a.user.email,
      totalScore: a.totalScore,
      categoryScores: {
        timeAwareness: a.timeAwareness,
        timeAllocation: a.timeAllocation,
        gapTime: a.gapTime,
        planDesign: a.planDesign,
        selfCheck: a.selfCheck,
        executionControl: a.executionControl,
      },
      createdAt: a.createdAt.toISOString(),
    }));

    return NextResponse.json({
      assessments: formattedAssessments,
    });
  } catch (error) {
    console.error('Error fetching teacher assessments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
