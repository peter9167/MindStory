import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { MonthlyPlanListResponse } from '@/types/monthly-plan';

// GET /api/time-management/monthly-plans - 월간 계획 목록 조회
export async function GET(request: NextRequest): Promise<NextResponse<MonthlyPlanListResponse>> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const month = url.searchParams.get('month');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const sessionId = url.searchParams.get('sessionId');

    // WHERE 조건 구성
    const whereClause: any = { userId: authResult.user.id };

    // 세션별 필터링 추가
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      // sessionId가 제공되지 않으면 sessionId가 null인 데이터만 (기존 데이터)
      whereClause.sessionId = null;
    }

    if (year && month) {
      // 특정 년월의 계획들 조회
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0);

      whereClause.date = {
        gte: startDate,
        lte: endDate,
      };
    } else if (dateFrom || dateTo) {
      // 날짜 범위로 조회
      whereClause.date = {};
      if (dateFrom) whereClause.date.gte = new Date(dateFrom);
      if (dateTo) whereClause.date.lte = new Date(dateTo);
    }

    const monthlyPlans = await prisma.monthlyPlan.findMany({
      where: whereClause,
      include: {
        subjectContents: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
      orderBy: {
        date: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      data: monthlyPlans,
    });

  } catch (error) {
    console.error('월간 계획 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/monthly-plans - 새 월간 계획 추가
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
    const {
      sessionId,
      date,
      postureScore,
      previewScore,
      classScore,
      reviewScore,
      noteScore,
      mediaScore,
      subjectContents = [],
    } = body;

    // 입력 검증
    if (!date) {
      return NextResponse.json(
        { success: false, message: '날짜를 입력해주세요.' },
        { status: 400 }
      );
    }

    // 날짜 검증
    const planDate = new Date(date);
    if (isNaN(planDate.getTime())) {
      return NextResponse.json(
        { success: false, message: '올바른 날짜 형식을 입력해주세요.' },
        { status: 400 }
      );
    }

    // 트랜잭션으로 월간 계획과 과목별 학습 내용을 함께 생성
    const monthlyPlan = await prisma.$transaction(async (prisma) => {
      // 월간 계획 생성
      const plan = await prisma.monthlyPlan.create({
        data: {
          userId: authResult.user!.id,
          sessionId: sessionId || null,
          date: planDate,
          postureScore: postureScore || null,
          previewScore: previewScore || null,
          classScore: classScore || null,
          reviewScore: reviewScore || null,
          noteScore: noteScore || null,
          mediaScore: mediaScore || null,
        },
      });

      // 과목별 학습 내용 생성
      if (subjectContents && subjectContents.length > 0) {
        await prisma.subjectContent.createMany({
          data: subjectContents.map((content: any) => ({
            monthlyPlanId: plan.id,
            subject: content.subject.trim(),
            textbook: content.textbook?.trim() || null,
            learningContent: content.learningContent?.trim() || null,
            startTime: content.startTime,
            endTime: content.endTime,
            sourceSubjectStudyId: content.sourceSubjectStudyId || null,
            sourceRoadmapOtherPlanId: content.sourceRoadmapOtherPlanId || null,
            planContent: content.planContent?.trim() || null,
            expectedPeriodStartDate: content.expectedPeriodStartDate ? new Date(content.expectedPeriodStartDate) : null,
            expectedPeriodEndDate: content.expectedPeriodEndDate ? new Date(content.expectedPeriodEndDate) : null,
            focusItems: content.focusItems?.trim() || null,
            achievementStrategy: content.achievementStrategy?.trim() || null,
            thingsToGiveUp: content.thingsToGiveUp?.trim() || null,
          })),
        });
      }

      // 생성된 계획을 모든 관련 데이터와 함께 반환
      return prisma.monthlyPlan.findUnique({
        where: { id: plan.id },
        include: {
          subjectContents: {
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: monthlyPlan,
      message: '월간 계획이 성공적으로 생성되었습니다.',
    });

  } catch (error) {
    console.error('월간 계획 생성 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/monthly-plans
 * 월간 계획 전체 저장 (Auto-save용 Upsert 패턴)
 */
export async function PUT(request: NextRequest): Promise<NextResponse> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { sessionId, data } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'data는 배열이어야 합니다.' },
        { status: 400 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    const validatedData = Array.isArray(data) ? data : [];

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    await prisma.$transaction(async (tx) => {
      if (validatedData.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
        const clientIds = validatedData
          .map((item: any) => item.id)
          .filter((id: string) => id !== undefined && id !== null);

        if (clientIds.length > 0) {
          await tx.monthlyPlan.deleteMany({
            where: {
              userId: authResult.user!.id,
              sessionId,
              id: { notIn: clientIds }
            }
          });
        }

        // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        for (const item of validatedData) {
          // Skip items without valid IDs
          if (!item.id) {
            console.warn('Skipping item without ID:', item);
            continue;
          }

          await tx.monthlyPlan.upsert({
            where: { id: item.id },
            update: {
              date: item.date ? new Date(item.date) : new Date(),
              postureScore: item.postureScore ?? null,
              previewScore: item.previewScore ?? null,
              classScore: item.classScore ?? null,
              reviewScore: item.reviewScore ?? null,
              noteScore: item.noteScore ?? null,
              mediaScore: item.mediaScore ?? null
            },
            create: {
              id: item.id,  // 클라이언트 UUID 사용
              userId: authResult.user!.id,
              sessionId,
              date: item.date ? new Date(item.date) : new Date(),
              postureScore: item.postureScore ?? null,
              previewScore: item.previewScore ?? null,
              classScore: item.classScore ?? null,
              reviewScore: item.reviewScore ?? null,
              noteScore: item.noteScore ?? null,
              mediaScore: item.mediaScore ?? null
            }
          });

          // SubjectContent 처리 (relation)
          if (item.subjectContents && Array.isArray(item.subjectContents)) {
            // 기존 subjectContents 삭제
            await tx.subjectContent.deleteMany({
              where: { monthlyPlanId: item.id }
            });

            // 새로운 subjectContents 생성 (Upsert 대신 delete+create)
            if (item.subjectContents.length > 0) {
              await tx.subjectContent.createMany({
                data: item.subjectContents.map((content: any) => ({
                  id: content.id,  // 클라이언트 UUID
                  monthlyPlanId: item.id,
                  subject: content.subject?.trim() || '',
                  textbook: content.textbook?.trim() || null,
                  learningContent: content.learningContent?.trim() || null,
                  startTime: content.startTime ?? null,
                  endTime: content.endTime ?? null,
                  sourceSubjectStudyId: content.sourceSubjectStudyId ?? null,
                  sourceRoadmapOtherPlanId: content.sourceRoadmapOtherPlanId ?? null,
                  planContent: content.planContent?.trim() || null,
                  expectedPeriodStartDate: content.expectedPeriodStartDate ? new Date(content.expectedPeriodStartDate) : null,
                  expectedPeriodEndDate: content.expectedPeriodEndDate ? new Date(content.expectedPeriodEndDate) : null,
                  focusItems: content.focusItems?.trim() || null,
                  achievementStrategy: content.achievementStrategy?.trim() || null,
                  thingsToGiveUp: content.thingsToGiveUp?.trim() || null,
                }))
              });
            }
          }
        }
      }
      // 빈 배열일 때는 아무것도 하지 않음 (삭제하지 않음)
      // 명시적인 삭제는 사용자가 DELETE 버튼을 클릭했을 때만 실행됨
    });

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('월간 계획 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}