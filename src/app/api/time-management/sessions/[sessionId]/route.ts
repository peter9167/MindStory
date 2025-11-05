import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// 날짜를 YYYY-MM-DD 형식으로 변환
function formatDate(date: Date | null): string | undefined {
  if (!date) return undefined;
  return date.toISOString().split('T')[0];
}

// GET /api/time-management/sessions/[sessionId] - 특정 세션 조회
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const auth = await verifyTokenFromRequest(request);
    if (!auth.success || !auth.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId } = await params;
    const timeManagementSession = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: auth.user.id
      }
    });

    if (!timeManagementSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // 날짜를 YYYY-MM-DD 형식으로 변환
    const formattedSession = {
      ...timeManagementSession,
      startDate: formatDate(timeManagementSession.startDate),
      endDate: formatDate(timeManagementSession.endDate)
    };

    return NextResponse.json(formattedSession);
  } catch (error) {
    console.error('세션 조회 실패:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PUT /api/time-management/sessions/[sessionId] - 세션 상태 업데이트
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const auth = await verifyTokenFromRequest(request);
    if (!auth.success || !auth.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const updateData = await request.json();
    const { sessionId } = await params;

    const timeManagementSession = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: auth.user.id
      }
    });

    if (!timeManagementSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Validate allowed fields
    const allowedFields = [
      'sessionName',
      'description',
      'startDate',
      'endDate',
      'timeManagementCompleted',
      'projectPlanningCompleted',
      'fixedScheduleCompleted',
      'selfObservationCompleted',
      'strategicSubjectsCompleted',
      'learningRoadmapCompleted',
      'monthlyPlanningCompleted',
      'currentStep',
      'isCompleted'
    ];

    const invalidFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
    if (invalidFields.length > 0) {
      return NextResponse.json({
        error: 'Invalid fields',
        invalidFields
      }, { status: 400 });
    }

    // Validate sessionName if provided
    if ('sessionName' in updateData && !updateData.sessionName?.trim()) {
      return NextResponse.json({
        error: 'Session name cannot be empty'
      }, { status: 400 });
    }

    // Prepare update data with trimmed strings and dates
    const preparedUpdateData: any = { ...updateData };
    if ('sessionName' in preparedUpdateData) {
      preparedUpdateData.sessionName = preparedUpdateData.sessionName.trim();
    }
    if ('description' in preparedUpdateData) {
      preparedUpdateData.description = preparedUpdateData.description?.trim() || null;
    }
    if ('startDate' in preparedUpdateData) {
      preparedUpdateData.startDate = preparedUpdateData.startDate ? new Date(preparedUpdateData.startDate) : null;
    }
    if ('endDate' in preparedUpdateData) {
      preparedUpdateData.endDate = preparedUpdateData.endDate ? new Date(preparedUpdateData.endDate) : null;
    }

    const updatedSession = await prisma.timeManagementSession.update({
      where: {
        id: sessionId
      },
      data: preparedUpdateData
    });

    // 날짜를 YYYY-MM-DD 형식으로 변환
    const formattedSession = {
      ...updatedSession,
      startDate: formatDate(updatedSession.startDate),
      endDate: formatDate(updatedSession.endDate)
    };

    return NextResponse.json(formattedSession);
  } catch (error) {
    console.error('세션 업데이트 실패:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack
    });
    return NextResponse.json({ 
      error: 'Internal Server Error',
      details: error.message 
    }, { status: 500 });
  }
}

// DELETE /api/time-management/sessions/[sessionId] - 세션 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const auth = await verifyTokenFromRequest(request);
    if (!auth.success || !auth.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId } = await params;
    const timeManagementSession = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: auth.user.id
      }
    });

    if (!timeManagementSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    await prisma.timeManagementSession.delete({
      where: {
        id: sessionId
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('세션 삭제 실패:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}