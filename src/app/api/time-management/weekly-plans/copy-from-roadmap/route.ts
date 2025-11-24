import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/weekly-plans/copy-from-roadmap
 * 학습 로드맵(DailySubjectStudy)에서 주간 계획으로 복사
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

    // 1. 학습 로드맵의 과목별 학습 조회
    const dailySubjectStudies = await prisma.dailySubjectStudy.findMany({
      where: {
        sessionId
      }
    });

    if (dailySubjectStudies.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 과목이 없습니다.'
      });
    }

    // 2. studyDate를 파싱하여 WeeklyPlan 생성 (날짜 필터링 제거)
    const weekStart = parseDateString(weekStartDate);
    const weekEnd = parseDateString(weekEndDate);

    const weeklyPlanItems: Array<{
      sessionId: string;
      weekStartDate: Date;
      weekEndDate: Date;
      date: Date;
      subject: string;
      textbook: string | null;
      publisher: string | null;
      learningContent: string | null;
      allocatedDuration: number | null;
      scheduledStartTime: number | null;
      studyChapters: string | null;
      studyPages: string | null;
      sourceDailyStudyId: string;
    }> = [];

    for (const study of dailySubjectStudies) {
      // studyDate는 JSON 배열 ["2024-11-01", "2024-11-02", ...]
      let studyDates: string[] = [];

      if (study.studyDate && typeof study.studyDate === 'object') {
        // Prisma Json 타입 처리
        studyDates = Array.isArray(study.studyDate)
          ? study.studyDate as string[]
          : [];
      }

      // 날짜 필터링 제거: 모든 학습 날짜 가져오기
      const allDates = studyDates.map(dateStr => parseDateString(dateStr));

      // 각 날짜별로 WeeklyPlan 생성
      for (const date of allDates) {
        weeklyPlanItems.push({
          sessionId,
          weekStartDate: weekStart,
          weekEndDate: weekEnd,
          date,
          subject: study.subject,
          textbook: study.textbook || null,
          publisher: study.publisher || null,
          learningContent: study.learningContent || null,
          allocatedDuration: study.dailyGoal || null, // 하루 목표 시간을 할당 시간으로 복사
          scheduledStartTime: null,
          studyChapters: study.studyChapters || null, // 학습단원 수 복사
          studyPages: study.studyPages || null, // 학습쪽 수 복사
          sourceDailyStudyId: study.id // 출처 추적용 ID
        });
      }
    }

    if (weeklyPlanItems.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 데이터가 없습니다.'
      });
    }

    let copiedCount = 0;

    // 3. 트랜잭션으로 주간 계획 병합 (수동 추가 항목 보호)
    await prisma.$transaction(async (tx) => {
      // 로드맵에서 가져온 항목만 삭제 (월간 계획 항목과 수동 추가 항목은 유지)
      await tx.weeklyPlan.deleteMany({
        where: {
          sessionId,
          weekStartDate: weekStart,
          weekEndDate: weekEnd,
          sourceDailyStudyId: { not: null } // 로드맵에서 복사된 항목만 삭제
        }
      });

      // 새 주간 계획 생성
      await tx.weeklyPlan.createMany({
        data: weeklyPlanItems
      });

      copiedCount = weeklyPlanItems.length;
    });

    return NextResponse.json({
      success: true,
      copied: copiedCount,
      message: `${copiedCount}개 과목을 학습 로드맵에서 가져왔습니다.`
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
