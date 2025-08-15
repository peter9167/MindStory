import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { StudySubjectListResponse } from '@/types/time-management';

// GET /api/time-management/study-subjects - 학습 현황 목록 조회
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

    // WHERE 조건 구성 - sessionId가 있으면 해당 세션의 데이터만, 없으면 sessionId가 null인 데이터
    const whereClause: any = { userId: authResult.user.id };
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      // sessionId가 제공되지 않으면 sessionId가 null인 데이터만 (기존 데이터)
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

// POST /api/time-management/study-subjects - 새 학습 현황 추가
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
    const { subject, textbook, purpose, priority, weeklyHours, period, rolePerformance, sessionId } = body;

    // 입력 검증
    if (!subject || !textbook || !purpose || !period || !rolePerformance) {
      return NextResponse.json(
        { success: false, message: '모든 필수 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    if (weeklyHours < 0) {
      return NextResponse.json(
        { success: false, message: '주간 시간은 0 이상이어야 합니다.' },
        { status: 400 }
      );
    }

    // 우선순위 값 검증
    const validPriorities = ['HIGH', 'MEDIUM', 'LOW'];
    if (priority && !validPriorities.includes(priority)) {
      return NextResponse.json(
        { success: false, message: '올바른 우선순위를 입력해주세요.' },
        { status: 400 }
      );
    }

    const studySubject = await prisma.studySubject.create({
      data: {
        userId: authResult.user.id,
        sessionId: sessionId || null,
        subject: subject.trim(),
        textbook: textbook.trim(),
        purpose: purpose.trim(),
        priority: priority || 'MEDIUM',
        weeklyHours: parseInt(weeklyHours) || 0,
        period: period.trim(),
        rolePerformance: rolePerformance.trim(),
      },
    });

    return NextResponse.json({
      success: true,
      data: studySubject,
      message: '학습 현황이 성공적으로 추가되었습니다.',
    });

  } catch (error) {
    console.error('학습 현황 추가 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}