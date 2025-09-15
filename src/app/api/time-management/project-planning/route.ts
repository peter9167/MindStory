import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// POST /api/time-management/project-planning - 프로젝트 계획 섹션별 저장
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
      section, // 'basicInfo', 'studyPlans', 'otherPlans'
      data
    } = body;

    if (!sessionId || !section || !data) {
      return NextResponse.json(
        { success: false, message: '필수 데이터가 누락되었습니다.' },
        { status: 400 }
      );
    }

    console.log(`[프로젝트 계획 저장] 섹션: ${section}, sessionId: ${sessionId}`);

    // 트랜잭션으로 섹션별 데이터 저장
    const result = await prisma.$transaction(async (prisma) => {
      // 기존 프로젝트 계획 찾기 또는 생성
      let projectPlanId: string;
      const existingProjectPlan = await prisma.projectPlan.findFirst({
        where: {
          userId: authResult.user!.id,
          sessionId
        }
      });

      if (existingProjectPlan) {
        projectPlanId = existingProjectPlan.id;
      } else {
        // 기본 프로젝트 계획 생성
        const createdPlan = await prisma.projectPlan.create({
          data: {
            userId: authResult.user!.id,
            sessionId: sessionId,
            projectName: '',
            strategy: '',
          }
        });
        projectPlanId = createdPlan.id;
      }

      let sectionResult: any = {};

      switch (section) {
        case 'basicInfo':
          // 프로젝트 기본 정보 + 목표 저장
          const { projectPlan, projectGoals } = data;

          // 프로젝트 목표 검증: 최소 1개 이상의 목표가 필요
          if (!projectGoals || projectGoals.length === 0) {
            return NextResponse.json(
              {
                success: false,
                message: '프로젝트 목표가 필요합니다. 최소 1개 이상의 목표를 추가해주세요.',
                error: 'PROJECT_GOALS_REQUIRED'
              },
              { status: 400 }
            );
          }

          // 프로젝트 목표 내용 검증: 모든 목표에 카테고리와 목표 내용이 있어야 함
          const invalidGoals = projectGoals.filter((goal: any) =>
            !goal.category?.trim() || !goal.goal?.trim()
          );

          if (invalidGoals.length > 0) {
            return NextResponse.json(
              {
                success: false,
                message: '모든 프로젝트 목표에는 카테고리와 목표 내용이 필요합니다.',
                error: 'INVALID_PROJECT_GOALS',
                details: invalidGoals.map((goal: any, index: number) => ({
                  index,
                  missingFields: [
                    !goal.category?.trim() && '카테고리',
                    !goal.goal?.trim() && '목표 내용'
                  ].filter(Boolean) as string[]
                }))
              },
              { status: 400 }
            );
          }

          // 1. 프로젝트 기본 정보 업데이트
          if (projectPlan) {
            const updatedPlan = await prisma.projectPlan.update({
              where: { id: projectPlanId },
              data: {
                projectName: projectPlan.projectName?.trim() || '',
                strategy: projectPlan.strategy?.trim() || '',
              }
            });
            sectionResult.projectPlan = updatedPlan;
          }

          // 2. 프로젝트 목표 저장
          // 기존 목표 삭제
          await prisma.projectGoal.deleteMany({
            where: { projectPlanId }
          });

          // 새로운 목표 생성
          await prisma.projectGoal.createMany({
            data: projectGoals.map((goal: any) => ({
              projectPlanId,
              category: goal.category.trim(),
              goal: goal.goal.trim(),
              confirmed: goal.confirmed || false,
            }))
          });

          sectionResult.projectGoals = { count: projectGoals.length };
          break;

        case 'studyPlans':
          // 학습 계획 저장
          const { studyPlans } = data;

          // 기존 학습 계획 삭제
          await prisma.studyPlan.deleteMany({
            where: { projectPlanId }
          });

          // 새로운 학습 계획이 있는 경우에만 생성
          if (studyPlans && studyPlans.length > 0) {
            await prisma.studyPlan.createMany({
              data: studyPlans.map((plan: any) => ({
                projectPlanId,
                subject: plan.subject?.trim() || '',
                learningContent: plan.learningContent?.trim() || '',
                targetGoal: plan.targetGoal?.trim() || '',
                resources: plan.resources?.trim() || '',
                expectedHours: parseInt(plan.expectedHours) || 0,
                confirmed: plan.confirmed || false,
              }))
            });
          }
          sectionResult.studyPlans = { count: studyPlans?.length || 0 };
          break;

        case 'otherPlans':
          // 기타 계획 저장
          const { otherPlans } = data;

          // 기존 기타 계획 삭제
          await prisma.otherPlan.deleteMany({
            where: { projectPlanId }
          });

          // 새로운 기타 계획이 있는 경우에만 생성
          if (otherPlans && otherPlans.length > 0) {
            await prisma.otherPlan.createMany({
              data: otherPlans.map((plan: any) => ({
                projectPlanId,
                planContent: plan.planContent?.trim() || '',
                expectedPeriodStartDate: plan.expectedPeriodStartDate ? new Date(plan.expectedPeriodStartDate) : null,
                expectedPeriodEndDate: plan.expectedPeriodEndDate ? new Date(plan.expectedPeriodEndDate) : null,
                confirmed: plan.confirmed || false,
              }))
            });
          }
          sectionResult.otherPlans = { count: otherPlans?.length || 0 };
          break;

        default:
          throw new Error(`알 수 없는 섹션: ${section}`);
      }

      return { section, result: sectionResult };
    });

    console.log(`[프로젝트 계획 저장] ${section} 섹션 저장 완료:`, result);

    return NextResponse.json({
      success: true,
      data: result,
      message: `${section} 섹션이 성공적으로 저장되었습니다.`,
    });

  } catch (error) {
    console.error(`[프로젝트 계획 저장] 오류:`, error);
    return NextResponse.json(
      {
        success: false,
        message: '프로젝트 계획 저장 중 오류가 발생했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}