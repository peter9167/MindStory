import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { TimetableSchedule } from '@/types/time-management/school-timetable.types';

/**
 * GET /api/time-management/school-timetable
 * 학교 시간표 조회
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // userId + sessionId로 활성화된 시간표 조회
    const schoolTimetable = await prisma.schoolTimetable.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId,
        isActive: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 데이터가 없으면 null 반환 (에러 아님)
    if (!schoolTimetable) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

    return NextResponse.json({
      success: true,
      data: schoolTimetable,
    });
  } catch (error) {
    console.error('학교 시간표 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/school-timetable
 * 학교 시간표 저장 (Upsert)
 */
export async function PUT(request: NextRequest): Promise<NextResponse> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { sessionId, data } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!data || typeof data !== 'object') {
      return NextResponse.json(
        { success: false, message: 'data가 필요합니다.' },
        { status: 400 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능)

    // 기존 활성화된 시간표 찾기
    const existing = await prisma.schoolTimetable.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId,
        isActive: true,
      },
    });

    let savedTimetable;

    if (existing) {
      // 기존 시간표 업데이트
      savedTimetable = await prisma.schoolTimetable.update({
        where: { id: existing.id },
        data: {
          periodsPerDay: data.periodsPerDay || 7,
          schedule: data.schedule as TimetableSchedule,
        },
      });
    } else {
      // 새 시간표 생성
      savedTimetable = await prisma.schoolTimetable.create({
        data: {
          id: data.id, // 클라이언트 UUID 사용
          userId: authResult.user.id,
          sessionId,
          periodsPerDay: data.periodsPerDay || 7,
          schedule: data.schedule as TimetableSchedule,
          isActive: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      data: savedTimetable,
    });
  } catch (error) {
    console.error('학교 시간표 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/time-management/school-timetable
 * 학교 시간표 삭제
 */
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 존재 여부 확인
    const existing = await prisma.schoolTimetable.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId,
        isActive: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: '삭제할 시간표가 없습니다.' },
        { status: 404 }
      );
    }

    // 삭제 (또는 비활성화)
    await prisma.schoolTimetable.delete({
      where: {
        id: existing.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: '삭제되었습니다.',
    });
  } catch (error) {
    console.error('학교 시간표 삭제 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
