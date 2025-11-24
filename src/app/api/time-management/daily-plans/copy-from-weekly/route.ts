import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/daily-plans/copy-from-weekly
 * 주간 계획에서 일일 계획으로 복사 (수동 트리거, 덮어쓰기)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { sessionId, date, weekStartDate, weekEndDate } = body;

    if (!sessionId || !date) {
      return NextResponse.json(
        { success: false, message: 'sessionId, date가 필요합니다.' },
        { status: 400 }
      );
    }

    const targetDate = parseDateString(date);
    const weekStart = weekStartDate ? parseDateString(weekStartDate) : null;
    const weekEnd = weekEndDate ? parseDateString(weekEndDate) : null;

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 주간 계획 조회 (해당 날짜의 계획만)
    // weekStartDate와 weekEndDate가 제공되면 현재 주의 데이터만 조회
    const whereCondition: any = {
      sessionId,
      date: targetDate
    };

    if (weekStart && weekEnd) {
      whereCondition.weekStartDate = weekStart;
      whereCondition.weekEndDate = weekEnd;
    }

    const weeklyPlans = await prisma.weeklyPlan.findMany({
      where: whereCondition
    });

    console.log('[일일 복사] 주간 계획 조회:', {
      date: targetDate,
      weeklyPlansCount: weeklyPlans.length,
      subjects: weeklyPlans.map(p => ({
        id: p.id,
        subject: p.subject,
        date: p.date,
        weekStartDate: p.weekStartDate,
        weekEndDate: p.weekEndDate
      }))
    });

    if (weeklyPlans.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '주간 계획에 해당 날짜의 과목이 없습니다.'
      });
    }

    let copiedCount = 0;

    // 트랜잭션으로 일일 계획 덮어쓰기
    await prisma.$transaction(async (tx) => {
      // 주간에서 가져온 항목만 삭제 (수동 추가 항목 보호)
      await tx.dailyPlan.deleteMany({
        where: {
          sessionId,
          date: targetDate,
          sourceWeeklyPlanId: { not: null }
        }
      });

      // 새 일일 계획 생성
      const dataToCreate = weeklyPlans.map(item => ({
        sessionId,
        date: targetDate,
        weeklyPlanId: item.id,
        subject: item.subject,
        textbook: item.textbook,
        publisher: item.publisher,
        learningContent: item.learningContent,
        startTime: null,
        endTime: null,
        executionOrder: null,
        numberScore: null,
        progress: null,
        selfStudyStory: null,
        coreTalk: null,
        meta: null,
        reflection: null,
        sourceWeeklyPlanId: item.id,
        previewScore: null,
        noteScore: null,
        reviewScore: null,
        understandingScore: null,
        memoryScore: null,
        mediaScore: null
      }));

      await tx.dailyPlan.createMany({
        data: dataToCreate
      });

      copiedCount = dataToCreate.length;
    });

    return NextResponse.json({
      success: true,
      copied: copiedCount,
      message: `${copiedCount}개 과목을 주간 계획에서 가져왔습니다.`
    });

  } catch (error) {
    console.error('주간 계획 복사 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
