import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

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

    return NextResponse.json(timeManagementSession);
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

    console.log('API received updateData:', updateData);
    console.log('Updating session:', sessionId);

    const timeManagementSession = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: auth.user.id
      }
    });

    if (!timeManagementSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    console.log('About to update session with Prisma...');
    
    // First, let's validate that all fields in updateData are valid
    const allowedFields = [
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
      console.error('Invalid fields detected:', invalidFields);
      return NextResponse.json({ 
        error: 'Invalid fields', 
        invalidFields 
      }, { status: 400 });
    }
    
    const updatedSession = await prisma.timeManagementSession.update({
      where: {
        id: sessionId
      },
      data: updateData
    });

    console.log('Session updated successfully:', updatedSession);
    return NextResponse.json(updatedSession);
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