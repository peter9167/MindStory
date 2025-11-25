import { requireSessionAccess } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import type {
  BatchOperationError,
  WeeklyTimeTableBatchOperationRequest,
  WeeklyTimeTableBatchOperationResponse
} from '@/types/time-management';
import { DayOfWeek } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

// 시간 계산 함수
function calculateTimeSlotDuration(startTime: string, endTime: string): number {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);

  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;

  return endMinutes - startMinutes;
}

// 검증 함수들
function validateTimeSlot(startTime: unknown, endTime: unknown): { isValid: boolean; error?: string } {
  if (!startTime || typeof startTime !== 'string' || startTime.trim() === '') {
    return { isValid: false, error: '시작 시간은 필수입니다.' };
  }
  if (!endTime || typeof endTime !== 'string' || endTime.trim() === '') {
    return { isValid: false, error: '종료 시간은 필수입니다.' };
  }

  // 시간 형식 검증 (HH:MM)
  const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  if (!timePattern.test(startTime.trim())) {
    return { isValid: false, error: '올바른 시작 시간 형식이 아닙니다. (예: 09:00)' };
  }
  if (!timePattern.test(endTime.trim())) {
    return { isValid: false, error: '올바른 종료 시간 형식이 아닙니다. (예: 10:00)' };
  }

  return { isValid: true };
}

function validateDay(day: unknown): { isValid: boolean; error?: string } {
  if (!day || typeof day !== 'string') {
    return { isValid: false, error: '요일은 필수입니다.' };
  }

  const validDays = Object.values(DayOfWeek);
  if (!validDays.includes(day as DayOfWeek)) {
    return { isValid: false, error: '올바른 요일이 아닙니다.' };
  }

  return { isValid: true };
}

