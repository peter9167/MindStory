import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSessionAccess } from '@/lib/api-auth';

/**
 * GET /api/time-management/self-observation-records
 * sessionId로 자기 관찰 기록 조회
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    const userId = authResult.targetUserId!;

    // sessionId로 selfObservation 찾기
    const selfObservation = await prisma.selfObservation.findFirst({
      where: {
        userId,
        sessionId
      }
    });

    if (!selfObservation) {
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    // selfObservationId로 records 조회
    const records = await prisma.selfObservationRecord.findMany({
      where: {
        selfObservationId: selfObservation.id
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    console.log('📤 [GET self-observation-records] DB에서 가져온 데이터:', records.map(r => ({
      id: r.id,
      activity: r.activity,
      isFixed: r.isFixed,
      isNetStudy: r.isNetStudy,
      activityDate: r.activityDate
    })));

    return NextResponse.json({
      success: true,
      data: records
    });

  } catch (error) {
    console.error('자기 관찰 기록 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '자기 관찰 기록을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/self-observation-records
 * 자기 관찰 기록 저장 (Auto-save용)
 * Upsert 패턴: 클라이언트 UUID 사용
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, data } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    const userId = authResult.targetUserId!;

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'data는 배열이어야 합니다.' },
        { status: 400 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - 완료 버튼에서만 검증)

    // sessionId로 selfObservation 찾기
    const selfObservation = await prisma.selfObservation.findFirst({
      where: {
        sessionId,
        userId
      }
    });

    if (!selfObservation) {
      return NextResponse.json(
        { success: false, message: '자기 관찰 기본 설정을 먼저 생성해주세요.' },
        { status: 400 }
      );
    }

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    const validatedData = Array.isArray(data) ? data : [];

    console.log('📥 [PUT self-observation-records] 클라이언트에서 받은 데이터:', validatedData.map((item: any) => ({
      id: item.id,
      activity: item.activity,
      isFixed: item.isFixed,
      isNetStudy: item.isNetStudy,
      activityDate: item.activityDate
    })));

    // UUID 검증 함수
    const isValidUUID = (id: string): boolean => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      return uuidRegex.test(id);
    };

    // 트랜잭션으로 Upsert 처리
    await prisma.$transaction(async (tx) => {
      if (validatedData.length > 0) {
        // 1. 잘못된 ID (auto- prefix 등)를 가진 기존 레코드 삭제
        const existingRecords = await tx.selfObservationRecord.findMany({
          where: { selfObservationId: selfObservation.id },
          select: { id: true }
        });

        const invalidIds = existingRecords
          .filter(record => !isValidUUID(record.id))
          .map(record => record.id);

        if (invalidIds.length > 0) {
          // 잘못된 ID를 직접 지정하여 삭제 (LIKE 사용)
          await tx.$executeRaw`
            DELETE FROM "self_observation_records"
            WHERE "self_observation_id" = ${selfObservation.id}::uuid
            AND "id"::text LIKE 'auto-%'
          `;
        }

        // 2. 유효한 UUID만 필터링
        const validClientIds = validatedData
          .map((item: any) => item.id)
          .filter(isValidUUID);

        // 3. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
        if (validClientIds.length > 0) {
          await tx.selfObservationRecord.deleteMany({
            where: {
              selfObservationId: selfObservation.id,
              id: { notIn: validClientIds }
            }
          });
        }

        // 4. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          validatedData
            .filter((item: any) => isValidUUID(item.id))
            .map((item: any) =>
              tx.selfObservationRecord.upsert({
                where: { id: item.id },
                update: {
                  activity: item.activity?.trim() || '',
                  startTime: parseInt(item.startTime) || 0,
                  endTime: parseInt(item.endTime) || 0,
                  satisfactionLevel: parseInt(item.satisfactionLevel) || 0,
                  obstacleFactors: item.obstacleFactors?.trim() || null,
                  conversionMethod: item.conversionMethod?.trim() || null,
                  isAutoLoaded: item.isAutoLoaded ?? false,
                  sourceTimeSlotId: item.sourceTimeSlotId || null,
                  isFixed: item.isFixed ?? false,
                  isNetStudy: item.isNetStudy ?? false,
                  isOvernight: item.isOvernight ?? false,
                  activityDate: item.activityDate ? new Date(item.activityDate) : null
                },
                create: {
                  id: item.id,  // 클라이언트 UUID 사용
                  selfObservationId: selfObservation.id,
                  activity: item.activity?.trim() || '',
                  startTime: parseInt(item.startTime) || 0,
                  endTime: parseInt(item.endTime) || 0,
                  satisfactionLevel: parseInt(item.satisfactionLevel) || 0,
                  obstacleFactors: item.obstacleFactors?.trim() || null,
                  conversionMethod: item.conversionMethod?.trim() || null,
                  isAutoLoaded: item.isAutoLoaded ?? false,
                  sourceTimeSlotId: item.sourceTimeSlotId || null,
                  isFixed: item.isFixed ?? false,
                  isNetStudy: item.isNetStudy ?? false,
                  isOvernight: item.isOvernight ?? false,
                  activityDate: item.activityDate ? new Date(item.activityDate) : null
                }
              })
            )
        );
      } else {
        // 빈 배열일 때는 모든 데이터 삭제 (다시 불러오기 기능용)
        await tx.selfObservationRecord.deleteMany({
          where: { selfObservationId: selfObservation.id }
        });
      }
    });

    console.log('✅ [PUT self-observation-records] 저장 완료, 개수:', validatedData.length);

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('자기 관찰 기록 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
