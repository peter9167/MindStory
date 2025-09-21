import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  BatchConfig,
  BatchRequest,
  BatchResponse,
  BatchResults,
  BatchOperationError,
  AuthFunction,
  Transaction
} from './types';

/**
 * 범용 배치 처리 핸들러 팩토리 함수
 *
 * @param config 배치 처리 설정
 * @param authFunction 인증 함수
 * @returns NextJS API 핸들러 함수
 */
export function createBatchHandler<TModel, TCreateData, TUpdateData>(
  config: BatchConfig<TModel, TCreateData, TUpdateData>,
  authFunction: AuthFunction
) {
  return async (
    request: NextRequest
  ): Promise<NextResponse<BatchResponse<TModel>>> => {
    try {
      // 1. 인증 확인
      const authResult = await authFunction(request);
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
      const body: BatchRequest<TCreateData, TUpdateData> = await request.json();
      const { sessionId, operations } = body;

      // 3. 디버그 로깅
      if (config.options?.enableDebugLogging) {
        console.log(`[${config.modelName}] 배치 처리 시작:`, {
          userId: authResult.user.id,
          sessionId,
          operationsCount: {
            create: operations.create?.length || 0,
            update: operations.update?.length || 0,
            delete: operations.delete?.length || 0
          }
        });
      }

      // 4. Prisma 트랜잭션으로 배치 처리
      const results = await prisma.$transaction(async (tx: Transaction) => {
        const batchResults: BatchResults<TModel> = {
          created: [],
          updated: [],
          deleted: [],
          errors: []
        };

        const userId = authResult.user!.id;

        // 4.1 DELETE 작업 먼저 처리 (참조 무결성을 위해)
        if (operations.delete && operations.delete.length > 0) {
          try {
            const deleteResult = await config.operations.delete(
              tx,
              operations.delete,
              userId
            );

            // 성공적으로 삭제된 ID들을 추가
            operations.delete.forEach(id => batchResults.deleted.push(id));

            // 삭제된 개수 확인
            if (deleteResult.count !== operations.delete.length) {
              console.warn(
                `[${config.modelName}] 삭제 불일치: 요청 ${operations.delete.length}개, 실제 삭제 ${deleteResult.count}개`
              );
            }

            if (config.options?.enableDebugLogging) {
              console.log(`[${config.modelName}] 삭제 완료: ${deleteResult.count}개`);
            }
          } catch (error) {
            console.error(`[${config.modelName}] 벌크 삭제 실패:`, error);
            if (config.options?.rollbackOnError) {
              throw error;
            }
          }
        }

        // 4.2 CREATE 작업 처리
        if (operations.create && operations.create.length > 0) {
          for (const [index, rawCreateData] of operations.create.entries()) {
            try {
              // 데이터 변환
              const createData = config.transformers?.create
                ? config.transformers.create(rawCreateData)
                : rawCreateData as TCreateData;

              // 검증
              if (config.validators?.create) {
                const validation = config.validators.create(createData, index);
                if (!validation.isValid) {
                  batchResults.errors.push({
                    operation: 'create',
                    index,
                    error: validation.error!
                  });
                  continue;
                }
              }

              // 생성
              const created = await config.operations.create(
                tx,
                createData,
                userId,
                sessionId
              );

              batchResults.created.push(created);

              if (config.options?.enableDebugLogging) {
                console.log(`[${config.modelName}] 생성 완료 (${index + 1}/${operations.create!.length})`);
              }
            } catch (error) {
              console.error(`[${config.modelName}] 생성 실패 (Index: ${index}):`, error);
              batchResults.errors.push({
                operation: 'create',
                index,
                error: error instanceof Error ? error.message : '생성에 실패했습니다.'
              });

              if (config.options?.rollbackOnError) {
                throw error;
              }
            }
          }
        }

        // 4.3 UPDATE 작업 처리
        if (operations.update && operations.update.length > 0) {
          for (const { id, data: rawUpdateData } of operations.update) {
            try {
              // 데이터 변환
              const updateData = config.transformers?.update
                ? config.transformers.update(rawUpdateData)
                : rawUpdateData as Partial<TUpdateData>;

              // 검증
              if (config.validators?.update) {
                const validation = config.validators.update(updateData, id);
                if (!validation.isValid) {
                  batchResults.errors.push({
                    operation: 'update',
                    id,
                    error: validation.error!
                  });
                  continue;
                }
              }

              // 업데이트
              const updated = await config.operations.update(
                tx,
                id,
                updateData,
                userId
              );

              batchResults.updated.push(updated);

              if (config.options?.enableDebugLogging) {
                console.log(`[${config.modelName}] 업데이트 완료: ${id}`);
              }
            } catch (error) {
              console.error(`[${config.modelName}] 업데이트 실패 (ID: ${id}):`, error);
              batchResults.errors.push({
                operation: 'update',
                id,
                error: error instanceof Error ? error.message : '수정에 실패했습니다.'
              });

              if (config.options?.rollbackOnError) {
                throw error;
              }
            }
          }
        }

        return batchResults;
      });

      // 5. 최종 로깅
      if (config.options?.enableDebugLogging) {
        console.log(`[${config.modelName}] 배치 처리 완료:`, {
          created: results.created.length,
          updated: results.updated.length,
          deleted: results.deleted.length,
          errors: results.errors.length
        });
      }

      // 6. 응답 반환
      return NextResponse.json({
        success: true,
        results
      });

    } catch (error) {
      console.error(`[${config.modelName}] 배치 처리 중 치명적 오류:`, error);
      return NextResponse.json(
        {
          success: false,
          results: { created: [], updated: [], deleted: [], errors: [] }
        },
        { status: 500 }
      );
    }
  };
}

/**
 * 기본 설정을 포함한 배치 설정 생성 헬퍼
 */
export function createBatchConfig<TModel, TCreateData, TUpdateData>(
  config: BatchConfig<TModel, TCreateData, TUpdateData>
): BatchConfig<TModel, TCreateData, TUpdateData> {
  return {
    ...config,
    options: {
      useBulkDelete: true,
      rollbackOnError: false,
      enableDebugLogging: process.env.NODE_ENV === 'development',
      ...config.options
    }
  };
}