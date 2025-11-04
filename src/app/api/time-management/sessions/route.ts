import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/sessions - 사용자의 모든 세션 조회
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyTokenFromRequest(request);
    if (!auth.success || !auth.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessions = await prisma.timeManagementSession.findMany({
      where: {
        userId: auth.user.id
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    return NextResponse.json(sessions);
  } catch (error) {
    console.error('세션 조회 실패:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST /api/time-management/sessions - 새 세션 생성
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyTokenFromRequest(request);
    if (!auth.success || !auth.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionName, description, disabledSections } = await request.json();

    if (!sessionName?.trim()) {
      return NextResponse.json({ error: 'Session name is required' }, { status: 400 });
    }

    const newSession = await prisma.timeManagementSession.create({
      data: {
        userId: auth.user.id,
        sessionName: sessionName.trim(),
        description: description?.trim() || null,
        disabledSections: disabledSections || null,
        currentStep: 1,
        isCompleted: false,
        timeManagementCompleted: false,
        projectPlanningCompleted: false,
        fixedScheduleCompleted: false,
        selfObservationCompleted: false,
        strategicSubjectsCompleted: false,
        learningRoadmapCompleted: false,
        monthlyPlanningCompleted: false
      }
    });

    return NextResponse.json(newSession);
  } catch (error) {
    console.error('세션 생성 실패:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}