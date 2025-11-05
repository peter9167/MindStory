import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// 날짜를 YYYY-MM-DD 형식으로 변환
function formatDate(date: Date | null): string | undefined {
  if (!date) return undefined;
  return date.toISOString().split('T')[0];
}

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

    // 날짜를 YYYY-MM-DD 형식으로 변환
    const formattedSessions = sessions.map(session => ({
      ...session,
      startDate: formatDate(session.startDate),
      endDate: formatDate(session.endDate)
    }));

    return NextResponse.json(formattedSessions);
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

    const { sessionName, description, startDate, endDate, disabledSections } = await request.json();

    if (!sessionName?.trim()) {
      return NextResponse.json({ error: 'Session name is required' }, { status: 400 });
    }

    const newSession = await prisma.timeManagementSession.create({
      data: {
        userId: auth.user.id,
        sessionName: sessionName.trim(),
        description: description?.trim() || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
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

    // 날짜를 YYYY-MM-DD 형식으로 변환
    const formattedSession = {
      ...newSession,
      startDate: formatDate(newSession.startDate),
      endDate: formatDate(newSession.endDate)
    };

    return NextResponse.json(formattedSession);
  } catch (error) {
    console.error('세션 생성 실패:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}