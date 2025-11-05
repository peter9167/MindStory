import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { parseDateString } from '@/utils/dayjs';

/**
 * GET: 일일 계획 조회
 * Query: sessionId, date
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(req);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');
    const date = searchParams.get('date');

    if (!sessionId || !date) {
      return NextResponse.json(
        { success: false, message: 'sessionId, date가 필요합니다.' },
        { status: 400 }
      );
    }

    const dailyPlans = await prisma.dailyPlan.findMany({
      where: {
        userId: authResult.user.id,
        sessionId,
        date: parseDateString(date)
      },
      orderBy: {
        executionOrder: 'asc'
      }
    });

    return NextResponse.json({ success: true, data: dailyPlans });
  } catch (error) {
    console.error('일일 계획 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT: 일일 계획 전체 저장 (Upsert 패턴)
 * Body: { sessionId, date, data: DailyPlan[] }
 */
export async function PUT(req: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(req);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { sessionId, date, data } = body;

    if (!sessionId || !date || !Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'sessionId, date, data가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    await prisma.$transaction(async (tx) => {
      if (data.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터 삭제
        const clientIds = data.map((item: any) => item.id);
        await tx.dailyPlan.deleteMany({
          where: {
            userId,
            sessionId,
            date: parseDateString(date),
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert
        await Promise.all(
          data.map((item: any) =>
            tx.dailyPlan.upsert({
              where: { id: item.id },
              update: {
                subject: item.subject?.trim() || '',
                textbook: item.textbook?.trim() || null,
                publisher: item.publisher?.trim() || null,
                learningContent: item.learningContent?.trim() || null,
                startTime: item.startTime,
                endTime: item.endTime,
                executionOrder: item.executionOrder,
                numberScore: item.numberScore,
                progress: item.progress,
                selfStudyStory: item.selfStudyStory?.trim() || null,
                coreTalk: item.coreTalk?.trim() || null,
                meta: item.meta?.trim() || null,
                reflection: item.reflection?.trim() || null,
                previewScore: item.previewScore,
                noteScore: item.noteScore,
                reviewScore: item.reviewScore,
                understandingScore: item.understandingScore,
                memoryScore: item.memoryScore,
                mediaScore: item.mediaScore
              },
              create: {
                id: item.id,
                userId,
                sessionId,
                date: parseDateString(date),
                weeklyPlanId: item.weeklyPlanId || null,
                subject: item.subject?.trim() || '',
                textbook: item.textbook?.trim() || null,
                publisher: item.publisher?.trim() || null,
                learningContent: item.learningContent?.trim() || null,
                startTime: item.startTime,
                endTime: item.endTime,
                executionOrder: item.executionOrder,
                numberScore: item.numberScore,
                progress: item.progress,
                selfStudyStory: item.selfStudyStory?.trim() || null,
                coreTalk: item.coreTalk?.trim() || null,
                meta: item.meta?.trim() || null,
                reflection: item.reflection?.trim() || null,
                sourceWeeklyPlanId: item.sourceWeeklyPlanId || null,
                previewScore: item.previewScore,
                noteScore: item.noteScore,
                reviewScore: item.reviewScore,
                understandingScore: item.understandingScore,
                memoryScore: item.memoryScore,
                mediaScore: item.mediaScore
              }
            })
          )
        );
      } else {
        // 데이터가 없으면 전체 삭제
        await tx.dailyPlan.deleteMany({
          where: {
            userId,
            sessionId,
            date: parseDateString(date)
          }
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('일일 계획 저장 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * POST: 주간 계획에서 일일 계획으로 자동 복사
 * Body: { sessionId, date }
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(req);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { sessionId, date } = body;

    if (!sessionId || !date) {
      return NextResponse.json(
        { success: false, message: 'sessionId, date가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;
    const targetDate = parseDateString(date);

    // 주간 계획 조회 (해당 날짜의 계획만)
    const weeklyPlans = await prisma.weeklyPlan.findMany({
      where: {
        userId,
        sessionId,
        date: targetDate
      }
    });

    console.log('[일일 복사] 주간 계획 조회 결과:', weeklyPlans.length, '건');
    console.log('[일일 복사] 첫 번째 항목:', weeklyPlans[0]);

    // 이미 복사된 항목 확인
    const existingDailyPlans = await prisma.dailyPlan.findMany({
      where: {
        userId,
        sessionId,
        date: targetDate
      }
    });

    const existingSourceIds = existingDailyPlans
      .map(d => d.sourceWeeklyPlanId)
      .filter(id => id !== null);

    // 새 항목만 필터링
    const newItems = weeklyPlans.filter(
      w => !existingSourceIds.includes(w.id)
    );

    // 새 항목 복사
    if (newItems.length > 0) {
      console.log('[일일 복사] 복사할 항목:', newItems.map(item => ({
        subject: item.subject,
        textbook: item.textbook,
        learningContent: item.learningContent
      })));

      await prisma.dailyPlan.createMany({
        data: newItems.map(item => ({
          userId,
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
        }))
      });
    }

    return NextResponse.json({
      success: true,
      copied: newItems.length
    });
  } catch (error) {
    console.error('일일 계획 복사 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
