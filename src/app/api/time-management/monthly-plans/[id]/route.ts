import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// PUT /api/time-management/monthly-plans/[id] - 월간 계획 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // 기존 월간 계획 조회 및 권한 확인
    const existingPlan = await prisma.monthlyPlan.findUnique({
      where: { id },
      include: {
        dailyStudyPlan: {
          include: {
            learningAttitudes: true,
            subjectContents: true,
          },
        },
      },
    });

    if (!existingPlan) {
      return NextResponse.json(
        { success: false, message: '월간 계획을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (existingPlan.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    const updatedPlan = await prisma.monthlyPlan.update({
      where: { id },
      data: {
        ...(body.title && { title: body.title }),
        ...(body.date && { date: new Date(body.date) }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.backgroundColor && { backgroundColor: body.backgroundColor }),
        ...(body.borderColor && { borderColor: body.borderColor }),
      },
      include: {
        dailyStudyPlan: {
          include: {
            learningAttitudes: true,
            subjectContents: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedPlan,
      message: '월간 계획이 수정되었습니다.',
    });

  } catch (error) {
    console.error('월간 계획 수정 오류:', error);
    return NextResponse.json(
      { success: false, message: '월간 계획 수정에 실패했습니다.' },
      { status: 500 }
    );
  }
}

// DELETE /api/time-management/monthly-plans/[id] - 월간 계획 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // 기존 월간 계획 조회 및 권한 확인
    const existingPlan = await prisma.monthlyPlan.findUnique({
      where: { id },
    });

    if (!existingPlan) {
      return NextResponse.json(
        { success: false, message: '월간 계획을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (existingPlan.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 관련된 일일 학습 계획도 함께 삭제 (CASCADE)
    await prisma.monthlyPlan.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: '월간 계획이 삭제되었습니다.',
    });

  } catch (error) {
    console.error('월간 계획 삭제 오류:', error);
    return NextResponse.json(
      { success: false, message: '월간 계획 삭제에 실패했습니다.' },
      { status: 500 }
    );
  }
}