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

      // Upsert 패턴으로 변경 (동시성 안전)

      // 1. 프로젝트 목표 저장 (Upsert)
      if (projectGoals && projectGoals.length > 0) {
        const goalIds = projectGoals.map((g: any) => g.id);
        await prisma.projectGoal.deleteMany({
          where: { projectPlanId: projectPlan.id, id: { notIn: goalIds } }
        });
        await Promise.all(
          projectGoals.map((goal: any) =>
            prisma.projectGoal.upsert({
              where: { id: goal.id },
              update: {
                category: goal.category?.trim() || '',
                goal: goal.goal?.trim() || '',
                confirmed: goal.confirmed || false
              },
              create: {
                id: goal.id,
                projectPlanId: projectPlan.id,
                category: goal.category?.trim() || '',
                goal: goal.goal?.trim() || '',
                confirmed: goal.confirmed || false
              }
            })
          )
        );
      } else {
        await prisma.projectGoal.deleteMany({ where: { projectPlanId: projectPlan.id } });
      }

      // 2. 학습 계획 저장 (Upsert)
      if (studyPlans && studyPlans.length > 0) {
        const planIds = studyPlans.map((p: any) => p.id);
        await prisma.studyPlan.deleteMany({
          where: { projectPlanId: projectPlan.id, id: { notIn: planIds } }
        });
        await Promise.all(
          studyPlans.map((plan: any) =>
            prisma.studyPlan.upsert({
              where: { id: plan.id },
              update: {
                projectGoalId: plan.projectGoalId || null,
                subject: plan.subject?.trim() || '',
                learningContent: plan.learningContent?.trim() || '',
                targetGoal: plan.targetGoal?.trim() || '',
                resources: plan.resources?.trim() || '',
                expectedHours: plan.expectedHours || null,
                confirmed: plan.confirmed || false
              },
              create: {
                id: plan.id,
                projectPlanId: projectPlan.id,
                projectGoalId: plan.projectGoalId || null,
                subject: plan.subject?.trim() || '',
                learningContent: plan.learningContent?.trim() || '',
                targetGoal: plan.targetGoal?.trim() || '',
                resources: plan.resources?.trim() || '',
                expectedHours: plan.expectedHours || null,
                confirmed: plan.confirmed || false
              }
            })
          )
        );
      } else {
        await prisma.studyPlan.deleteMany({ where: { projectPlanId: projectPlan.id } });
      }

      // 3. 기타 계획 저장 (Upsert)
      if (otherPlans && otherPlans.length > 0) {
        const otherIds = otherPlans.map((p: any) => p.id);
        await prisma.otherPlan.deleteMany({
          where: { projectPlanId: projectPlan.id, id: { notIn: otherIds } }
        });
        await Promise.all(
          otherPlans.map((plan: any) =>
            prisma.otherPlan.upsert({
              where: { id: plan.id },
              update: {
                planContent: plan.planContent?.trim() || '',
                expectedPeriodStartDate: plan.expectedPeriodStartDate ? new Date(plan.expectedPeriodStartDate) : null,
                expectedPeriodEndDate: plan.expectedPeriodEndDate ? new Date(plan.expectedPeriodEndDate) : null,
                confirmed: plan.confirmed || false
              },
              create: {
                id: plan.id,
                projectPlanId: projectPlan.id,
                planContent: plan.planContent?.trim() || '',
                expectedPeriodStartDate: plan.expectedPeriodStartDate ? new Date(plan.expectedPeriodStartDate) : null,
                expectedPeriodEndDate: plan.expectedPeriodEndDate ? new Date(plan.expectedPeriodEndDate) : null,
                confirmed: plan.confirmed || false
              }
            })
          )
        );
      } else {
        await prisma.otherPlan.deleteMany({ where: { projectPlanId: projectPlan.id } });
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

/**
 * PUT /api/time-management/project-plans
 * 프로젝트 기본 정보 자동 저장 (Auto-save용)
 * 검증 없이 데이터 그대로 저장
 */
export async function PUT(request: NextRequest) {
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

    // Auto-save용: 검증 없이 데이터 그대로 저장 (불완전한 데이터도 허용)
    const projectName = data?.projectName || '';
    const strategy = data?.strategy || null;

    // 트랜잭션으로 처리
    await prisma.$transaction(async (tx) => {
      // 기존 프로젝트 계획 찾기
      const existingPlan = await tx.projectPlan.findFirst({
        where: {
          userId: authResult.user!.id,
          sessionId
        }
      });

      if (existingPlan) {
        // 기존 계획 업데이트
        await tx.projectPlan.update({
          where: { id: existingPlan.id },
          data: {
            projectName: typeof projectName === 'string' ? projectName.trim() : '',
            strategy: typeof strategy === 'string' ? strategy.trim() : '',
          },
        });
      } else {
        // 새 계획 생성
        await tx.projectPlan.create({
          data: {
            user: {
              connect: { id: authResult.user!.id }
            },
            session: {
              connect: { id: sessionId }
            },
            projectName: typeof projectName === 'string' ? projectName.trim() : '',
            strategy: typeof strategy === 'string' ? strategy.trim() : '',
          }
        });
      }
    });

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
    });

  } catch (error) {
    console.error('프로젝트 기본 정보 저장 중 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '서버 오류가 발생했습니다.';
    return NextResponse.json(
      { success: false, message: `서버 오류: ${errorMessage}` },
      { status: 500 }
    );
  }
}