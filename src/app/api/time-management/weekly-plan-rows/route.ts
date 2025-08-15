import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/weekly-plan-rows - 주간 계획 행 목록 조회
export async function GET(request: NextRequest) {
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

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    // WHERE 조건 구성 - sessionId가 있으면 해당 세션의 데이터만, 없으면 sessionId가 null인 데이터
    const whereClause: any = { userId };
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      // sessionId가 제공되지 않으면 sessionId가 null인 데이터만 (기존 데이터)
      whereClause.sessionId = null;
    }

    const weeklyPlanRows = await prisma.weeklyPlanRow.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: weeklyPlanRows,
    });

  } catch (error) {
    console.error('주간 계획 행 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '주간 계획을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/weekly-plan-rows - 새 주간 계획 행 추가
export async function POST(request: NextRequest) {
  try {
    console.log('WeeklyPlanRow POST 요청 시작');
    
    const authResult = await verifyTokenFromRequest(request);
    
    // 개발 환경에서 인증 실패시 기본 사용자 ID 사용
    let userId = authResult.user?.id;
    if (!authResult.success || !authResult.user) {
      if (process.env.NODE_ENV === 'development') {
        console.log('개발 환경: 인증 실패시 기본 사용자 ID 사용');
        userId = 'd0ca4d04-96ea-4bf4-86ae-ac54eb356580'; // 기존 DB에 있는 사용자 ID
      } else {
        console.log('인증 실패:', authResult);
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
    }

    const body = await request.json();
    console.log('요청 바디:', body);
    
    // 필수 필드 검증
    if (!body.weekLabel) {
      console.log('weekLabel 누락');
      return NextResponse.json(
        { success: false, message: '주차명은 필수입니다.' },
        { status: 400 }
      );
    }

    console.log('Prisma 생성 시도 - 데이터:', {
      userId,
      weekLabel: body.weekLabel,
      startDate: body.startDate ? new Date(body.startDate) : null,
      endDate: body.endDate ? new Date(body.endDate) : null,
      monday: body.monday || '',
      tuesday: body.tuesday || '',
      wednesday: body.wednesday || '',
      thursday: body.thursday || '',
      friday: body.friday || '',
      saturday: body.saturday || '',
      sunday: body.sunday || '',
    });

    const weeklyPlanRow = await prisma.weeklyPlanRow.create({
      data: {
        userId,
        sessionId: body.sessionId || null,
        weekLabel: body.weekLabel,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        monday: body.monday || '',
        tuesday: body.tuesday || '',
        wednesday: body.wednesday || '',
        thursday: body.thursday || '',
        friday: body.friday || '',
        saturday: body.saturday || '',
        sunday: body.sunday || '',
        mondayCompleted: body.mondayCompleted || false,
        tuesdayCompleted: body.tuesdayCompleted || false,
        wednesdayCompleted: body.wednesdayCompleted || false,
        thursdayCompleted: body.thursdayCompleted || false,
        fridayCompleted: body.fridayCompleted || false,
        saturdayCompleted: body.saturdayCompleted || false,
        sundayCompleted: body.sundayCompleted || false,
      },
    });
    
    console.log('WeeklyPlanRow 생성 성공:', weeklyPlanRow.id);

    return NextResponse.json({
      success: true,
      data: weeklyPlanRow,
      message: '주간 계획 행이 추가되었습니다.',
    });

  } catch (error) {
    console.error('주간 계획 행 추가 오류 상세:', {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    
    return NextResponse.json(
      { 
        success: false, 
        message: '주간 계획 행 추가에 실패했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}