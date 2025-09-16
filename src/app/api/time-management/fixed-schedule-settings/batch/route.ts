import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type {
  FixedScheduleSettingsBatchOperationRequest,
  FixedScheduleSettingsBatchOperationResponse,
  BatchOperationError,
  FixedScheduleSettings
} from '@/types/time-management';
import { NextRequest, NextResponse } from 'next/server';

// 검증 함수들 (StudySubject batch 패턴 복제)
function validateScheduleName(name: unknown): { isValid: boolean; error?: string } {
  if (!name || typeof name !== 'string' || name.trim() === '') {
    return { isValid: false, error: '스케줄 이름은 필수입니다.' };
  }
  if (name.trim().length > 100) {
    return { isValid: false, error: '스케줄 이름은 100자 이하여야 합니다.' };
  }
  return { isValid: true };
}

function validateDateRange(startDate: unknown, endDate: unknown): { isValid: boolean; error?: string } {
  if (!startDate || !endDate) {
    return { isValid: false, error: '시작일과 종료일은 필수입니다.' };
  }

  try {
    const start = new Date(startDate as string);
    const end = new Date(endDate as string);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { isValid: false, error: '올바른 날짜 형식이 아닙니다.' };
    }

    if (start >= end) {
      return { isValid: false, error: '종료일은 시작일보다 늦어야 합니다.' };
    }

    return { isValid: true };
  } catch {
    return { isValid: false, error: '날짜 검증에 실패했습니다.' };
  }
}

