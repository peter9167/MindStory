import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSessionAccess } from '@/lib/api-auth';
import { parseDateString, formatDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/weekly-plans/copy-from-monthly
 * 월간 계획에서 주간 계획으로 복사 (수동 트리거, 덮어쓰기)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { sessionId, weekStartDate, weekEndDate } = body;

    if (!sessionId || !weekStartDate || !weekEndDate) {
      return NextResponse.json(
        { success: false, message: 'sessionId, weekStartDate, weekEndDate가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    // 1. 월간 계획 조회 (날짜별로 어떤 과목을 공부할지)
    // 날짜 필터링 제거: 모든 월간 계획 데이터 가져오기
    const monthlyPlans = await prisma.monthlyPlan.findMany({
      where: {
        sessionId
      },
      include: {
        subjectContents: true // 날짜별 과목 정보 (sourceSubjectStudyId 포함)
      }
    });

    // 2. SubjectContent 평탄화 (날짜 + 과목 정보)
    // displayColor가 'orange'인 항목(할일)은 제외하고 과목만 가져오기
    const weekStart = parseDateString(weekStartDate);
    const weekEnd = parseDateString(weekEndDate);

    const subjectContents = monthlyPlans.flatMap(plan => {
      // 해당 주의 날짜에 해당하는 월간 계획만 필터링
      // 날짜 비교는 문자열로 (시간대 문제 방지)
      const planDateStr = formatDateString(plan.date);
      if (planDateStr < weekStartDate || planDateStr > weekEndDate) {
        return [];
      }

      return plan.subjectContents
        .filter(content => content.displayColor !== 'orange') // 할일 제외
        .map(content => ({
          ...content,
          monthlyPlan: {
            date: plan.date
          }
        }));
    });

    if (subjectContents.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '월간 계획에 과목이 없습니다.'
      });
    }

    // 3. DailySubjectStudy에서 allocatedDuration과 dailyGoal 가져오기
    const sourceSubjectStudyIds = subjectContents
      .map(item => item.sourceSubjectStudyId)
      .filter((id): id is string => id !== null);

    const dailySubjectStudies = await prisma.dailySubjectStudy.findMany({
      where: {
        id: { in: sourceSubjectStudyIds },
        sessionId
      },
      select: {
        id: true,
        allocatedDuration: true
      }
    });

    // ID별 allocatedDuration 매핑 (할당 시간 fallback용)
    const allocatedDurationMap = new Map(
      dailySubjectStudies.map(study => [study.id, study.allocatedDuration])
    );

    let copiedCount = 0;

    // 4. 트랜잭션으로 주간 계획 병합 (수동 추가 항목 보호)
    await prisma.$transaction(async (tx) => {
      // 월간에서 가져온 기존 항목 삭제 (수동 추가 항목 유지)
      await tx.weeklyPlan.deleteMany({
        where: {
          sessionId,
          weekStartDate: weekStart,
          weekEndDate: weekEnd,
          sourceSubjectContentId: { not: null }
        }
      });

      // 새 주간 계획 데이터 생성
      const dataToCreate = subjectContents.map(item => ({
        sessionId,
        weekStartDate: weekStart,
        weekEndDate: weekEnd,
        date: item.monthlyPlan.date, // MonthlyPlan의 date를 WeeklyPlan의 date로 복사
        subject: item.subject,
        textbook: item.textbook,
        publisher: item.publisher,
        learningContent: item.learningContent,
        // DailySubjectStudy의 allocatedDuration (할당 시간)
        allocatedDuration: item.sourceSubjectStudyId
          ? (allocatedDurationMap.get(item.sourceSubjectStudyId) ?? null)
          : null,
        studyChapters: item.chapter || null, // SubjectContent의 chapter 복사
        studyPages: item.pages || null, // SubjectContent의 pages 복사
        sourceSubjectContentId: item.id, // 출처 추적
        sourceDailyStudyId: item.sourceSubjectStudyId || null // 원본이 로드맵에서 왔다면 유지
      }));

      // 새 주간 계획 생성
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
