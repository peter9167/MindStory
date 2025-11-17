import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

// 자기관찰 기본 설정과 관찰 기록을 분리된 데이터로 반환하는 GET API
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // URL에서 sessionId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const selfObservation = await prisma.selfObservation.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      },
      include: {
        selfObservationRecords: {
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    if (!selfObservation) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

    // 날짜 필드를 YYYY-MM-DD 문자열로 변환
    const formattedObservation = {
      ...selfObservation,
      observationDate: selfObservation.observationDate.toISOString().split('T')[0],
      observationStartDate: selfObservation.observationStartDate
        ? selfObservation.observationStartDate.toISOString().split('T')[0]
        : null,
      observationEndDate: selfObservation.observationEndDate
        ? selfObservation.observationEndDate.toISOString().split('T')[0]
        : null,
      selfObservationRecords: selfObservation.selfObservationRecords?.map(record => ({
        ...record,
        activityDate: record.activityDate
          ? record.activityDate.toISOString().split('T')[0]
          : null,
      })),
    };

    return NextResponse.json({
      success: true,
      data: formattedObservation,
    });

  } catch (error) {
    console.error('자기관찰 데이터 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '자기관찰 데이터를 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/time-management/self-observations
 * FixedScheduleSection 패턴을 완전히 복제한 배치 처리 API
 * 자기관찰 기본 설정과 관찰 기록을 함께 처리
 */
export async function POST(request: NextRequest) {
  try {
    // 1. 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        {
          success: false,
          results: { settings: null, records: [], errors: [] }
        },
        { status: 401 }
      );
    }

    // 2. 요청 데이터 파싱
    const body = await request.json();
    const { sessionId, settingsOperations, recordsOperations } = body;

    console.log('API received operations:', {
      sessionId,
      settingsOperations,
      recordsOperations
    });

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 3. Prisma 트랜잭션으로 배치 처리
    const results = await prisma.$transaction(async (tx) => {
      const batchResults = {
        settings: null as any,
        records: [] as any[],
        errors: [] as any[]
      };

      const userId = authResult.user!.id;

      // === 1. 자기관찰 기본 설정 처리 ===
      if (settingsOperations) {
        try {
          // 기존 설정 확인
          const existingSettings = await tx.selfObservation.findFirst({
            where: {
              userId,
              sessionId
            }
          });

          if (settingsOperations.create && settingsOperations.create.length > 0) {
            // 새로 생성
            const createData = settingsOperations.create[0];

            if (!createData.observationDate) {
              batchResults.errors.push({
                operation: 'settings_create',
                error: '관찰 날짜가 필요합니다.'
              });
            } else {
              const created = await tx.selfObservation.create({
                data: {
                  userId,
                  sessionId,
                  observationDate: parseDateString(createData.observationDate),
                  observationStartDate: createData.observationStartDate ? parseDateString(createData.observationStartDate) : null,
                  observationEndDate: createData.observationEndDate ? parseDateString(createData.observationEndDate) : null
                }
              });
              batchResults.settings = created;
            }
          } else if (settingsOperations.update && settingsOperations.update.length > 0) {
            // 기존 데이터 업데이트
            const updateData = settingsOperations.update[0];

            if (!existingSettings) {
              batchResults.errors.push({
                operation: 'settings_update',
                error: '업데이트할 기본 설정이 없습니다.'
              });
            } else if (!updateData.data.observationDate) {
              batchResults.errors.push({
                operation: 'settings_update',
                error: '관찰 날짜가 필요합니다.'
              });
            } else {
              const updated = await tx.selfObservation.update({
                where: { id: existingSettings.id },
                data: {
                  observationDate: parseDateString(updateData.data.observationDate),
                  observationStartDate: updateData.data.observationStartDate ? parseDateString(updateData.data.observationStartDate) : undefined,
                  observationEndDate: updateData.data.observationEndDate ? parseDateString(updateData.data.observationEndDate) : undefined
                }
              });
              batchResults.settings = updated;
            }
          }
        } catch (error) {
          console.error('자기관찰 기본 설정 처리 실패:', error);
          batchResults.errors.push({
            operation: 'settings',
            error: error instanceof Error ? error.message : '기본 설정 처리에 실패했습니다.'
          });
        }
      }

      // === 2. 자기관찰 기록 처리 ===
      if (recordsOperations) {
        // 기본 설정이 있는지 확인 (기록은 기본 설정에 의존)
        const currentSettings = batchResults.settings || await tx.selfObservation.findFirst({
          where: { userId, sessionId }
        });

        if (!currentSettings) {
          batchResults.errors.push({
            operation: 'records',
            error: '자기관찰 기본 설정이 필요합니다.'
          });
        } else {
          // DELETE 작업 먼저 처리
          if (recordsOperations.delete && recordsOperations.delete.length > 0) {
            try {
              // 삭제할 레코드들의 sourceTimeSlotId 조회
              const recordsToDelete = await tx.selfObservationRecord.findMany({
                where: {
                  id: { in: recordsOperations.delete },
                  selfObservationId: currentSettings.id
                },
                select: {
                  id: true,
                  sourceTimeSlotId: true
                }
              });

              // sourceTimeSlotId가 있는 경우 TimeSlot도 삭제 (양방향 삭제)
              const timeSlotIdsToDelete = recordsToDelete
                .filter(r => r.sourceTimeSlotId)
                .map(r => r.sourceTimeSlotId as string);

              if (timeSlotIdsToDelete.length > 0) {
                await tx.timeSlot.deleteMany({
                  where: {
                    id: { in: timeSlotIdsToDelete }
                  }
                });
              }

              // SelfObservationRecord 삭제
              await tx.selfObservationRecord.deleteMany({
                where: {
                  id: { in: recordsOperations.delete },
                  selfObservationId: currentSettings.id
                }
              });
            } catch (error) {
              console.error('관찰 기록 삭제 실패:', error);
            }
          }

          // CREATE 작업 처리
          if (recordsOperations.create && recordsOperations.create.length > 0) {
            for (const [index, createData] of recordsOperations.create.entries()) {
              try {
                // 완전히 빈 데이터만 건너뛰기 (activity가 있으면 저장)
                if (!createData.activity?.trim() && !createData.startTime?.trim() && !createData.endTime?.trim()) {
                  // 모든 필드가 완전히 비어있는 경우만 건너뛰기
                  continue;
                }

                const created = await tx.selfObservationRecord.create({
                  data: {
                    selfObservationId: currentSettings.id,
                    activity: createData.activity?.trim() || '',
                    startTime: parseInt(createData.startTime) || 0,
                    endTime: parseInt(createData.endTime) || 0,
                    satisfactionLevel: parseInt(createData.satisfactionLevel) || 0,
                    obstacleFactors: createData.obstacleFactors?.trim() || null,
                    conversionMethod: createData.conversionMethod?.trim() || null,
                    isAutoLoaded: createData.isAutoLoaded || false,
                    sourceTimeSlotId: createData.sourceTimeSlotId || null
                  }
                });

                batchResults.records.push(created);
              } catch (error) {
                console.error(`관찰 기록 생성 실패 (Index: ${index}):`, error);
                batchResults.errors.push({
                  operation: 'record_create',
                  index,
                  error: error instanceof Error ? error.message : '관찰 기록 생성에 실패했습니다.'
                });
              }
            }
          }

          // UPDATE 작업 처리
          if (recordsOperations.update && recordsOperations.update.length > 0) {
            for (const { id, data: updateData } of recordsOperations.update) {
              try {
                const updated = await tx.selfObservationRecord.update({
                  where: {
                    id,
                    selfObservationId: currentSettings.id // 보안: 자신의 데이터만 수정 가능
                  },
                  data: {
                    activity: updateData.activity?.trim() || '',
                    startTime: parseInt(updateData.startTime) || 0,
                    endTime: parseInt(updateData.endTime) || 0,
                    satisfactionLevel: parseInt(updateData.satisfactionLevel) || 0,
                    obstacleFactors: updateData.obstacleFactors?.trim() || null,
                    conversionMethod: updateData.conversionMethod?.trim() || null,
                    isAutoLoaded: updateData.isAutoLoaded !== undefined ? updateData.isAutoLoaded : undefined,
                    sourceTimeSlotId: updateData.sourceTimeSlotId !== undefined ? updateData.sourceTimeSlotId : undefined
                  }
                });

                batchResults.records.push(updated);
              } catch (error) {
                console.error(`관찰 기록 수정 실패 (ID: ${id}):`, error);
                batchResults.errors.push({
                  operation: 'record_update',
                  id,
                  error: error instanceof Error ? error.message : '관찰 기록 수정에 실패했습니다.'
                });
              }
            }
          }

          // 모든 기록을 다시 조회하여 정렬된 상태로 반환
          const allRecords = await tx.selfObservationRecord.findMany({
            where: { selfObservationId: currentSettings.id },
            orderBy: { createdAt: 'asc' }
          });
          batchResults.records = allRecords;
        }
      }

      return batchResults;
    });

    // 4. 응답 반환
    return NextResponse.json({
      success: true,
      results,
      message: '자기관찰 데이터가 저장되었습니다.'
    });

  } catch (error) {
    console.error('자기관찰 데이터 배치 처리 중 오류:', error);
    return NextResponse.json(
      {
        success: false,
        results: { settings: null, records: [], errors: [] }
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/self-observations
 * 자기 관찰 기본 설정 저장 (Auto-save용)
 * sessionId당 1개만 존재하므로 특별한 Upsert 패턴 사용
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

    const userId = authResult.user.id;

    // 기존 데이터 확인
    const existing = await prisma.selfObservation.findFirst({
      where: {
        userId,
        sessionId
      }
    });

    if (data.length > 0) {
      const item = data[0]; // sessionId당 1개만 처리

      // 날짜 안전 파싱 헬퍼 (ISO 문자열 또는 YYYY-MM-DD 형식 모두 처리)
      const safeParseDateOrNull = (dateStr: any): Date | null => {
        if (!dateStr) return null;

        try {
          // Date 객체면 그대로 반환
          if (dateStr instanceof Date) {
            return isNaN(dateStr.getTime()) ? null : dateStr;
          }

          // 문자열 처리
          if (typeof dateStr === 'string') {
            // ISO 문자열이면 앞부분만 추출 (YYYY-MM-DD)
            const cleanDateStr = dateStr.trim().split('T')[0];
            if (!cleanDateStr) return null;

            const parsed = parseDateString(cleanDateStr);
            return isNaN(parsed.getTime()) ? null : parsed;
          }

          return null;
        } catch {
          return null;
        }
      };

      const safeParseDateOrToday = (dateStr: any): Date => {
        const parsed = safeParseDateOrNull(dateStr);
        return parsed || parseDateString(new Date().toISOString().split('T')[0]);
      };

      // 날짜 필드 처리
      const observationDate = safeParseDateOrToday(item.observationDate);
      const observationStartDate = safeParseDateOrNull(item.observationStartDate);
      const observationEndDate = safeParseDateOrNull(item.observationEndDate);

      if (existing) {
        // 기존 데이터 업데이트
        await prisma.selfObservation.update({
          where: { id: existing.id },
          data: {
            observationDate,
            observationStartDate,
            observationEndDate
          }
        });
      } else {
        // 새 데이터 생성
        await prisma.selfObservation.create({
          data: {
            id: item.id, // 클라이언트 UUID 사용
            userId,
            sessionId,
            observationDate,
            observationStartDate,
            observationEndDate
          }
        });
      }
    }
    // 빈 배열일 때는 아무것도 하지 않음 (삭제하지 않음)
    // 명시적인 삭제는 사용자가 DELETE 버튼을 클릭했을 때만 실행됨

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.'
    });

  } catch (error) {
    console.error('자기 관찰 기본 설정 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}