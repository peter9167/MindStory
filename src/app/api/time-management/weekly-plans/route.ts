import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { parseDateString } from '@/utils/dayjs';
import { weeklyPlanSchema } from '@/lib/validations/weekly-plan';

/**
 * GET: 주간 계획 조회
 * Query: sessionId, weekStartDate, weekEndDate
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
    const weekStartDate = searchParams.get('weekStartDate');
    const weekEndDate = searchParams.get('weekEndDate');

    if (!sessionId || !weekStartDate || !weekEndDate) {
      return NextResponse.json(
        { success: false, message: 'sessionId, weekStartDate, weekEndDate가 필요합니다.' },
        { status: 400 }
      );
    }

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

    const weeklyPlans = await prisma.weeklyPlan.findMany({
      where: {
        sessionId,
        weekStartDate: parseDateString(weekStartDate),
        weekEndDate: parseDateString(weekEndDate)
      },
      orderBy: [
        { executionOrder: 'asc' },
        { createdAt: 'asc' }
      ]
    });

    return NextResponse.json({ success: true, data: weeklyPlans });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('주간 계획 조회 실패:', error);
    }
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT: 주간 계획 전체 저장 (Upsert 패턴)
 * Body: { sessionId, weekStartDate, weekEndDate, data: WeeklyPlan[] }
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
    const { sessionId, weekStartDate, weekEndDate, data } = body;

    if (!sessionId || !weekStartDate || !weekEndDate || !Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'sessionId, weekStartDate, weekEndDate, data가 필요합니다.' },
        { status: 400 }
      );
    }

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

    // date 필드 안전 처리 함수
    const safeParseDateString = (dateValue: any, fallback: string): Date => {
      try {
        if (!dateValue || typeof dateValue !== 'string') {
          return parseDateString(fallback);
        }
        // ISO string에서 날짜 부분만 추출 (YYYY-MM-DD)
        const dateStr = dateValue.split('T')[0];
        // YYYY-MM-DD 형식 검증
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          return parseDateString(fallback);
        }
        return parseDateString(dateStr);
      } catch (error) {
        return parseDateString(fallback);
      }
    };

    await prisma.$transaction(async (tx) => {
      if (data.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터 삭제
        const clientIds = data.map((item: any) => item.id);
        await tx.weeklyPlan.deleteMany({
          where: {
            sessionId,
            weekStartDate: parseDateString(weekStartDate),
            weekEndDate: parseDateString(weekEndDate),
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert
        await Promise.all(
          data.map((item: any) =>
            tx.weeklyPlan.upsert({
              where: { id: item.id },
              update: {
                date: safeParseDateString(item.date, weekStartDate),
                subject: item.subject?.trim() || '',
                textbook: item.textbook?.trim() || null,
                publisher: item.publisher?.trim() || null,
                learningContent: item.learningContent?.trim() || null,
                allocatedDuration: item.allocatedDuration,
                startTime: item.startTime,
                endTime: item.endTime,
                executionOrder: item.executionOrder,
                studyChapters: item.studyChapters?.trim() || null,
                studyPages: item.studyPages?.trim() || null,
                sourceDailyStudyId: item.sourceDailyStudyId || null
              },
              create: {
                id: item.id,
                sessionId,
                weekStartDate: parseDateString(weekStartDate),
                weekEndDate: parseDateString(weekEndDate),
                date: safeParseDateString(item.date, weekStartDate),
                subject: item.subject?.trim() || '',
                textbook: item.textbook?.trim() || null,
                publisher: item.publisher?.trim() || null,
                learningContent: item.learningContent?.trim() || null,
                allocatedDuration: item.allocatedDuration,
                startTime: item.startTime,
                endTime: item.endTime,
                executionOrder: item.executionOrder,
                studyChapters: item.studyChapters?.trim() || null,
                studyPages: item.studyPages?.trim() || null,
                sourceSubjectContentId: item.sourceSubjectContentId || null,
                sourceDailyStudyId: item.sourceDailyStudyId || null
              }
            })
          )
        );
      } else {
        // 데이터가 없으면 전체 삭제
        await tx.weeklyPlan.deleteMany({
          where: {
            sessionId,
            weekStartDate: parseDateString(weekStartDate),
            weekEndDate: parseDateString(weekEndDate)
          }
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('주간 계획 저장 실패:', error);
    }
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * POST: 월간 계획에서 주간 계획으로 자동 복사
 * Body: { sessionId, weekStartDate, weekEndDate }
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
    const { sessionId, weekStartDate, weekEndDate } = body;

    if (!sessionId || !weekStartDate || !weekEndDate) {
      return NextResponse.json(
        { success: false, message: 'sessionId, weekStartDate, weekEndDate가 필요합니다.' },
        { status: 400 }
      );
    }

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

    // 월간 계획 조회 (해당 주간 범위)
    const monthlyPlans = await prisma.monthlyPlan.findMany({
      where: {
        sessionId,
        date: {
          gte: parseDateString(weekStartDate),
          lte: parseDateString(weekEndDate)
        }
      },
      include: {
        subjectContents: true
      }
    });

    // SubjectContent 평탄화 (MonthlyPlan의 date 포함)
    const subjectContents = monthlyPlans.flatMap(plan =>
      plan.subjectContents.map(content => ({
        ...content,
        monthlyPlan: {
          date: plan.date
        }
      }))
    );

    // 이미 복사된 항목 확인
    const existingWeeklyPlans = await prisma.weeklyPlan.findMany({
      where: {
        sessionId,
        weekStartDate: parseDateString(weekStartDate),
        weekEndDate: parseDateString(weekEndDate)
      }
    });

    const existingSourceIds = existingWeeklyPlans
      .map(w => w.sourceSubjectContentId)
      .filter(id => id !== null);

    // 새 항목만 필터링
    const newItems = subjectContents.filter(
      s => !existingSourceIds.includes(s.id)
    );

    // 새 항목 복사 (date 포함)
    if (newItems.length > 0) {
      const dataToCreate = newItems.map(item => ({
        sessionId,
        weekStartDate: parseDateString(weekStartDate),
        weekEndDate: parseDateString(weekEndDate),
        date: item.monthlyPlan.date, // MonthlyPlan의 date를 WeeklyPlan의 date로 복사
        subject: item.subject,
        textbook: item.textbook,
        publisher: item.publisher,
        learningContent: item.learningContent,
        allocatedDuration: item.allocatedDuration,
        studyChapters: item.chapter || null, // SubjectContent의 chapter를 복사
        studyPages: item.pages || null, // SubjectContent의 pages를 복사
        sourceSubjectContentId: item.id,
        sourceDailyStudyId: item.sourceSubjectStudyId || null // 원본이 로드맵에서 왔다면 유지
      }));

      await prisma.weeklyPlan.createMany({
        data: dataToCreate
      });
    }

    return NextResponse.json({
      success: true,
      copied: newItems.length
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('주간 계획 복사 실패:', error);
    }
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
