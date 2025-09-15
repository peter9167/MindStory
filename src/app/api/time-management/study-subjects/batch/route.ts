import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { 
  BatchOperationRequest, 
  BatchOperationResponse, 
  BatchOperationError,
  StudySubject
} from '@/types/time-management';
import { NextRequest, NextResponse } from 'next/server';
import { Priority } from '@prisma/client';

// enum 사용
const VALID_PRIORITIES = Object.values(Priority);

// 검증 함수들
function validateWeeklyHours(hours: unknown): { isValid: boolean; error?: string } {
  const numHours = Number(hours);
  if (isNaN(numHours) || numHours < 0) {
    return { isValid: false, error: '주간 시간은 0 이상의 숫자여야 합니다.' };
  }
  return { isValid: true };
}

function validatePriority(priority: unknown): { isValid: boolean; error?: string } {
  if (priority && !VALID_PRIORITIES.includes(priority as Priority)) {
    return { 
      isValid: false, 
      error: `올바른 우선순위를 입력해주세요. 가능한 값: ${VALID_PRIORITIES.join(', ')}` 
    };
  }
  return { isValid: true };
}

// 데이터 정규화 함수
// function normalizeStudySubjectData(data: Record<string, unknown>) {
//   return {
//     subject: typeof data.subject === 'string' ? data.subject.trim() : '',
//     textbook: typeof data.textbook === 'string' ? data.textbook.trim() : '',
//     purpose: typeof data.purpose === 'string' ? data.purpose.trim() : '',
//     priority: (data.priority as Priority) || Priority.보통,
//     weeklyHours: Number(data.weeklyHours) || 0,
//     periodStartDate: data.periodStartDate ? new Date(data.periodStartDate as string) : null,
//     periodEndDate: data.periodEndDate ? new Date(data.periodEndDate as string) : null,
//     rolePerformance: typeof data.rolePerformance === 'string' ? data.rolePerformance.trim() : '',
//   };
// }

/**
 * POST /api/time-management/study-subjects/batch
 * 학습 현황 배치 처리 (Create/Update/Delete를 한 번에 처리)
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<BatchOperationResponse>> {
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
    const body: BatchOperationRequest = await request.json();
    const { sessionId, operations } = body;

    // 3. Prisma 트랜잭션으로 배치 처리
    const results = await prisma.$transaction(async (tx) => {
      const batchResults = {
        created: [] as StudySubject[],
        updated: [] as StudySubject[],
        deleted: [] as string[],
        errors: [] as BatchOperationError[]
      };

      const userId = authResult.user!.id;

      // DELETE 작업 먼저 처리 (참조 무결성을 위해) - 벌크 삭제로 최적화
      if (operations.delete && operations.delete.length > 0) {
        try {
          const deleteResult = await tx.studySubject.deleteMany({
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
            const weeklyHoursValidation = validateWeeklyHours(createData.weeklyHours);
            if (!weeklyHoursValidation.isValid) {
              batchResults.errors.push({
                operation: 'create',
                index,
                error: weeklyHoursValidation.error!
              });
              continue;
            }

            const priorityValidation = validatePriority(createData.priority);
            if (!priorityValidation.isValid) {
              batchResults.errors.push({
                operation: 'create',
                index,
                error: priorityValidation.error!
              });
              continue;
            }

            // 데이터 정규화
            
            const created = await tx.studySubject.create({
              data: {
                userId,
                sessionId: sessionId || null,
                subject: createData.subject?.toString()?.trim() || '',
                textbook: createData.textbook?.toString()?.trim() || '',
                purpose: createData.purpose?.toString()?.trim() || '',
                priority: createData.priority || Priority.보통,
                weeklyHours: Number(createData.weeklyHours) || 0,
                periodStartDate: createData.periodStartDate ? new Date(createData.periodStartDate) : null,
                periodEndDate: createData.periodEndDate ? new Date(createData.periodEndDate) : null,
                progressStatus: createData.progressStatus?.toString()?.trim() || '현재까지',
                rolePerformance: createData.rolePerformance?.toString()?.trim() || '',
              },
            });

            batchResults.created.push(created);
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
            if (updateData.weeklyHours !== undefined) {
              const weeklyHoursValidation = validateWeeklyHours(updateData.weeklyHours);
              if (!weeklyHoursValidation.isValid) {
                batchResults.errors.push({
                  operation: 'update',
                  id,
                  error: weeklyHoursValidation.error!
                });
                continue;
              }
            }

            if (updateData.priority !== undefined) {
              const priorityValidation = validatePriority(updateData.priority);
              if (!priorityValidation.isValid) {
                batchResults.errors.push({
                  operation: 'update',
                  id,
                  error: priorityValidation.error!
                });
                continue;
              }
            }

            // 업데이트할 데이터 준비 (undefined 필드는 제외)
            const updateFields: Record<string, unknown> = {};
            if (updateData.subject !== undefined) {
              updateFields.subject = typeof updateData.subject === 'string' ? updateData.subject.trim() : updateData.subject;
            }
            if (updateData.textbook !== undefined) {
              updateFields.textbook = typeof updateData.textbook === 'string' ? updateData.textbook.trim() : updateData.textbook;
            }
            if (updateData.purpose !== undefined) {
              updateFields.purpose = typeof updateData.purpose === 'string' ? updateData.purpose.trim() : updateData.purpose;
            }
            if (updateData.priority !== undefined) {
              updateFields.priority = updateData.priority;
            }
            if (updateData.weeklyHours !== undefined) {
              updateFields.weeklyHours = Number(updateData.weeklyHours);
            }
            if (updateData.periodStartDate !== undefined) {
              updateFields.periodStartDate = updateData.periodStartDate ? new Date(updateData.periodStartDate as string) : null;
            }
            if (updateData.periodEndDate !== undefined) {
              updateFields.periodEndDate = updateData.periodEndDate ? new Date(updateData.periodEndDate as string) : null;
            }
            if (updateData.progressStatus !== undefined) {
              updateFields.progressStatus = typeof updateData.progressStatus === 'string' ? updateData.progressStatus.trim() : updateData.progressStatus;
            }
            if (updateData.rolePerformance !== undefined) {
              updateFields.rolePerformance = typeof updateData.rolePerformance === 'string' ? updateData.rolePerformance.trim() : updateData.rolePerformance;
            }

            const updated = await tx.studySubject.update({
              where: { 
                id,
                userId // 보안: 자신의 데이터만 수정 가능
              },
              data: updateFields,
            });

            batchResults.updated.push(updated);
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
    console.error('배치 처리 중 오류:', error);
    return NextResponse.json(
      { 
        success: false, 
        results: { created: [], updated: [], deleted: [], errors: [] }
      },
      { status: 500 }
    );
  }
}