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

    const whereClause: any = {
      userId: authResult.user.id,
      weekLabel: 'PROJECT_PLAN',
    };

    // sessionId가 제공된 경우 세션별 조회
    if (sessionId) {
      whereClause.sessionId = sessionId;
    }

    const projectPlan = await prisma.weeklyPlanRow.findFirst({
      where: whereClause,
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

    // JSON 데이터 파싱
    try {
      const projectData = {
        id: projectPlan.id,
        projectName: projectPlan.monday || '',
        projectGoal: projectPlan.tuesday || '',
        strategy: projectPlan.wednesday || '',
        projectGoals: projectPlan.thursday ? JSON.parse(projectPlan.thursday) : [],
        studyPlans: projectPlan.friday ? JSON.parse(projectPlan.friday) : [],
        otherPlans: projectPlan.saturday ? JSON.parse(projectPlan.saturday) : [],
        updatedAt: projectPlan.updatedAt,
      };

      return NextResponse.json({
        success: true,
        data: projectData,
      });
    } catch (parseError) {
      console.error('프로젝트 계획 데이터 파싱 오류:', parseError);
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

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
    const { projectName, projectGoal, strategy, projectGoals, studyPlans, otherPlans, sessionId } = body;

    // 입력 검증 (자동 저장을 위해 완화)
    // 프로젝트명이나 전략이 비어있어도 저장 가능하도록 수정

    // 기존 프로젝트 계획이 있는지 확인
    const whereClause: any = {
      userId: authResult.user.id,
      weekLabel: 'PROJECT_PLAN',
    };

    // sessionId가 제공된 경우 세션별 조회
    if (sessionId) {
      whereClause.sessionId = sessionId;
    }

    const existingPlan = await prisma.weeklyPlanRow.findFirst({
      where: whereClause,
    });

    const planData = {
      userId: authResult.user.id,
      weekLabel: 'PROJECT_PLAN',
      sessionId: sessionId || null, // 세션 ID 추가
      monday: projectName?.trim() || '',
      tuesday: projectGoal?.trim() || '',
      wednesday: strategy?.trim() || '',
      thursday: JSON.stringify(projectGoals || []),
      friday: JSON.stringify(studyPlans || []),
      saturday: JSON.stringify(otherPlans || []),
      sunday: '', // 여분 필드
    };

    let savedPlan;
    if (existingPlan) {
      // 기존 계획 업데이트
      savedPlan = await prisma.weeklyPlanRow.update({
        where: { id: existingPlan.id },
        data: planData,
      });
    } else {
      // 새 계획 생성
      savedPlan = await prisma.weeklyPlanRow.create({
        data: planData,
      });
    }

    return NextResponse.json({
      success: true,
      data: savedPlan,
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