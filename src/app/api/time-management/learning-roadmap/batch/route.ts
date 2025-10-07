import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

export interface LearningRoadmapBatchRequest {
  sessionId: string;
  roadmapTitle?: string;
  studyGoals: {
    targetRank: string;
    totalSubjectScore: string;
    strategicSubjectScore: string;
  };
  subjectStudies: Array<{
    id?: string;
    subject: string;
    isCustomSubject?: boolean;
    studyContent: string;
    studyAmount: string;
    studyTime: string;
    dailyGoal: string;
    studyDate: string;
  }>;
  studyPlans: Array<{
    id?: string;
    plan: string;
    expectedTime: string;
    focusItems: string;
    achievementStrategy: string;
    thingsToGiveUp: string;
  }>;
}

/**
 * POST /api/time-management/learning-roadmap/batch
 * 학습 로드맵 배치 저장 (전체 데이터 일괄 저장/업데이트)
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body: LearningRoadmapBatchRequest = await request.json();
    const { sessionId, roadmapTitle = '학습 로드맵', studyGoals, subjectStudies, studyPlans } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 트랜잭션으로 일괄 처리
    const result = await prisma.$transaction(async (tx) => {
      // 1. 목표 설정 저장 (upsert)
      const studyGoal = await tx.studyGoal.upsert({
        where: {
          sessionId: sessionId,
        },
        update: {
          targetRank: studyGoals.targetRank,
          totalSubjectScore: studyGoals.totalSubjectScore,
          strategicSubjectScore: studyGoals.strategicSubjectScore,
        },
        create: {
          userId: authResult.user!.id,
          sessionId: sessionId,
          targetRank: studyGoals.targetRank,
          totalSubjectScore: studyGoals.totalSubjectScore,
          strategicSubjectScore: studyGoals.strategicSubjectScore,
        },
      });

      // 2. 기존 과목별 학습 데이터 삭제 후 재생성
      await tx.subjectStudy.deleteMany({
        where: {
          userId: authResult.user!.id,
          sessionId: sessionId,
        },
      });

      const createdSubjectStudies = await Promise.all(
        subjectStudies.map((study) =>
          tx.subjectStudy.create({
            data: {
              userId: authResult.user!.id,
              sessionId: sessionId,
              subject: study.subject,
              isCustomSubject: study.isCustomSubject || false,
              studyContent: study.studyContent,
              studyAmount: study.studyAmount,
              studyTime: study.studyTime,
              dailyGoal: study.dailyGoal,
              studyDate: study.studyDate,
            },
          })
        )
      );

      // 3. 기존 그밖의 계획 데이터 삭제 후 재생성
      await tx.roadmapOtherPlan.deleteMany({
        where: {
          userId: authResult.user!.id,
          sessionId: sessionId,
        },
      });

      const createdStudyPlans = await Promise.all(
        studyPlans.map((plan) =>
          tx.roadmapOtherPlan.create({
            data: {
              userId: authResult.user!.id,
              sessionId: sessionId,
              plan: plan.plan,
              expectedTime: plan.expectedTime,
              focusItems: plan.focusItems,
              achievementStrategy: plan.achievementStrategy,
              thingsToGiveUp: plan.thingsToGiveUp,
            },
          })
        )
      );

      return {
        studyGoal,
        subjectStudies: createdSubjectStudies,
        otherPlans: createdStudyPlans,
      };
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '학습 로드맵이 저장되었습니다.',
    });

  } catch (error) {
    console.error('학습 로드맵 배치 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
