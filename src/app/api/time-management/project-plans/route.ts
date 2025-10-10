import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/project-plans - 프로젝트 계획 조회
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // URL에서 sessionId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const projectPlan = await prisma.projectPlan.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      },
      include: {
        projectGoals: {
          orderBy: { createdAt: 'asc' }
        },
        studyPlans: {
          include: {
            projectGoal: true
          },
          orderBy: { createdAt: 'asc' }
        },
        otherPlans: {
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });


    if (!projectPlan) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

    return NextResponse.json({
      success: true,
      data: projectPlan,
    });

  } catch (error) {
    console.error('프로젝트 계획 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '프로젝트 계획을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/project-plans - 프로젝트 계획 저장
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
    const { projectName, strategy, projectGoals, studyPlans, otherPlans, sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!projectName?.trim()) {
      return NextResponse.json(
        { success: false, message: '프로젝트명이 필요합니다.' },
        { status: 400 }
      );
    }

    // 트랜잭션으로 프로젝트 계획과 관련 데이터를 한 번에 처리
    const savedPlan = await prisma.$transaction(async (prisma) => {
      // 기존 프로젝트 계획이 있는지 확인
      const existingPlan = await prisma.projectPlan.findFirst({
        where: {
          userId: authResult.user!.id,
          sessionId
        }
      });

      let projectPlan;
      if (existingPlan) {
        // 기존 계획 업데이트
        projectPlan = await prisma.projectPlan.update({
          where: { id: existingPlan.id },
          data: {
            projectName: projectName.trim(),
            strategy: strategy?.trim() || null,
          },
        });

        // 기존 관련 데이터 삭제
        await Promise.all([
          prisma.projectGoal.deleteMany({
            where: { projectPlanId: projectPlan.id }
          }),
          prisma.studyPlan.deleteMany({
            where: { projectPlanId: projectPlan.id }
          }),
          prisma.otherPlan.deleteMany({
            where: { projectPlanId: projectPlan.id }
          })
        ]);
      } else {
        // 새 계획 생성
        projectPlan = await prisma.projectPlan.create({
          data: {
            userId: authResult.user!.id,
            sessionId,
            projectName: projectName.trim(),
            strategy: strategy?.trim() || null,
          }
        });
      }

      // 프로젝트 목표 저장
      if (projectGoals && projectGoals.length > 0) {
        await prisma.projectGoal.createMany({
          data: projectGoals.map((goal: any) => ({
            projectPlanId: projectPlan.id,
            category: goal.category?.trim() || '',
            goal: goal.goal?.trim() || '',
            confirmed: goal.confirmed || false
          }))
        });
      }

      // 학습 계획 저장
      if (studyPlans && studyPlans.length > 0) {
        await prisma.studyPlan.createMany({
          data: studyPlans.map((plan: any) => ({
            projectPlanId: projectPlan.id,
            projectGoalId: plan.projectGoalId || null,
            subject: plan.subject?.trim() || '',
            learningContent: plan.learningContent?.trim() || '',
            targetGoal: plan.targetGoal?.trim() || '',
            resources: plan.resources?.trim() || '',
            expectedHours: plan.expectedHours || null,
            confirmed: plan.confirmed || false
          }))
        });
      }

      // 기타 계획 저장
      if (otherPlans && otherPlans.length > 0) {
        await prisma.otherPlan.createMany({
          data: otherPlans.map((plan: any) => ({
            projectPlanId: projectPlan.id,
            planContent: plan.planContent?.trim() || '',
            expectedPeriodStartDate: plan.expectedPeriodStartDate ? new Date(plan.expectedPeriodStartDate) : null,
            expectedPeriodEndDate: plan.expectedPeriodEndDate ? new Date(plan.expectedPeriodEndDate) : null,
            confirmed: plan.confirmed || false
          }))
        });
      }

      return projectPlan;
    });

    // 저장된 프로젝트 계획을 관련 데이터와 함께 조회하여 반환
    const fullProjectPlan = await prisma.projectPlan.findUnique({
      where: { id: savedPlan.id },
      include: {
        projectGoals: {
          orderBy: { createdAt: 'asc' }
        },
        studyPlans: {
          include: {
            projectGoal: true
          },
          orderBy: { createdAt: 'asc' }
        },
        otherPlans: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: fullProjectPlan,
      message: '프로젝트 계획이 저장되었습니다.',
    });

  } catch (error) {
    console.error('프로젝트 계획 저장 오류:', error);
    return NextResponse.json(
      { success: false, message: '프로젝트 계획 저장에 실패했습니다.' },
      { status: 500 }
    );
  }
}