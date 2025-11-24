import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/study-plans - 학습 계획 조회
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // URL에서 sessionId와 projectPlanId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const projectPlanId = searchParams.get('projectPlanId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // ProjectPlan을 통해 StudyPlan 조회
    // projectPlanId가 있으면 우선 사용, 없으면 sessionId로 찾기
    const projectPlan = projectPlanId
      ? await prisma.projectPlan.findUnique({
          where: { id: projectPlanId },
          include: {
            studyPlans: {
              orderBy: { createdAt: 'asc' }
            }
          }
        })
      : await prisma.projectPlan.findFirst({
          where: {
            userId: authResult.user.id,
            sessionId
          },
          include: {
            studyPlans: {
              orderBy: { createdAt: 'asc' }
            }
          }
        });

    const studyPlans = projectPlan?.studyPlans || [];

    return NextResponse.json({
      success: true,
      data: studyPlans,
    });

  } catch (error) {
    console.error('학습 계획 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '학습 계획을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/study-plans
 * 학습 계획 자동 저장 (Auto-save용)
 * 기존 데이터를 모두 삭제하고 새 데이터로 교체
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
    const { sessionId, data, projectPlanId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장 (불완전한 데이터도 허용)
    const validatedData = Array.isArray(data) ? data : [];
    await prisma.$transaction(async (tx) => {
      // 1. ProjectPlan 찾기 또는 생성
      // projectPlanId가 있으면 명시적으로 해당 ID 사용 (경쟁 조건 방지)
      let projectPlan = projectPlanId
        ? await tx.projectPlan.findUnique({
            where: { id: projectPlanId }
          })
        : await tx.projectPlan.findFirst({
            where: {
              userId: authResult.user!.id,
              sessionId
            }
          });

      if (!projectPlan) {
        // ProjectPlan이 없으면 생성 (projectPlanId가 있으면 사용)
        projectPlan = await tx.projectPlan.create({
          data: {
            id: projectPlanId || undefined,  // projectPlanId가 있으면 사용
            user: {
              connect: { id: authResult.user!.id }
            },
            session: {
              connect: { id: sessionId }
            },
            projectName: '',
            strategy: ''
          }
        });
      }

      // 2. Upsert 패턴: 동시성 안전 + 변경분만 처리
      if (validatedData.length > 0) {
        // 2-1. 클라이언트에 없는 기존 데이터 삭제 (사용자가 삭제한 항목)
        const clientIds = validatedData.map((item: any) => item.id);
        await tx.studyPlan.deleteMany({
          where: {
            projectPlanId: projectPlan.id,
            id: { notIn: clientIds }
          }
        });

        // 2-2. Upsert: 존재하면 업데이트, 없으면 생성
        await Promise.all(
          validatedData.map((item: any) =>
            tx.studyPlan.upsert({
              where: { id: item.id },
              update: {
                subject: item.subject?.trim() || '',
                learningContent: item.learningContent?.trim() || '',
                targetGoal: item.targetGoal?.trim() || '',
                resources: item.resources?.trim() || '',
                expectedHours: item.expectedHours || null,
                confirmed: item.confirmed || false
              },
              create: {
                id: item.id,  // 클라이언트 UUID 명시적 지정
                projectPlanId: projectPlan!.id,
                subject: item.subject?.trim() || '',
                learningContent: item.learningContent?.trim() || '',
                targetGoal: item.targetGoal?.trim() || '',
                resources: item.resources?.trim() || '',
                expectedHours: item.expectedHours || null,
                confirmed: item.confirmed || false
              }
            })
          )
        );
      } else {
        // 빈 배열일 때 전체 삭제
        await tx.studyPlan.deleteMany({
          where: {
            projectPlanId: projectPlan.id
          }
        });
      }
    });

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('학습 계획 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}