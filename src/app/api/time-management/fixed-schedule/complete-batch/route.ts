import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type {
  FixedScheduleSettings,
  WeeklyTimeTable,
  TimeScheduleRow
} from '@/types/time-management';

// 통합 고정 시간표 배치 작업 요청 인터페이스
export interface FixedScheduleCompleteBatchOperationRequest {
  sessionId: string;
  fixedScheduleSettings: {
    scheduleName: string;
    startDate: string;
    endDate: string;
  };
  weeklyTimeTable: {
    timeSlots: TimeScheduleRow[];
  };
}

// 통합 고정 시간표 배치 작업 응답 인터페이스
export interface FixedScheduleCompleteBatchOperationResponse {
  success: boolean;
  results: {
    fixedScheduleSettings: FixedScheduleSettings | null;
    weeklyTimeTable: WeeklyTimeTable | null;
    errors: Array<{
      component: 'fixedScheduleSettings' | 'weeklyTimeTable';
      error: string;
    }>;
  };
  message?: string;
}

/**
 * POST /api/time-management/fixed-schedule/complete-batch
 * 고정 시간표 통합 배치 처리 - 설정과 시간표를 한 번에 완전히 처리
 * (완료하기 버튼용 - StudySubject batch 패턴 + 추가 최적화)
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<FixedScheduleCompleteBatchOperationResponse>> {
  try {
    // 1. 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        {
          success: false,
          results: {
            fixedScheduleSettings: null,
            weeklyTimeTable: null,
            errors: []
          },
          message: '인증이 필요합니다.'
        },
        { status: 401 }
      );
    }

    // 2. 요청 데이터 파싱
    const body: FixedScheduleCompleteBatchOperationRequest = await request.json();
    const { sessionId, fixedScheduleSettings, weeklyTimeTable } = body;

    // 3. 입력 검증
    if (!sessionId) {
      return NextResponse.json(
        {
          success: false,
          results: {
            fixedScheduleSettings: null,
            weeklyTimeTable: null,
            errors: []
          },
          message: '세션 ID가 필요합니다.'
        },
        { status: 400 }
      );
    }

    if (!fixedScheduleSettings.scheduleName || !fixedScheduleSettings.startDate || !fixedScheduleSettings.endDate) {
      return NextResponse.json(
        {
          success: false,
          results: {
            fixedScheduleSettings: null,
            weeklyTimeTable: null,
            errors: []
          },
          message: '스케줄 이름, 시작일, 종료일이 필요합니다.'
        },
        { status: 400 }
      );
    }

    // 4. 통합 트랜잭션으로 모든 작업을 일괄 처리
    const results = await prisma.$transaction(async (tx) => {
      const batchResults: FixedScheduleCompleteBatchOperationResponse['results'] = {
        fixedScheduleSettings: null,
        weeklyTimeTable: null,
        errors: []
      };

      const userId = authResult.user!.id;

      try {
        console.log('[Fixed Schedule Complete Batch] 트랜잭션 시작');

        // STEP 1: WeeklySchedule (고정 시간표 설정) 처리
        const existingSchedule = await tx.weeklySchedule.findFirst({
          where: {
            userId: userId,
            sessionId: sessionId,
          },
        });

        let savedWeeklySchedule;
        if (existingSchedule) {
          // 기존 TimeSlot 삭제
          await tx.timeSlot.deleteMany({
            where: { weeklyScheduleId: existingSchedule.id },
          });

          // WeeklySchedule 업데이트
          savedWeeklySchedule = await tx.weeklySchedule.update({
            where: { id: existingSchedule.id },
            data: {
              name: fixedScheduleSettings.scheduleName.trim(),
              startDate: new Date(fixedScheduleSettings.startDate),
              endDate: new Date(fixedScheduleSettings.endDate),
            },
          });
        } else {
          // 새 WeeklySchedule 생성
          savedWeeklySchedule = await tx.weeklySchedule.create({
            data: {
              userId: userId,
              sessionId: sessionId,
              name: fixedScheduleSettings.scheduleName.trim(),
              startDate: new Date(fixedScheduleSettings.startDate),
              endDate: new Date(fixedScheduleSettings.endDate),
            },
          });
        }

        // FixedScheduleSettings 인터페이스 형태로 변환
        batchResults.fixedScheduleSettings = {
          id: savedWeeklySchedule.id,
          scheduleName: savedWeeklySchedule.name,
          startDate: savedWeeklySchedule.startDate.toISOString().split('T')[0],
          endDate: savedWeeklySchedule.endDate.toISOString().split('T')[0],
          sessionId: savedWeeklySchedule.sessionId || '',
          createdAt: savedWeeklySchedule.createdAt,
          updatedAt: savedWeeklySchedule.updatedAt,
        };

        console.log('[Fixed Schedule Complete Batch] WeeklySchedule 처리 완료');

        // STEP 2: TimeSlot과 WeeklyPlanRow (주간 시간표) 처리
        const timeSlotCreateData: any[] = [];
        const weeklyPlanRowCreateData: any[] = [];

        // 기존 WeeklyPlanRow 삭제 (고정 시간표 관련만)
        await tx.weeklyPlanRow.deleteMany({
          where: {
            userId: userId,
            sessionId: sessionId,
            OR: [
              { weekLabel: { startsWith: 'FIX_' } },
              { weekLabel: 'NET_TIME' }
            ]
          }
        });

        // TimeSlot과 WeeklyPlanRow 데이터 준비
        for (const slot of weeklyTimeTable.timeSlots) {
          const timeSlotRow = slot as TimeScheduleRow;

          // TimeSlot 데이터 준비 (활동이 있는 요일만)
          const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
          const dayMapping = {
            monday: 'MONDAY',
            tuesday: 'TUESDAY',
            wednesday: 'WEDNESDAY',
            thursday: 'THURSDAY',
            friday: 'FRIDAY',
            saturday: 'SATURDAY',
            sunday: 'SUNDAY'
          };

          days.forEach(day => {
            const activity = timeSlotRow[day as keyof TimeScheduleRow] as string;
            if (activity && activity.trim() && typeof activity === 'string') {
              const [startTime, endTime] = timeSlotRow.timeSlot.split('-');
              timeSlotCreateData.push({
                weeklyScheduleId: savedWeeklySchedule.id,
                day: dayMapping[day as keyof typeof dayMapping],
                startTime: startTime?.trim() || '',
                endTime: endTime?.trim() || '',
                activity: activity.trim(),
              });
            }
          });

          // WeeklyPlanRow 데이터 준비 (체크박스 상태 + 순공시간)
          if (timeSlotRow.timeSlot) {
            if (!timeSlotRow.isFixed) {
              // 일반 시간 슬롯의 체크박스 상태
              const timeSlotParts = timeSlotRow.timeSlot.split('-');
              if (timeSlotParts.length === 2) {
                const startParts = timeSlotParts[0]?.split(':');
                const endParts = timeSlotParts[1]?.split(':');

                if (startParts && startParts.length === 2 && endParts && endParts.length === 2) {
                  const weekLabel = `FIX_${startParts[0]}_${startParts[1]}_${endParts[0]}_${endParts[1]}`;

                  weeklyPlanRowCreateData.push({
                    userId,
                    sessionId: sessionId,
                    weekLabel: weekLabel,
                    startDate: new Date(fixedScheduleSettings.startDate),
                    endDate: new Date(fixedScheduleSettings.endDate),
                    monday: timeSlotRow.mondayChecked ? 'CHECKED' : 'UNCHECKED',
                    tuesday: timeSlotRow.tuesdayChecked ? 'CHECKED' : 'UNCHECKED',
                    wednesday: timeSlotRow.wednesdayChecked ? 'CHECKED' : 'UNCHECKED',
                    thursday: timeSlotRow.thursdayChecked ? 'CHECKED' : 'UNCHECKED',
                    friday: timeSlotRow.fridayChecked ? 'CHECKED' : 'UNCHECKED',
                    saturday: timeSlotRow.saturdayChecked ? 'CHECKED' : 'UNCHECKED',
                    sunday: timeSlotRow.sundayChecked ? 'CHECKED' : 'UNCHECKED',
                  });
                }
              }
            } else if (timeSlotRow.id === 'net-time') {
              // 순공시간 행
              weeklyPlanRowCreateData.push({
                userId,
                sessionId: sessionId,
                weekLabel: 'NET_TIME',
                startDate: new Date(fixedScheduleSettings.startDate),
                endDate: new Date(fixedScheduleSettings.endDate),
                monday: String(timeSlotRow.monday || 0),
                tuesday: String(timeSlotRow.tuesday || 0),
                wednesday: String(timeSlotRow.wednesday || 0),
                thursday: String(timeSlotRow.thursday || 0),
                friday: String(timeSlotRow.friday || 0),
                saturday: String(timeSlotRow.saturday || 0),
                sunday: String(timeSlotRow.sunday || 0),
              });
            }
          }
        }

        // STEP 3: 데이터베이스에 저장
        if (timeSlotCreateData.length > 0) {
          await tx.timeSlot.createMany({
            data: timeSlotCreateData,
          });
        }

        if (weeklyPlanRowCreateData.length > 0) {
          await tx.weeklyPlanRow.createMany({
            data: weeklyPlanRowCreateData,
          });
        }

        // WeeklyTimeTable 인터페이스 형태로 변환
        batchResults.weeklyTimeTable = {
          id: `weekly-time-table-${savedWeeklySchedule.id}`,
          scheduleSettingsId: savedWeeklySchedule.id,
          timeSlots: weeklyTimeTable.timeSlots,
          sessionId: sessionId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        console.log('[Fixed Schedule Complete Batch] 트랜잭션 완료');

      } catch (error) {
        console.error('Fixed Schedule Complete Batch 처리 중 오류:', error);
        batchResults.errors.push({
          component: 'fixedScheduleSettings',
          error: error instanceof Error ? error.message : '알 수 없는 오류',
        });
      }

      return batchResults;
    });

    // 5. 응답 반환
    return NextResponse.json({
      success: true,
      results,
      message: '고정 시간표가 성공적으로 완료되었습니다.'
    });

  } catch (error) {
    console.error('Fixed Schedule Complete Batch 처리 중 오류:', error);
    return NextResponse.json(
      {
        success: false,
        results: {
          fixedScheduleSettings: null,
          weeklyTimeTable: null,
          errors: []
        },
        message: '서버 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}