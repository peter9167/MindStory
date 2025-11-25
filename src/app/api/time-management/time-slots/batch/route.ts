import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import dayjs from '@/utils/dayjs';

/**
 * POST /api/time-management/time-slots/batch
 * 시간슬롯 배치 처리 - 연쇄 삭제 로직 포함
 */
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
    const { sessionId, operations } = body;

    if (!sessionId || !operations) {
      return NextResponse.json(
        { success: false, message: '필수 데이터가 누락되었습니다.' },
        { status: 400 }
      );
    }

    // WeeklySchedule 관계 데이터 가져오기
    const fixedSchedule = await prisma.fixedScheduleSettings.findFirst({
      where: {
        sessionId: sessionId,
        userId: authResult.user.id
      }
    });

    const result = await prisma.$transaction(async (tx) => {
      const results = {
        created: [] as any[],
        updated: [] as any[],
        deleted: [] as string[],
        errors: [] as any[]
      };

      // DELETE 작업 (연쇄 삭제 포함)
      if (operations.delete && operations.delete.length > 0) {
        try {
          if (!fixedSchedule) {
            throw new Error('고정 스케줄 설정을 찾을 수 없습니다. 먼저 고정 스케줄 설정을 완료해주세요.');
          }

          // SelfObservationRecord에서 sourceTimeSlotId가 삭제할 TimeSlot ID인 레코드 삭제
          await tx.selfObservationRecord.deleteMany({
            where: {
              sourceTimeSlotId: { in: operations.delete }
            }
          });

          // TimeSlot 삭제
          await tx.timeSlot.deleteMany({
            where: {
              id: { in: operations.delete },
              fixedScheduleId: fixedSchedule.id
            }
          });

          results.deleted = operations.delete;
        } catch (error) {
          console.error('TimeSlot 삭제 실패:', error);
          results.errors.push({
            operation: 'delete',
            error: '삭제 중 오류가 발생했습니다.'
          });
        }
      }

      // CREATE 작업
      if (operations.create && operations.create.length > 0) {
        for (let i = 0; i < operations.create.length; i++) {
          try {
            const data = operations.create[i];

            // 검증
            if (!data.startDateTime) {
              results.errors.push({ operation: 'create', index: i, error: '시작 시간은 필수입니다.' });
              continue;
            }
            if (!data.endDateTime) {
              results.errors.push({ operation: 'create', index: i, error: '종료 시간은 필수입니다.' });
              continue;
            }

            const start = new Date(data.startDateTime);
            const end = new Date(data.endDateTime);
            if (start >= end) {
              results.errors.push({ operation: 'create', index: i, error: '종료 시간은 시작 시간보다 늦어야 합니다.' });
              continue;
            }

            if (!fixedSchedule) {
              throw new Error('FixedScheduleSettings를 찾을 수 없습니다. 먼저 고정 스케줄 설정을 완료해주세요.');
            }

            const created = await tx.timeSlot.create({
              data: {
                fixedScheduleId: fixedSchedule.id,
                startDateTime: dayjs(data.startDateTime).toDate(),
                endDateTime: dayjs(data.endDateTime).toDate(),
                activity: data.activity || '',
                isFixed: data.isFixed || false,
                studyHours: data.studyHours || null,
                netStudyTimeId: data.netStudyTimeId || null
              }
            });

            results.created.push(created);
          } catch (error) {
            console.error(`TimeSlot 생성 실패 (${i}):`, error);
            results.errors.push({
              operation: 'create',
              index: i,
              error: '생성 중 오류가 발생했습니다.'
            });
          }
        }
      }

      // UPDATE 작업
      if (operations.update && operations.update.length > 0) {
        for (const updateOp of operations.update) {
          try {
            const { id, data } = updateOp;

            const updateFields: any = {};

            if (data.startDateTime !== undefined) {
              updateFields.startDateTime = dayjs(data.startDateTime).toDate();
            }
            if (data.endDateTime !== undefined) {
              updateFields.endDateTime = dayjs(data.endDateTime).toDate();
            }
            if (data.activity !== undefined) updateFields.activity = data.activity;
            if (data.isFixed !== undefined) updateFields.isFixed = data.isFixed;
            if (data.studyHours !== undefined) updateFields.studyHours = data.studyHours;
            if (data.netStudyTimeId !== undefined) updateFields.netStudyTimeId = data.netStudyTimeId;

            if (!fixedSchedule) {
              throw new Error('고정 스케줄 설정을 찾을 수 없습니다.');
            }

            const updated = await tx.timeSlot.update({
              where: {
                id,
                fixedScheduleId: fixedSchedule.id
              },
              data: updateFields
            });

            results.updated.push(updated);
          } catch (error) {
            console.error(`TimeSlot 수정 실패 (${updateOp.id}):`, error);
            results.errors.push({
              operation: 'update',
              id: updateOp.id,
              error: '수정 중 오류가 발생했습니다.'
            });
          }
        }
      }

      return results;
    });

    return NextResponse.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('TimeSlot 배치 처리 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '배치 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}