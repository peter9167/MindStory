import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/monthly-plans/copy-other-plans-from-roadmap
 * 학습 로드맵의 "공부 외 계획"에서 월간 계획으로 복사 (수동 트리거, 현재 월 기준)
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
    const { sessionId, month } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== userId) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 1. 학습 로드맵의 RoadmapOtherPlan 조회 (userId 제거)
    const roadmapOtherPlans = await prisma.roadmapOtherPlan.findMany({
      where: {
        sessionId
      }
    });

    console.log(`[할일 복사] 전체 할일 수: ${roadmapOtherPlans.length}`);
    console.log(`[할일 복사] 예상 기간이 설정된 할일 수: ${roadmapOtherPlans.filter(p => p.expectedPeriodStartDate && p.expectedPeriodEndDate).length}`);

    if (roadmapOtherPlans.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 공부 외 계획이 없습니다.'
      });
    }

    // 2. expectedPeriodStartDate와 expectedPeriodEndDate를 사용하여 날짜별로 그룹화 (현재 월 필터링 적용)
    const plansByDate = roadmapOtherPlans.reduce((acc, plan) => {
      // 날짜 범위가 없는 경우 스킵
      if (!plan.expectedPeriodStartDate || !plan.expectedPeriodEndDate) {
        return acc;
      }

      // 시작일과 종료일 사이의 모든 날짜 생성
      const startDate = new Date(plan.expectedPeriodStartDate);
      const endDate = new Date(plan.expectedPeriodEndDate);

      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        // 타임존 이슈 방지: 로컬 날짜를 YYYY-MM-DD 형식으로 직접 변환
        const year = currentDate.getFullYear();
        const month_num = String(currentDate.getMonth() + 1).padStart(2, '0');
        const day = String(currentDate.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month_num}-${day}`;

        // 날짜 필터링 제거: 모든 날짜의 데이터 가져오기

        if (!acc[dateStr]) {
          acc[dateStr] = [];
        }
        acc[dateStr].push(plan);

        currentDate.setDate(currentDate.getDate() + 1);
      }

      return acc;
    }, {} as Record<string, typeof roadmapOtherPlans>);

    if (Object.keys(plansByDate).length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 날짜가 설정된 공부 외 계획이 없습니다.'
      });
    }

    let copiedCount = 0;
    let updatedCount = 0;

    // 3. 트랜잭션으로 월간 계획 생성/업데이트
    await prisma.$transaction(async (tx) => {
      for (const [dateStr, plans] of Object.entries(plansByDate)) {
        // 날짜 파싱 (YYYY-MM-DD 형식)
        const date = parseDateString(dateStr);

        // 해당 날짜의 MonthlyPlan 찾기 또는 생성
        let monthlyPlan = await tx.monthlyPlan.findFirst({
          where: {
            userId,
            sessionId,
            date
          }
        });

        if (!monthlyPlan) {
          monthlyPlan = await tx.monthlyPlan.create({
            data: {
              userId,
              sessionId,
              date
            }
          });
        }

        // SubjectContent 생성 또는 업데이트 (중복 시 업데이트)
        for (const plan of plans) {
          // 기존 SubjectContent 찾기
          const existingContent = await tx.subjectContent.findFirst({
            where: {
              monthlyPlanId: monthlyPlan.id,
              sourceRoadmapOtherPlanId: plan.id
            }
          });

          if (existingContent) {
            // 업데이트
            await tx.subjectContent.update({
              where: { id: existingContent.id },
              data: {
                subject: '',  // 할일은 subject를 빈 문자열로 저장
                planContent: plan.planContent || '',
                expectedPeriodStartDate: plan.expectedPeriodStartDate,
                expectedPeriodEndDate: plan.expectedPeriodEndDate,
                focusItems: plan.focusItems || '',
                achievementStrategy: plan.achievementStrategy || '',
                thingsToGiveUp: plan.thingsToGiveUp || '',
                displayColor: 'orange'
              }
            });
            updatedCount++;
          } else {
            // 생성
            await tx.subjectContent.create({
              data: {
                monthlyPlanId: monthlyPlan.id,
                subject: '',  // 할일은 subject를 빈 문자열로 저장
                planContent: plan.planContent || '',
                expectedPeriodStartDate: plan.expectedPeriodStartDate,
                expectedPeriodEndDate: plan.expectedPeriodEndDate,
                focusItems: plan.focusItems || '',
                achievementStrategy: plan.achievementStrategy || '',
                thingsToGiveUp: plan.thingsToGiveUp || '',
                sourceRoadmapOtherPlanId: plan.id,
                displayColor: 'orange'
              }
            });
            copiedCount++;
          }
        }
      }
    });

    const totalCount = copiedCount + updatedCount;
    const message = [];
    if (copiedCount > 0) message.push(`${copiedCount}개 공부 외 계획을 새로 추가`);
    if (updatedCount > 0) message.push(`${updatedCount}개 공부 외 계획을 업데이트`);

    const resultMessage = message.length > 0 ? message.join(', ') + '했습니다.' : '변경 사항이 없습니다.';

    return NextResponse.json({
      success: true,
      copied: totalCount,
      message: resultMessage
    });

  } catch (error) {
    console.error('공부 외 계획 복사 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
