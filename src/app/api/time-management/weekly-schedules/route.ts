import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { WeeklyScheduleListResponse } from '@/types/time-management';

// GET /api/time-management/weekly-schedules - 주간 일정표 목록 조회
export async function GET(request: NextRequest): Promise<NextResponse<WeeklyScheduleListResponse>> {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const includeInactive = url.searchParams.get('includeInactive') === 'true';
    const sessionId = url.searchParams.get('sessionId');

    const whereClause: any = { userId: authResult.user.id };
    
    // 세션별 필터링 추가
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      // sessionId가 제공되지 않으면 sessionId가 null인 데이터만 (기존 데이터)
      whereClause.sessionId = null;
    }

    const weeklySchedules = await prisma.weeklySchedule.findMany({
      where: whereClause,
      include: {
        timeSlots: {
          orderBy: [
            { day: 'asc' },
            { startTime: 'asc' }
          ]
        }
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: weeklySchedules,
    });

  } catch (error) {
    console.error('주간 일정표 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/weekly-schedules - 새 주간 일정표 추가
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
    const { name, startDate, endDate, timeSlots = [], sessionId } = body;

    // 입력 검증
    if (!name || !startDate || !endDate) {
      return NextResponse.json(
        { success: false, message: '일정표 이름, 시작일, 종료일을 모두 입력해주세요.' },
        { status: 400 }
      );
    }

    // 날짜 유효성 검증
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start >= end) {
      return NextResponse.json(
        { success: false, message: '종료일은 시작일보다 뒤여야 합니다.' },
        { status: 400 }
      );
    }

    // 시간 슬롯 검증
    if (timeSlots.length > 0) {
      for (const slot of timeSlots) {
        if (!slot.day || !slot.startTime || !slot.endTime || !slot.activity) {
          return NextResponse.json(
            { success: false, message: '시간 슬롯의 모든 필수 정보를 입력해주세요.' },
            { status: 400 }
          );
        }

        // 시간 형식 검증 (HH:MM)
        const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRegex.test(slot.startTime) || !timeRegex.test(slot.endTime)) {
          return NextResponse.json(
            { success: false, message: '시간 형식은 HH:MM 형태여야 합니다.' },
            { status: 400 }
          );
        }

        // 시작 시간이 종료 시간보다 앞서야 함
        if (slot.startTime >= slot.endTime) {
          return NextResponse.json(
            { success: false, message: '종료 시간은 시작 시간보다 뒤여야 합니다.' },
            { status: 400 }
          );
        }
      }
    }

    // 트랜잭션으로 주간 일정표와 시간 슬롯을 함께 생성
    const weeklySchedule = await prisma.$transaction(async (prisma) => {
      // 기존 스케줄이 있다면 삭제 (같은 세션 내에서만)
      const deleteWhereClause: any = {
        userId: authResult.user!.id,
      };
      if (sessionId) {
        deleteWhereClause.sessionId = sessionId;
      }
      
      await prisma.weeklySchedule.deleteMany({
        where: deleteWhereClause,
      });

      // 새 주간 일정표 생성
      const schedule = await prisma.weeklySchedule.create({
        data: {
          userId: authResult.user!.id,
          sessionId: sessionId || null,
          name: name.trim(),
          startDate: start,
          endDate: end,
        },
      });

      // 시간 슬롯들 추가
      if (timeSlots.length > 0) {
        await prisma.timeSlot.createMany({
          data: timeSlots.map((slot: any) => ({
            weeklyScheduleId: schedule.id,
            day: slot.day,
            startTime: slot.startTime,
            endTime: slot.endTime,
            activity: slot.activity.trim(),
          })),
        });
      }

      // 생성된 일정표를 시간 슬롯과 함께 반환
      return prisma.weeklySchedule.findUnique({
        where: { id: schedule.id },
        include: {
          timeSlots: {
            orderBy: [
              { day: 'asc' },
              { startTime: 'asc' }
            ]
          }
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: weeklySchedule,
      message: '주간 일정표가 성공적으로 생성되었습니다.',
    });

  } catch (error) {
    console.error('주간 일정표 생성 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// PUT /api/time-management/weekly-schedules - 주간 일정표 업데이트 (upsert 방식)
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
    const { name, startDate, endDate, timeSlots = [], sessionId } = body;

    // 입력 검증
    if (!name || !startDate || !endDate) {
      return NextResponse.json(
        { success: false, message: '일정표 이름, 시작일, 종료일을 모두 입력해주세요.' },
        { status: 400 }
      );
    }

    // 날짜 유효성 검증
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      return NextResponse.json(
        { success: false, message: '종료일은 시작일보다 뒤여야 합니다.' },
        { status: 400 }
      );
    }

    // 시간 슬롯 검증
    if (timeSlots.length > 0) {
      for (const slot of timeSlots) {
        if (!slot.day || !slot.startTime || !slot.endTime || !slot.activity) {
          return NextResponse.json(
            { success: false, message: '시간 슬롯의 모든 필수 정보를 입력해주세요.' },
            { status: 400 }
          );
        }

        // 시간 형식 검증 (HH:MM)
        const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRegex.test(slot.startTime) || !timeRegex.test(slot.endTime)) {
          return NextResponse.json(
            { success: false, message: '시간 형식은 HH:MM 형태여야 합니다.' },
            { status: 400 }
          );
        }

        // 시작 시간이 종료 시간보다 앞서야 함
        if (slot.startTime >= slot.endTime) {
          return NextResponse.json(
            { success: false, message: '종료 시간은 시작 시간보다 뒤여야 합니다.' },
            { status: 400 }
          );
        }
      }
    }

    // 트랜잭션으로 주간 일정표를 업데이트/생성 (upsert)
    const weeklySchedule = await prisma.$transaction(async (prisma) => {
      // 기존 스케줄 찾기
      const existingSchedule = await prisma.weeklySchedule.findFirst({
        where: {
          userId: authResult.user!.id,
          sessionId: sessionId || null,
        },
      });

      let schedule;
      if (existingSchedule) {
        // 기존 스케줄 업데이트
        schedule = await prisma.weeklySchedule.update({
          where: { id: existingSchedule.id },
          data: {
            name: name.trim(),
            startDate: start,
            endDate: end,
          },
        });

        // 기존 시간 슬롯들 삭제
        await prisma.timeSlot.deleteMany({
          where: { weeklyScheduleId: schedule.id },
        });
      } else {
        // 새 스케줄 생성
        schedule = await prisma.weeklySchedule.create({
          data: {
            userId: authResult.user!.id,
            sessionId: sessionId || null,
            name: name.trim(),
            startDate: start,
            endDate: end,
          },
        });
      }

      // 새 시간 슬롯들 추가
      if (timeSlots.length > 0) {
        await prisma.timeSlot.createMany({
          data: timeSlots.map((slot: any) => ({
            weeklyScheduleId: schedule.id,
            day: slot.day,
            startTime: slot.startTime,
            endTime: slot.endTime,
            activity: slot.activity.trim(),
          })),
        });
      }

      // 업데이트된 일정표를 시간 슬롯과 함께 반환
      return prisma.weeklySchedule.findUnique({
        where: { id: schedule.id },
        include: {
          timeSlots: {
            orderBy: [
              { day: 'asc' },
              { startTime: 'asc' }
            ]
          }
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: weeklySchedule,
      message: '주간 일정표가 성공적으로 업데이트되었습니다.',
    });

  } catch (error) {
    console.error('주간 일정표 업데이트 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}