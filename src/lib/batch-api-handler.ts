import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface BatchConfig<T = any> {
  modelName: string;
  validate?: (data: any, operation: 'create' | 'update') => string | null;
  mapCreateFields: (data: any, userId: string, sessionId: string, relationData?: any) => any;
  mapUpdateFields?: (data: any) => any;
  getRelationData?: (authResult: any, sessionId: string) => Promise<any>;
  relationField?: string;
}

export function createBatchApiHandler<T>(config: BatchConfig<T>) {
  return async (request: NextRequest) => {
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

      // 관계 데이터 가져오기 (필요한 경우)
      let relationData = null;
      if (config.getRelationData) {
        relationData = await config.getRelationData(authResult, sessionId);
      }

      const result = await prisma.$transaction(async (tx) => {
        const results = {
          created: [] as any[],
          updated: [] as any[],
          deleted: [] as string[],
          errors: [] as any[]
        };

        const model = (tx as any)[config.modelName];

        // DELETE 작업
        if (operations.delete && operations.delete.length > 0) {
          try {
            const whereCondition: any = {
              id: { in: operations.delete }
            };

            // 관계 필드가 있는 경우 relationData의 id로 조건 추가 (userId 대신)
            if (config.relationField && relationData) {
              const relationFieldName = config.relationField + 'Id';
              whereCondition[relationFieldName] = relationData.id;
            } else {
              // 관계 필드가 없는 경우에만 userId 조건 추가
              whereCondition.userId = authResult.user!.id;
            }

            await model.deleteMany({ where: whereCondition });
            results.deleted = operations.delete;
          } catch (error) {
            console.error(`${String(config.modelName)} 삭제 실패:`, error);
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
              if (config.validate) {
                const validationError = config.validate(data, 'create');
                if (validationError) {
                  results.errors.push({
                    operation: 'create',
                    index: i,
                    error: validationError
                  });
                  continue;
                }
              }

              const mappedData = config.mapCreateFields(
                data,
                authResult.user!.id,
                sessionId,
                relationData
              );

              // null이 반환되면 생성을 스킵 (중복 방지 등)
              if (mappedData === null) {
                console.log(`${String(config.modelName)} 생성 스킵 (${i}): 이미 존재하거나 조건에 맞지 않음`);
                continue;
              }

              console.log(`🚀 ${String(config.modelName)} 생성 시도 (${i}):`, {
                mappedData,
                modelName: config.modelName
              });

              const created = await model.create({ data: mappedData });
              console.log(`✅ ${String(config.modelName)} 생성 성공 (${i}):`, created.id);
              results.created.push(created);
            } catch (error) {
              console.error(`${String(config.modelName)} 생성 실패 (${i}):`, error);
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

              // 검증
              if (config.validate) {
                const validationError = config.validate(data, 'update');
                if (validationError) {
                  results.errors.push({
                    operation: 'update',
                    id,
                    error: validationError
                  });
                  continue;
                }
              }

              const whereCondition: any = {
                id
              };

              // 관계 필드가 있는 경우 relationData의 id로 조건 추가
              if (config.relationField && relationData) {
                const relationFieldName = config.relationField + 'Id';
                whereCondition[relationFieldName] = relationData.id;
              } else {
                // 관계 필드가 없는 경우에만 userId 조건 추가
                whereCondition.userId = authResult.user!.id;
              }

              const mappedData = config.mapUpdateFields
                ? config.mapUpdateFields(data)
                : data;

              const updated = await model.update({
                where: whereCondition,
                data: mappedData
              });
              results.updated.push(updated);
            } catch (error) {
              console.error(`${String(config.modelName)} 업데이트 실패 (${updateOp.id}):`, error);
              results.errors.push({
                operation: 'update',
                id: updateOp.id,
                error: '업데이트 중 오류가 발생했습니다.'
              });
            }
          }
        }

        return results;
      });

      // 에러가 있으면 부분 성공으로 처리
      const hasErrors = result.errors.length > 0;

      return NextResponse.json({
        success: !hasErrors,
        results: result,
        message: hasErrors
          ? `일부 작업 실패: ${result.errors.length}개 오류`
          : '모든 작업이 성공적으로 완료되었습니다.'
      });

    } catch (error) {
      console.error(`${String(config.modelName)} 배치 API 오류:`, error);
      return NextResponse.json(
        {
          success: false,
          message: '서버 오류가 발생했습니다.'
        },
        { status: 500 }
      );
    }
  };
}