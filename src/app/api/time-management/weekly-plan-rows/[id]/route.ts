import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// PUT /api/time-management/weekly-plan-rows/[id] - 주간 계획 행 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    // 개발 환경에서 인증 실패시 기본 사용자 ID 사용
    let userId = authResult.user?.id;
    if (!authResult.success || !authResult.user) {
      if (process.env.NODE_ENV === 'development') {
        console.log('개발 환경: 인증 실패시 기본 사용자 ID 사용');
        userId = 'd0ca4d04-96ea-4bf4-86ae-ac54eb356580'; // 기존 DB에 있는 사용자 ID
      } else {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
    }

    const { id } = await params;
    const body = await request.json();

    // 기존 주간 계획 행 조회 및 권한 확인
    const existingRow = await prisma.weeklyPlanRow.findUnique({
      where: { id },
    });

    if (!existingRow) {
      return NextResponse.json(
        { success: false, message: '주간 계획 행을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (existingRow.userId !== userId) {
      return NextResponse.json(
        { success: false, message: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    const updatedRow = await prisma.weeklyPlanRow.update({
      where: { id },
      data: {
        ...(body.weekLabel && { weekLabel: body.weekLabel }),
        ...(body.startDate !== undefined && { startDate: body.startDate ? new Date(body.startDate) : null }),
        ...(body.endDate !== undefined && { endDate: body.endDate ? new Date(body.endDate) : null }),
        ...(body.monday !== undefined && { monday: body.monday }),
        ...(body.tuesday !== undefined && { tuesday: body.tuesday }),
        ...(body.wednesday !== undefined && { wednesday: body.wednesday }),
        ...(body.thursday !== undefined && { thursday: body.thursday }),
        ...(body.friday !== undefined && { friday: body.friday }),
        ...(body.saturday !== undefined && { saturday: body.saturday }),
        ...(body.sunday !== undefined && { sunday: body.sunday }),
        ...(body.mondayCompleted !== undefined && { mondayCompleted: body.mondayCompleted }),
        ...(body.tuesdayCompleted !== undefined && { tuesdayCompleted: body.tuesdayCompleted }),
        ...(body.wednesdayCompleted !== undefined && { wednesdayCompleted: body.wednesdayCompleted }),
        ...(body.thursdayCompleted !== undefined && { thursdayCompleted: body.thursdayCompleted }),
        ...(body.fridayCompleted !== undefined && { fridayCompleted: body.fridayCompleted }),
        ...(body.saturdayCompleted !== undefined && { saturdayCompleted: body.saturdayCompleted }),
        ...(body.sundayCompleted !== undefined && { sundayCompleted: body.sundayCompleted }),
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedRow,
      message: '주간 계획 행이 수정되었습니다.',
    });

  } catch (error) {
    console.error('주간 계획 행 수정 오류:', error);
    return NextResponse.json(
      { success: false, message: '주간 계획 행 수정에 실패했습니다.' },
      { status: 500 }
    );
  }
}

// DELETE /api/time-management/weekly-plan-rows/[id] - 주간 계획 행 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    // 개발 환경에서 인증 실패시 기본 사용자 ID 사용
    let userId = authResult.user?.id;
    if (!authResult.success || !authResult.user) {
      if (process.env.NODE_ENV === 'development') {
        console.log('개발 환경: 인증 실패시 기본 사용자 ID 사용');
        userId = 'd0ca4d04-96ea-4bf4-86ae-ac54eb356580'; // 기존 DB에 있는 사용자 ID
      } else {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
    }

    const { id } = await params;

    // 기존 주간 계획 행 조회 및 권한 확인
    const existingRow = await prisma.weeklyPlanRow.findUnique({
      where: { id },
    });

    if (!existingRow) {
      // 이미 삭제된 경우 성공으로 처리
      return NextResponse.json({
        success: true,
        message: '주간 계획 행이 이미 삭제되었습니다.',
      });
    }

    if (existingRow.userId !== userId) {
      return NextResponse.json(
        { success: false, message: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    try {
      await prisma.weeklyPlanRow.delete({
        where: { id },
      });
    } catch (deleteError: any) {
      // P2025: Record not found - 이미 삭제된 경우 성공으로 처리
      if (deleteError.code === 'P2025') {
        return NextResponse.json({
          success: true,
          message: '주간 계획 행이 이미 삭제되었습니다.',
        });
      }
      
      // 다른 Prisma 에러는 다시 throw
      throw deleteError;
    }

    return NextResponse.json({
      success: true,
      message: '주간 계획 행이 삭제되었습니다.',
    });

  } catch (error: any) {
    console.error('주간 계획 행 삭제 오류:', error);
    
    // 에러 타입에 따른 구체적인 메시지 제공
    let errorMessage = '주간 계획 행 삭제에 실패했습니다.';
    
    if (error.code === 'P2025') {
      // 이미 처리된 경우지만, 혹시 모를 상황
      return NextResponse.json({
        success: true,
        message: '주간 계획 행이 이미 삭제되었습니다.',
      });
    }
    
    if (error.code === 'P2003') {
      errorMessage = '관련된 데이터가 있어 삭제할 수 없습니다.';
    }
    
    console.error('DELETE 에러 상세:', {
      code: error.code,
      meta: error.meta,
      message: error.message,
      id
    });
    
    return NextResponse.json(
      { success: false, message: errorMessage },
      { status: 500 }
    );
  }
}