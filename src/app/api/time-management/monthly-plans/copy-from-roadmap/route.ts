import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

/**
 * POST /api/time-management/monthly-plans/copy-from-roadmap
 * 학습 로드맵에서 월간 계획으로 자동 복사 (세션당 최초 1회)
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
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // 1. 학습 로드맵의 DailySubjectStudy 조회
    const dailySubjectStudies = await prisma.dailySubjectStudy.findMany({
      where: {
        userId,
        sessionId
      },
      orderBy: {
        studyDate: 'asc'
      }
    });

    if (dailySubjectStudies.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 과목이 없습니다.'
      });
    }

    // 2. 이미 복사된 항목 확인 (sourceSubjectStudyId가 있는 SubjectContent)
    const existingSubjectContents = await prisma.subjectContent.findMany({
      where: {
        sourceSubjectStudyId: {
          in: dailySubjectStudies.map(d => d.id)
        }
      },
      select: {
        sourceSubjectStudyId: true
      }
    });

    const copiedStudyIds = new Set(
      existingSubjectContents
        .map(s => s.sourceSubjectStudyId)
        .filter(id => id !== null) as string[]
    );

    // 3. 아직 복사 안 된 항목만 필터링
    const newStudies = dailySubjectStudies.filter(
      study => !copiedStudyIds.has(study.id)
    );

    if (newStudies.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '모든 과목이 이미 복사되었습니다.'
      });
    }

    // 4. studyDate별로 그룹화
    const studiesByDate = newStudies.reduce((acc, study) => {
      if (!acc[study.studyDate]) {
        acc[study.studyDate] = [];
      }
      acc[study.studyDate].push(study);
      return acc;
    }, {} as Record<string, typeof newStudies>);

    let copiedCount = 0;

    // 5. 트랜잭션으로 월간 계획 생성
    await prisma.$transaction(async (tx) => {
      for (const [dateStr, studies] of Object.entries(studiesByDate)) {
        // 날짜 파싱 (YYYY-MM-DD 형식)
        const date = new Date(dateStr);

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

        // SubjectContent 생성
        await tx.subjectContent.createMany({
          data: studies.map(study => ({
            monthlyPlanId: monthlyPlan!.id,
            subject: study.subject,
            textbook: study.textbook || null,
            learningContent: study.learningContent || null,
            startTime: study.startTime,
            endTime: study.endTime,
            sourceSubjectStudyId: study.id  // 참조 저장
          }))
        });

        copiedCount += studies.length;
      }
    });

    return NextResponse.json({
      success: true,
      copied: copiedCount,
      message: `${copiedCount}개 과목을 월간 계획으로 복사했습니다.`
    });

  } catch (error) {
    console.error('학습 로드맵 복사 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
