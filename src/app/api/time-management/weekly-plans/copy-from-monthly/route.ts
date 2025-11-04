import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/weekly-plans/copy-from-monthly
 * 월간 계획에서 주간 계획으로 복사 (수동 트리거, 덮어쓰기)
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
    const { sessionId, weekStartDate, weekEndDate } = body;

    if (!sessionId || !weekStartDate || !weekEndDate) {
      return NextResponse.json(
        { success: false, message: 'sessionId, weekStartDate, weekEndDate가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // 1. 월간 계획 조회 (날짜별로 어떤 과목을 공부할지)
    const monthlyPlans = await prisma.monthlyPlan.findMany({
      where: {
        userId,
        sessionId,
        date: {
          gte: parseDateString(weekStartDate),
          lte: parseDateString(weekEndDate)
        }
      },
      include: {
        subjectContents: true // 날짜별 과목 정보 (sourceSubjectStudyId 포함)
      }
    });

    // 2. SubjectContent 평탄화 (날짜 + 과목 정보)
    const subjectContents = monthlyPlans.flatMap(plan =>
      plan.subjectContents.map(content => ({
        ...content,
        monthlyPlan: {
          date: plan.date
        }
      }))
    );

    if (subjectContents.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '월간 계획에 해당 주간의 과목이 없습니다.'
      });
    }

    // 3. DailySubjectStudy에서 allocatedDuration과 dailyGoal 가져오기
    const sourceSubjectStudyIds = subjectContents
      .map(item => item.sourceSubjectStudyId)
      .filter((id): id is string => id !== null);

    const dailySubjectStudies = await prisma.dailySubjectStudy.findMany({
      where: {
        id: { in: sourceSubjectStudyIds },
        userId,
        sessionId
      },
      select: {
        id: true,
        allocatedDuration: true,
        dailyGoal: true
      }
    });

    // ID별 allocatedDuration 매핑 (할당 시간 fallback용)
    const allocatedDurationMap = new Map(
      dailySubjectStudies.map(study => [study.id, study.allocatedDuration])
    );

    // ID별 dailyGoal 매핑 (공부예정시작시간으로 사용)
    const dailyGoalMap = new Map(
      dailySubjectStudies.map(study => [study.id, study.dailyGoal])
    );

    let copiedCount = 0;

    // 4. 트랜잭션으로 주간 계획 병합 (수동 추가 항목 보호)
    await prisma.$transaction(async (tx) => {
      // 월간에서 가져온 항목만 삭제 (수동 추가 항목은 유지)
      await tx.weeklyPlan.deleteMany({
        where: {
          userId,
          sessionId,
          weekStartDate: parseDateString(weekStartDate),
          weekEndDate: parseDateString(weekEndDate),
          sourceSubjectContentId: { not: null }
        }
      });

      // 새 주간 계획 생성
      const dataToCreate = subjectContents.map(item => ({
        userId,
        sessionId,
        weekStartDate: parseDateString(weekStartDate),
        weekEndDate: parseDateString(weekEndDate),
        date: item.monthlyPlan.date, // MonthlyPlan의 date를 WeeklyPlan의 date로 복사
        subject: item.subject,
        textbook: item.textbook,
        publisher: item.publisher,
        learningContent: item.learningContent,
        // DailySubjectStudy의 allocatedDuration (할당 시간)
        allocatedDuration: item.sourceSubjectStudyId
          ? (allocatedDurationMap.get(item.sourceSubjectStudyId) ?? null)
          : null,
        // DailySubjectStudy의 dailyGoal (하루 목표 시간)을 scheduledStartTime으로 복사
        scheduledStartTime: item.sourceSubjectStudyId
          ? (dailyGoalMap.get(item.sourceSubjectStudyId) ?? null)
          : null,
        sourceSubjectContentId: item.id // 출처 추적
      }));

      await tx.weeklyPlan.createMany({
        data: dataToCreate
      });

      copiedCount = dataToCreate.length;
    });

    return NextResponse.json({
      success: true,
      copied: copiedCount,
      message: `${copiedCount}개 과목을 월간 계획에서 가져왔습니다.`
    });

  } catch (error) {
    console.error('월간 계획 복사 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