/**
 * POST /api/time-management/weekly-time-table/batch
 * 주간 시간표 배치 처리 - TimeSlot 모델 사용
 * 단순화된 TimeSlot 구조로 isFixed(Boolean) + studyHours 직접 관리
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<WeeklyTimeTableBatchOperationResponse>> {
  try {
    // 1. 요청 데이터 파싱
    const body: WeeklyTimeTableBatchOperationRequest = await request.json();
    const { sessionId, operations} = body;

    // 2. 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) {
      return NextResponse.json(
        {
          success: false,
          results: { created: [], updated: [], deleted: [], errors: [] }
        },
        { status: 401 }
      );
    }

    // 3. Prisma 트랜잭션으로 배치 처리
    const results = await prisma.$transaction(async (tx: any) => {
      const stats = {
        createdCount: 0,
        updatedCount: 0,
        deletedCount: 0,
        errors: [] as BatchOperationError[]
      };

      const userId = authResult.targetUserId!;

      // DELETE 작업 먼저 처리 - TimeSlot 모델 사용
      if (operations.delete && operations.delete.length > 0) {
        try {
          const deleteResult = await (tx as any).timeSlot.deleteMany({
            where: {
              id: { in: operations.delete },
              fixedScheduleSettings: { userId } // 보안: 자신의 데이터만 삭제 가능
            }
          });

          // 성공적으로 삭제된 개수 기록
          stats.deletedCount = deleteResult.count;

          // 삭제된 개수가 요청된 개수와 다르면 일부 실패한 것으로 처리
          if (deleteResult.count !== operations.delete.length) {
            console.warn(`삭제 요청: ${operations.delete.length}개, 실제 삭제: ${deleteResult.count}개`);
          }
        } catch (error) {
          console.error('벌크 삭제 실패:', error);
        }
      }

      // CREATE 작업 처리 - TimeSlot 모델 사용
      if (operations.create && operations.create.length > 0) {
        console.log("\n\n\n\n hello world \n\n\n\n\n")
        for (const [index, createData] of operations.create.entries()) {
          try {
            // 시간 검증
            const timeSlotValidation = validateTimeSlot(createData.startTime, createData.endTime);
            if (!timeSlotValidation.isValid) {
              stats.errors.push({
                operation: 'create',
                index,
                error: timeSlotValidation.error!
              });
              continue;
            }

            // 요일 검증
            const dayValidation = validateDay(createData.day);
            if (!dayValidation.isValid) {
              stats.errors.push({
                operation: 'create',
                index,
                error: dayValidation.error!
              });
              continue;
            }

            // TimeSlot 테이블에 생성
            await (tx as any).timeSlot.create({
              data: {
                fixedScheduleId: createData.fixedScheduleId,
                day: createData.day as DayOfWeek,
                startTime: createData.startTime?.toString()?.trim() || '',
                endTime: createData.endTime?.toString()?.trim() || '',
                activity: createData.activity || '',
                isFixed: createData.isFixed || false,
                studyHours: createData.studyHours || null
              },
            });

            stats.createdCount++;
          } catch (error) {
            console.error(`생성 실패 (Index: ${index}):`, error);
            stats.errors.push({
              operation: 'create',
              index,
              error: error instanceof Error ? error.message : '생성에 실패했습니다.'
            });
          }
        }
      }

      // UPDATE 작업 처리 - TimeSlot 모델 사용
      if (operations.update && operations.update.length > 0) {
        for (const { id, data: updateData } of operations.update) {
          try {
            // 시간 검증 (필드가 정의된 경우만)
            if ((updateData.startTime !== undefined || updateData.endTime !== undefined)) {
              const timeSlotValidation = validateTimeSlot(
                updateData.startTime,
                updateData.endTime
              );
              if (!timeSlotValidation.isValid) {
                stats.errors.push({
                  operation: 'update',
                  id,
                  error: timeSlotValidation.error!
                });
                continue;
              }
            }

            // 요일 검증 (필드가 정의된 경우만)
            if (updateData.day !== undefined) {
              const dayValidation = validateDay(updateData.day);
              if (!dayValidation.isValid) {
                stats.errors.push({
                  operation: 'update',
                  id,
                  error: dayValidation.error!
                });
                continue;
              }
            }

            // 업데이트할 데이터 준비 (undefined 필드는 제외)
            const updateFields: Record<string, unknown> = {};

            // 기본 필드들
            if (updateData.startTime !== undefined) {
              updateFields.startTime = typeof updateData.startTime === 'string' ? updateData.startTime.trim() : updateData.startTime;
            }
            if (updateData.endTime !== undefined) {
              updateFields.endTime = typeof updateData.endTime === 'string' ? updateData.endTime.trim() : updateData.endTime;
            }
            if (updateData.day !== undefined) updateFields.day = updateData.day;
            if (updateData.activity !== undefined) updateFields.activity = updateData.activity;
            if (updateData.isFixed !== undefined) updateFields.isFixed = updateData.isFixed;
            if (updateData.studyHours !== undefined) updateFields.studyHours = updateData.studyHours;

            await (tx as any).timeSlot.update({
              where: {
                id,
                fixedScheduleSettings: { userId } // 보안: 자신의 데이터만 수정 가능
              },
              data: updateFields,
            });

            stats.updatedCount++;
          } catch (error) {
            console.error(`수정 실패 (ID: ${id}):`, error);
            stats.errors.push({
              operation: 'update',
              id,
              error: error instanceof Error ? error.message : '수정에 실패했습니다.'
            });
          }
        }
      }

      // DailyTimeSummary 자동 계산 및 업데이트 (개선된 로직)
    if (sessionId) {
      // 1. 변경이 발생한 모든 fixedScheduleId를 중복 없이 수집
      const affectedScheduleIds = Array.from(new Set([
        ...(operations.create?.map(item => item.fixedScheduleId) || []),
        // update 작업의 경우, 해당 fixedScheduleId를 body에서 가져옴
        ...(operations.update?.length ? [body.fixedScheduleId] : []) 
      ])).filter(Boolean) as string[];

      // 2. 각 주간 시간표에 대해 요일별 통계를 재계산
      for (const fixedScheduleId of affectedScheduleIds) {
        try {
          // 3. 필요한 데이터를 한 번에 조회 (해당 주의 모든 TimeSlot과 기존 Summary)
          const [timeSlots, existingSummaries] = await Promise.all([
            tx.timeSlot.findMany({
              where: { fixedScheduleId }
            }),
            tx.dailyTimeSummary.findMany({
              where: { fixedScheduleId }
            })
          ]);

          // 4. 요일별 통계를 집계할 객체 초기화 (기존 순공 시간은 보존)
          const summaryData: { [key in DayOfWeek]?: { fixedTimeMinutes: number; availableTimeMinutes: number; netStudyTimeMinutes: number } } = {};
          
          // DayOfWeek enum의 모든 값으로 초기화
          for (const day of Object.values(DayOfWeek)) {
            const existingSummary = existingSummaries.find(s => s.day === day);
            summaryData[day] = {
              fixedTimeMinutes: 0,
              availableTimeMinutes: 0,
              netStudyTimeMinutes: existingSummary?.netStudyTimeMinutes || 0 // 기존 순공 시간 보존
            };
          }

          // 5. 모든 TimeSlot을 순회하며 시간 집계
          for (const slot of timeSlots) {
            const summary = summaryData[slot.day]!; // 위에서 초기화했으므로 ! 사용 가능
            const duration = calculateTimeSlotDuration(slot.startTime, slot.endTime);

            if (slot.isFixed) {
              summary.fixedTimeMinutes += duration;
            } else {
              summary.availableTimeMinutes += duration;
            }
          }
          
          // 6. 고정시간/가용시간만 업데이트 (순공시간은 보존)
          for (const day of Object.values(DayOfWeek)) {
            const data = summaryData[day]!;
            await tx.dailyTimeSummary.upsert({
              where: {
                fixedScheduleId_day: { fixedScheduleId, day }
              },
              update: {
                fixedTimeMinutes: data.fixedTimeMinutes,
                availableTimeMinutes: data.availableTimeMinutes
                // netStudyTimeMinutes는 업데이트하지 않음 (기존값 보존)
              },
              create: {
                fixedScheduleId,
                day,
                fixedTimeMinutes: data.fixedTimeMinutes,
                availableTimeMinutes: data.availableTimeMinutes,
                netStudyTimeMinutes: 0 // 새로 생성시에만 0으로 초기화
              }
            });
          }

        } catch (error) {
          console.error(`DailyTimeSummary 계산 실패 (ID: ${fixedScheduleId}):`, error);
          // 에러가 발생해도 전체 트랜잭션을 중단시키지 않고 다음으로 넘어감
        }
      }
    }

      return stats;
    });

    // 4. 응답 반환
    return NextResponse.json({
      success: true,
      message: `${results.createdCount}개 생성, ${results.updatedCount}개 수정, ${results.deletedCount}개 삭제 완료. DailyTimeSummary 자동 업데이트됨.`,
      stats: {
        created: results.createdCount,
        updated: results.updatedCount,
        deleted: results.deletedCount,
        errors: results.errors.length
      },
      errors: results.errors
    });

  } catch (error) {
    console.error('TimeSlot 배치 처리 중 오류:', error);
    return NextResponse.json(
      {
        success: false,
        message: '배치 처리 중 오류가 발생했습니다.',
        stats: { created: 0, updated: 0, deleted: 0, errors: 0 },
        errors: []
      },
      { status: 500 }
    );
  }
}