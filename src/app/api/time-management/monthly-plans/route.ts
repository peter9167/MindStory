import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSessionAccess } from '@/lib/api-auth';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { MonthlyPlanListResponse } from '@/types/monthly-plan';
import dayjs, { parseDateString } from '@/utils/dayjs';

// GET /api/time-management/monthly-plans - 월간 계획 목록 조회
export async function GET(request: NextRequest): Promise<NextResponse<MonthlyPlanListResponse>> {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const month = url.searchParams.get('month');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const sessionId = url.searchParams.get('sessionId');

    let userId: string;

    // sessionId가 있으면 세션 접근 권한 확인
    if (sessionId) {
      const authResult = await requireSessionAccess(request, sessionId);
      if (authResult.error) return authResult.error;
      userId = authResult.targetUserId!;
    } else {
      // sessionId가 없으면 기존 방식 (본인 데이터만)
      const authResult = await verifyTokenFromRequest(request);
      if (!authResult.success || !authResult.user) {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
      userId = authResult.user.id;
    }

    // WHERE 조건 구성
    const whereClause: any = { userId };

    // 세션별 필터링 추가
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      // sessionId가 제공되지 않으면 sessionId가 null인 데이터만 (기존 데이터)
      whereClause.sessionId = null;
    }

    if (year && month) {
      // 특정 년월의 계획들 조회 (KST 기준 - timezone-safe)
      const monthStr = String(month).padStart(2, '0');
      const startDate = dayjs.tz(`${year}-${monthStr}-01`, 'Asia/Seoul').startOf('day').toDate();
      const endDate = dayjs.tz(`${year}-${monthStr}-01`, 'Asia/Seoul').endOf('month').toDate();

      whereClause.date = {
        gte: startDate,
        lte: endDate,
      };
    } else if (dateFrom || dateTo) {
      // 날짜 범위로 조회
      whereClause.date = {};
      if (dateFrom) whereClause.date.gte = parseDateString(dateFrom);
      if (dateTo) whereClause.date.lte = parseDateString(dateTo);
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

    // Date 객체를 YYYY-MM-DD 문자열로 변환하여 반환
    const plansWithFormattedDates = monthlyPlans.map(plan => ({
      ...plan,
      date: dayjs(plan.date).format('YYYY-MM-DD'),
      subjectContents: plan.subjectContents.map(content => ({
        ...content,
        date: content.date
          ? dayjs(content.date).format('YYYY-MM-DD')
          : null,
        expectedPeriodStartDate: content.expectedPeriodStartDate
          ? dayjs(content.expectedPeriodStartDate).format('YYYY-MM-DD')
          : null,
        expectedPeriodEndDate: content.expectedPeriodEndDate
          ? dayjs(content.expectedPeriodEndDate).format('YYYY-MM-DD')
          : null,
      }))
    }));

    return NextResponse.json({
      success: true,
      data: plansWithFormattedDates,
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

    let userId: string;

    // sessionId가 있으면 세션 접근 권한 확인
    if (sessionId) {
      const authResult = await requireSessionAccess(request, sessionId);
      if (authResult.error) return authResult.error;
      userId = authResult.targetUserId!;
    } else {
      // sessionId가 없으면 기존 방식 (본인 데이터만)
      const authResult = await verifyTokenFromRequest(request);
      if (!authResult.success || !authResult.user) {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
      userId = authResult.user.id;
    }

    // 입력 검증
    if (!date) {
      return NextResponse.json(
        { success: false, message: '날짜를 입력해주세요.' },
        { status: 400 }
      );
    }

    // 날짜 검증
    const planDate = parseDateString(date);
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
          userId,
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
        // 날짜 안전 파싱 헬퍼
        const safeParseDateOrNull = (dateStr: any): Date | null => {
          if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) {
            return null;
          }
          try {
            const parsed = parseDateString(dateStr);
            return isNaN(parsed.getTime()) ? null : parsed;
          } catch {
            return null;
          }
        };

        await prisma.subjectContent.createMany({
          data: subjectContents.map((content: any) => ({
            monthlyPlanId: plan.id,
            subject: content.subject.trim(),
            textbook: content.textbook?.trim() || null,
            learningContent: content.learningContent?.trim() || null,
            chapter: content.chapter?.trim() || null,
            pages: content.pages?.trim() || null,
            allocatedDuration: content.allocatedDuration,
            sourceSubjectStudyId: content.sourceSubjectStudyId || null,
            sourceRoadmapOtherPlanId: content.sourceRoadmapOtherPlanId || null,
            planContent: content.planContent?.trim() || null,
            expectedPeriodStartDate: safeParseDateOrNull(content.expectedPeriodStartDate),
            expectedPeriodEndDate: safeParseDateOrNull(content.expectedPeriodEndDate),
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
    const body = await request.json();
    const { sessionId, data } = body;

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
              userId,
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

          // 날짜 검증 및 안전한 파싱
          let parsedDate: Date | null = null;
          let shouldSkip = false;

          try {
            if (item.date && typeof item.date === 'string' && item.date.trim()) {
              parsedDate = parseDateString(item.date);
              // Invalid Date 체크
              if (isNaN(parsedDate.getTime())) {
                console.warn(`[Monthly Plans] Invalid date for item ${item.id}: ${item.date}`);
                parsedDate = null;
              }
            } else {
              console.log(`[Monthly Plans] Missing date for item ${item.id}, will use existing DB value or skip`);
            }
          } catch (error) {
            console.error(`[Monthly Plans] Date parsing error for item ${item.id}:`, error);
            parsedDate = null;
          }

          // date가 없으면 기존 DB 값 조회
          if (!parsedDate) {
            const existing = await tx.monthlyPlan.findUnique({
              where: { id: item.id },
              select: { date: true }
            });

            if (existing && existing.date) {
              parsedDate = existing.date;
              console.log(`[Monthly Plans] Using existing date for item ${item.id}:`, dayjs(parsedDate).format('YYYY-MM-DD'));
            } else {
              // 신규 생성인데 date가 없으면 skip
              console.warn(`[Monthly Plans] Skipping item ${item.id}: no date provided and not found in DB`);
              shouldSkip = true;
            }
          }

          if (shouldSkip) {
            continue;
          }

          await tx.monthlyPlan.upsert({
            where: { id: item.id },
            update: {
              date: parsedDate!, // shouldSkip으로 검증되어 null이 아님
              postureScore: item.postureScore ?? null,
              previewScore: item.previewScore ?? null,
              classScore: item.classScore ?? null,
              reviewScore: item.reviewScore ?? null,
              noteScore: item.noteScore ?? null,
              mediaScore: item.mediaScore ?? null
            },
            create: {
              id: item.id,  // 클라이언트 UUID 사용
              userId,
              sessionId,
              date: parsedDate!, // shouldSkip으로 검증되어 null이 아님
              postureScore: item.postureScore ?? null,
              previewScore: item.previewScore ?? null,
              classScore: item.classScore ?? null,
              reviewScore: item.reviewScore ?? null,
              noteScore: item.noteScore ?? null,
              mediaScore: item.mediaScore ?? null
            }
          });

          // SubjectContent 처리 (relation) - Upsert 패턴
          if (item.subjectContents && Array.isArray(item.subjectContents)) {
            // 날짜 안전 파싱 헬퍼
            const safeParseDateOrNull = (dateStr: any): Date | null => {
              if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) {
                return null;
              }
              try {
                const parsed = parseDateString(dateStr);
                return isNaN(parsed.getTime()) ? null : parsed;
              } catch {
                return null;
              }
            };

            if (item.subjectContents.length > 0) {
              // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
              const clientIds = item.subjectContents
                .map((c: any) => c.id)
                .filter((id: string) => id !== undefined && id !== null);

              if (clientIds.length > 0) {
                await tx.subjectContent.deleteMany({
                  where: {
                    monthlyPlanId: item.id,
                    id: { notIn: clientIds }
                  }
                });
              }

              // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
              await Promise.all(
                item.subjectContents.map((content: any) =>
                  tx.subjectContent.upsert({
                    where: { id: content.id },
                    update: {
                      date: safeParseDateOrNull(content.date),
                      subject: content.subject?.trim() || '',
                      textbook: content.textbook?.trim() || null,
                      publisher: content.publisher?.trim() || null,
                      learningContent: content.learningContent?.trim() || null,
                      chapter: content.chapter?.trim() || null,
                      pages: content.pages?.trim() || null,
                      allocatedDuration: content.allocatedDuration ?? null,
                      sourceSubjectStudyId: content.sourceSubjectStudyId ?? null,
                      sourceRoadmapOtherPlanId: content.sourceRoadmapOtherPlanId ?? null,
                      planContent: content.planContent?.trim() || null,
                      expectedPeriodStartDate: safeParseDateOrNull(content.expectedPeriodStartDate),
                      expectedPeriodEndDate: safeParseDateOrNull(content.expectedPeriodEndDate),
                      focusItems: content.focusItems?.trim() || null,
                      achievementStrategy: content.achievementStrategy?.trim() || null,
                      thingsToGiveUp: content.thingsToGiveUp?.trim() || null,
                      displayColor: content.displayColor || null,
                    },
                    create: {
                      id: content.id,  // 클라이언트 UUID
                      monthlyPlanId: item.id,
                      date: safeParseDateOrNull(content.date),
                      subject: content.subject?.trim() || '',
                      textbook: content.textbook?.trim() || null,
                      publisher: content.publisher?.trim() || null,
                      learningContent: content.learningContent?.trim() || null,
                      chapter: content.chapter?.trim() || null,
                      pages: content.pages?.trim() || null,
                      allocatedDuration: content.allocatedDuration ?? null,
                      sourceSubjectStudyId: content.sourceSubjectStudyId ?? null,
                      sourceRoadmapOtherPlanId: content.sourceRoadmapOtherPlanId ?? null,
                      planContent: content.planContent?.trim() || null,
                      expectedPeriodStartDate: safeParseDateOrNull(content.expectedPeriodStartDate),
                      expectedPeriodEndDate: safeParseDateOrNull(content.expectedPeriodEndDate),
                      focusItems: content.focusItems?.trim() || null,
                      achievementStrategy: content.achievementStrategy?.trim() || null,
                      thingsToGiveUp: content.thingsToGiveUp?.trim() || null,
                      displayColor: content.displayColor || null,
                    }
                  })
                )
              );
            } else {
              // subjectContents가 빈 배열이면 해당 monthlyPlan의 모든 subjectContent 삭제
              await tx.subjectContent.deleteMany({
                where: { monthlyPlanId: item.id }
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