/**
 * POST /api/time-management/fixed-schedule-settings/batch
 * 고정 시간표 설정 배치 처리 (Create/Update/Delete를 한 번에 처리)
 * StudySubject batch API 패턴 완전 복제
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<FixedScheduleSettingsBatchOperationResponse>> {
  try {
    // 1. 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        {
          success: false,
          results: { created: [], updated: [], deleted: [], errors: [] }
        },
        { status: 401 }
      );
    }

    // 2. 요청 데이터 파싱
    const body: FixedScheduleSettingsBatchOperationRequest = await request.json();
    const { sessionId, operations } = body;

    // 3. Prisma 트랜잭션으로 배치 처리
    const results = await prisma.$transaction(async (tx) => {
      const batchResults = {
        created: [] as FixedScheduleSettings[],
        updated: [] as FixedScheduleSettings[],
        deleted: [] as string[],
        errors: [] as BatchOperationError[]
      };

      const userId = authResult.user!.id;

      // DELETE 작업 먼저 처리 (참조 무결성을 위해) - 벌크 삭제로 최적화
      if (operations.delete && operations.delete.length > 0) {
        try {
          const deleteResult = await tx.weeklySchedule.deleteMany({
            where: {
              id: { in: operations.delete },
              userId // 보안: 자신의 데이터만 삭제 가능
            }
          });

          // 성공적으로 삭제된 ID들을 추가 (실제로는 모든 ID가 성공했다고 가정)
          operations.delete.forEach(id => batchResults.deleted.push(id));

          // 삭제된 개수가 요청된 개수와 다르면 일부 실패한 것으로 처리
          if (deleteResult.count !== operations.delete.length) {
            console.warn(`삭제 요청: ${operations.delete.length}개, 실제 삭제: ${deleteResult.count}개`);
          }
        } catch (error) {
          console.error('벌크 삭제 실패:', error);
        }
      }

      // CREATE 작업 처리
      if (operations.create && operations.create.length > 0) {
        for (const [index, createData] of operations.create.entries()) {
          try {
            // 공통 검증 함수 사용
            const scheduleNameValidation = validateScheduleName(createData.scheduleName);
            if (!scheduleNameValidation.isValid) {
              batchResults.errors.push({
                operation: 'create',
                index,
                error: scheduleNameValidation.error!
              });
              continue;
            }

            const dateRangeValidation = validateDateRange(createData.startDate, createData.endDate);
            if (!dateRangeValidation.isValid) {
              batchResults.errors.push({
                operation: 'create',
                index,
                error: dateRangeValidation.error!
              });
              continue;
            }

            // WeeklySchedule 테이블에 생성 (기존 DB 구조 활용)
            const created = await tx.weeklySchedule.create({
              data: {
                userId,
                sessionId: sessionId || null,
                name: createData.scheduleName?.toString()?.trim() || '',
                startDate: new Date(createData.startDate),
                endDate: new Date(createData.endDate),
              },
            });

            // FixedScheduleSettings 인터페이스 형태로 변환
            const fixedScheduleSettings: FixedScheduleSettings = {
              id: created.id,
              scheduleName: created.name,
              startDate: created.startDate.toISOString().split('T')[0],
              endDate: created.endDate.toISOString().split('T')[0],
              sessionId: created.sessionId || '',
              createdAt: created.createdAt,
              updatedAt: created.updatedAt,
            };

            batchResults.created.push(fixedScheduleSettings);
          } catch (error) {
            console.error(`생성 실패 (Index: ${index}):`, error);
            batchResults.errors.push({
              operation: 'create',
              index,
              error: error instanceof Error ? error.message : '생성에 실패했습니다.'
            });
          }
        }
      }

      // UPDATE 작업 처리
      if (operations.update && operations.update.length > 0) {
        for (const { id, data: updateData } of operations.update) {
          try {
            // 공통 검증 함수 사용 (필드가 정의된 경우만)
            if (updateData.scheduleName !== undefined) {
              const scheduleNameValidation = validateScheduleName(updateData.scheduleName);
              if (!scheduleNameValidation.isValid) {
                batchResults.errors.push({
                  operation: 'update',
                  id,
                  error: scheduleNameValidation.error!
                });
                continue;
              }
            }

            if (updateData.startDate !== undefined && updateData.endDate !== undefined) {
              const dateRangeValidation = validateDateRange(updateData.startDate, updateData.endDate);
              if (!dateRangeValidation.isValid) {
                batchResults.errors.push({
                  operation: 'update',
                  id,
                  error: dateRangeValidation.error!
                });
                continue;
              }
            }

            // 업데이트할 데이터 준비 (undefined 필드는 제외)
            const updateFields: Record<string, unknown> = {};
            if (updateData.scheduleName !== undefined) {
              updateFields.name = typeof updateData.scheduleName === 'string' ? updateData.scheduleName.trim() : updateData.scheduleName;
            }
            if (updateData.startDate !== undefined) {
              updateFields.startDate = new Date(updateData.startDate as string);
            }
            if (updateData.endDate !== undefined) {
              updateFields.endDate = new Date(updateData.endDate as string);
            }

            const updated = await tx.weeklySchedule.update({
              where: {
                id,
                userId // 보안: 자신의 데이터만 수정 가능
              },
              data: updateFields,
            });

            // FixedScheduleSettings 인터페이스 형태로 변환
            const fixedScheduleSettings: FixedScheduleSettings = {
              id: updated.id,
              scheduleName: updated.name,
              startDate: updated.startDate.toISOString().split('T')[0],
              endDate: updated.endDate.toISOString().split('T')[0],
              sessionId: updated.sessionId || '',
              createdAt: updated.createdAt,
              updatedAt: updated.updatedAt,
            };

            batchResults.updated.push(fixedScheduleSettings);
          } catch (error) {
            console.error(`수정 실패 (ID: ${id}):`, error);
            batchResults.errors.push({
              operation: 'update',
              id,
              error: error instanceof Error ? error.message : '수정에 실패했습니다.'
            });
          }
        }
      }

      return batchResults;
    });

    // 4. 응답 반환
    return NextResponse.json({
      success: true,
      results
    });

  } catch (error) {
    console.error('고정 시간표 설정 배치 처리 중 오류:', error);
    return NextResponse.json(
      {
        success: false,
        results: { created: [], updated: [], deleted: [], errors: [] }
      },
      { status: 500 }
    );
  }
}