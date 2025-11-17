import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { TimetableCell } from '@/types/time-management/school-timetable.types';

/**
 * GET /api/time-management/school-timetable
 * 학교 시간표 조회 (Cell-based)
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

    // userId + sessionId로 활성화된 시간표 조회 (cells 포함)
    const schoolTimetable = await prisma.schoolTimetable.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId,
        isActive: true,
      },
      include: {
        cells: {
          orderBy: [
            { dayOfWeek: 'asc' },
            { period: 'asc' }
          ]
        }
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
 * 학교 시간표 저장 (Cell-based Upsert - CLAUDE.md 표준)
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

    const userId = authResult.user.id;

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - CLAUDE.md 표준)

    const cells = (data.cells || []) as TimetableCell[];

    await prisma.$transaction(async (tx) => {
      // 1. 시간표 Upsert
      await tx.schoolTimetable.upsert({
        where: {
          id: data.id
        },
        update: {
          periodsPerDay: data.periodsPerDay || 7
        },
        create: {
          id: data.id,  // 클라이언트 UUID 보존
          userId,
          sessionId,
          periodsPerDay: data.periodsPerDay || 7,
          isActive: true
        }
      });

      // 2. 셀 Upsert (ID-based, 동시성 안전)
      if (cells.length > 0) {
        // 2-1. 클라이언트에 없는 기존 셀 삭제 (사용자가 삭제한 셀)
        const clientCellIds = cells.map(c => c.id);
        await tx.timetableCell.deleteMany({
          where: {
            timetableId: data.id,
            id: { notIn: clientCellIds }
          }
        });

        // 2-2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          cells.map(cell =>
            tx.timetableCell.upsert({
              where: { id: cell.id },
              update: {
                subject: cell.subject?.trim() || ''
              },
              create: {
                id: cell.id,  // 클라이언트 UUID 보존
                timetableId: data.id,
                userId,
                sessionId,
                dayOfWeek: cell.dayOfWeek,
                period: cell.period,
                subject: cell.subject?.trim() || ''
              }
            })
          )
        );
      } else {
        // 데이터가 없으면 모든 셀 삭제
        await tx.timetableCell.deleteMany({
          where: { timetableId: data.id }
        });
      }
    });

    // 저장 후 reload 불필요 (클라이언트 UUID 사용 - CLAUDE.md 표준)
    return NextResponse.json({
      success: true,
      message: '저장되었습니다.'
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

    // 삭제 (CASCADE로 cells도 자동 삭제)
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
