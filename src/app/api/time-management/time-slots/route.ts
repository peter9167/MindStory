import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import dayjs from '@/utils/dayjs';

/**
 * GET /api/time-management/time-slots?sessionId={sessionId}&startDate={YYYY-MM-DD}&endDate={YYYY-MM-DD}
 * 세션별 시간슬롯 조회 (날짜 범위 필터링 지원)
 */
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 날짜 범위 필터링 조건 생성
    let dateFilter: any = {};
    if (startDateStr && endDateStr) {
      // KST(한국 시간) 기준으로 날짜 범위 생성
      // 예: "2025-10-27" → KST 2025-10-27 00:00:00 ~ 23:59:59
      //                  → UTC 2025-10-26 15:00:00 ~ 2025-10-27 14:59:59
      const startDate = dayjs.tz(startDateStr, 'Asia/Seoul').startOf('day').toDate();
      const endDate = dayjs.tz(endDateStr, 'Asia/Seoul').endOf('day').toDate();

      console.log('🔍 [time-slots GET] 날짜 필터 조건 (KST 기준):', {
        startDateStr,
        endDateStr,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        kstStart: dayjs(startDate).tz('Asia/Seoul').format('YYYY-MM-DD HH:mm:ss'),
        kstEnd: dayjs(endDate).tz('Asia/Seoul').format('YYYY-MM-DD HH:mm:ss')
      });

      dateFilter = {
        AND: [
          { startDateTime: { lte: endDate } },     // TimeSlot이 범위 종료 전에 시작
          { endDateTime: { gte: startDate } }      // TimeSlot이 범위 시작 후에 종료
        ]
      };
    }

    // sessionId로 FixedScheduleSettings를 먼저 찾고, 해당 스케줄의 TimeSlot들 조회
    const fixedScheduleSettings = await prisma.fixedScheduleSettings.findFirst({
      where: {
        sessionId,
        userId: authResult.user.id
      },
      include: {
        timeSlots: {
          where: dateFilter,
          include: {
            fixedScheduleSettings: {
              select: {
                startDate: true,
                endDate: true,
                name: true
              }
            }
          },
          orderBy: {
            startDateTime: 'asc'
          }
        }
      }
    });

    if (!fixedScheduleSettings) {
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    // TimeSlot 데이터를 그대로 반환 (DB 스키마와 일치)
    console.log('📤 [time-slots GET] 조회된 TimeSlot 개수:', fixedScheduleSettings.timeSlots.length);
    if (fixedScheduleSettings.timeSlots.length > 0) {
      console.log('📤 [time-slots GET] 첫 번째 TimeSlot:', {
        id: fixedScheduleSettings.timeSlots[0].id,
        activity: fixedScheduleSettings.timeSlots[0].activity,
        startDateTime: fixedScheduleSettings.timeSlots[0].startDateTime,
        endDateTime: fixedScheduleSettings.timeSlots[0].endDateTime
      });
    }

    return NextResponse.json({
      success: true,
      data: fixedScheduleSettings.timeSlots
    });

  } catch (error) {
    console.error('TimeSlot 조회 오류:', error);
    return NextResponse.json(
      {
        success: false,
        message: '시간슬롯 조회 중 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/time-slots
 * 시간 슬롯 저장 (Auto-save용)
 * Upsert 패턴: 클라이언트 UUID 사용
 */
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
    const { sessionId, data } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'data는 배열이어야 합니다.' },
        { status: 400 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - 완료 버튼에서만 검증)

    // sessionId로 fixedScheduleId 찾기
    const fixedSchedule = await prisma.fixedScheduleSettings.findFirst({
      where: {
        sessionId,
        userId: authResult.user.id
      }
    });

    if (!fixedSchedule) {
      // 빈 배열이면 에러 대신 조용히 성공 반환
      if (data.length === 0) {
        return NextResponse.json({
          success: true,
          message: '저장할 데이터가 없습니다.',
          count: 0
        });
      }

      // 실제 데이터가 있는데 settings가 없으면 에러
      return NextResponse.json(
        { success: false, message: '고정 스케줄 설정을 먼저 생성해주세요.' },
        { status: 400 }
      );
    }

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    const validatedData = Array.isArray(data) ? data : [];

    // 트랜잭션으로 Upsert 처리
    await prisma.$transaction(async (tx) => {
      if (validatedData.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
        const clientIds = validatedData.map((item: any) => item.id);
        await tx.timeSlot.deleteMany({
          where: {
            fixedScheduleId: fixedSchedule.id,
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          validatedData.map((item: any) =>
            tx.timeSlot.upsert({
              where: { id: item.id },
              update: {
                startDateTime: new Date(item.startDateTime),
                endDateTime: new Date(item.endDateTime),
                activity: item.activity?.trim() || '',
                isFixed: item.isFixed ?? false,
                isNetStudy: item.isNetStudy ?? false,
                studyHours: item.studyHours || 0,
                netStudyTimeId: item.netStudyTimeId || null
              },
              create: {
                id: item.id,  // 클라이언트 UUID 사용
                fixedScheduleId: fixedSchedule.id,
                startDateTime: new Date(item.startDateTime),
                endDateTime: new Date(item.endDateTime),
                activity: item.activity?.trim() || '',
                isFixed: item.isFixed ?? false,
                isNetStudy: item.isNetStudy ?? false,
                studyHours: item.studyHours || 0,
                netStudyTimeId: item.netStudyTimeId || null
              }
            })
          )
        );
      }
      // 빈 배열일 때는 아무것도 하지 않음 (삭제하지 않음)
      // 명시적인 삭제는 사용자가 DELETE 버튼을 클릭했을 때만 실행됨
    });

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('시간 슬롯 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}