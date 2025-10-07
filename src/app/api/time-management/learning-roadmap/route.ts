import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

/**
 * GET /api/time-management/learning-roadmap
 * 학습 로드맵 조회
 */
export async function GET(request: NextRequest) {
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

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 학습 로드맵 조회 (각 테이블에서 독립적으로 조회)
    const [studyGoal, subjectStudies, otherPlans] = await Promise.all([
      prisma.studyGoal.findUnique({
        where: {
          sessionId: sessionId,
        },
      }),
      prisma.subjectStudy.findMany({
        where: {
          userId: authResult.user.id,
          sessionId: sessionId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      }),
      prisma.roadmapOtherPlan.findMany({
        where: {
          userId: authResult.user.id,
          sessionId: sessionId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        studyGoal,
        subjectStudies,
        otherPlans,
      },
    });

  } catch (error) {
    console.error('학습 로드맵 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/time-management/learning-roadmap
 * 학습 로드맵 생성 (목표만 생성)
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 기존 목표가 있는지 확인
    const existingGoal = await prisma.studyGoal.findUnique({
      where: {
        sessionId: sessionId,
      },
    });

    if (existingGoal) {
      return NextResponse.json(
        { success: false, message: '이미 목표가 존재합니다.' },
        { status: 400 }
      );
    }

    // 새 목표 생성
    const studyGoal = await prisma.studyGoal.create({
      data: {
        userId: authResult.user.id,
        sessionId: sessionId,
        targetRank: '',
        totalSubjectScore: '',
        strategicSubjectScore: '',
      },
    });

    return NextResponse.json({
      success: true,
      data: studyGoal,
    });

  } catch (error) {
    console.error('학습 로드맵 생성 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/time-management/learning-roadmap
 * 학습 로드맵 삭제 (모든 관련 데이터 삭제)
 */
export async function DELETE(request: NextRequest) {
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

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 모든 관련 데이터 삭제
    await Promise.all([
      prisma.studyGoal.deleteMany({
        where: {
          userId: authResult.user.id,
          sessionId: sessionId,
        },
      }),
      prisma.subjectStudy.deleteMany({
        where: {
          userId: authResult.user.id,
          sessionId: sessionId,
        },
      }),
      prisma.roadmapOtherPlan.deleteMany({
        where: {
          userId: authResult.user.id,
          sessionId: sessionId,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: '학습 로드맵이 삭제되었습니다.',
    });

  } catch (error) {
    console.error('학습 로드맵 삭제 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
