import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { parseDateString } from '@/utils/dayjs';

// GET: 세션의 모든 RoadmapOtherPlan 조회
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

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // RoadmapOtherPlan 조회 (userId 제거)
    const otherPlans = await prisma.roadmapOtherPlan.findMany({
      where: {
        sessionId
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // 날짜 필드를 YYYY-MM-DD 문자열로 변환
    const formattedPlans = otherPlans.map(plan => ({
      ...plan,
      expectedPeriodStartDate: plan.expectedPeriodStartDate
        ? plan.expectedPeriodStartDate.toISOString().split('T')[0]
        : null,
      expectedPeriodEndDate: plan.expectedPeriodEndDate
        ? plan.expectedPeriodEndDate.toISOString().split('T')[0]
        : null,
    }));

    return NextResponse.json({
      success: true,
      data: formattedPlans
    });

  } catch (error) {
    console.error('RoadmapOtherPlan 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/learning-roadmap/study-plans
 * RoadmapOtherPlan 전체 저장 (Auto-save용 Upsert 패턴)
 */
export async function PUT(request: NextRequest): Promise<NextResponse> {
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

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - 완료 버튼에서만 검증)

    const validatedData = Array.isArray(data) ? data : [];

    console.log(`[RoadmapOtherPlan 저장] 전체 데이터 수: ${validatedData.length}`);
    if (validatedData.length > 0) {
      console.log('[RoadmapOtherPlan 저장] 첫 번째 항목 예상시기:', {
        startDate: validatedData[0]?.expectedPeriodStartDate,
        startType: typeof validatedData[0]?.expectedPeriodStartDate,
        endDate: validatedData[0]?.expectedPeriodEndDate,
        endType: typeof validatedData[0]?.expectedPeriodEndDate
      });
    }

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    await prisma.$transaction(async (tx) => {
      if (validatedData.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
        const clientIds = validatedData.map((item: any) => item.id);
        await tx.roadmapOtherPlan.deleteMany({
          where: {
            sessionId,
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          validatedData.map((item: any) => {
            // 날짜 안전 파싱 헬퍼 - Date 객체와 문자열 모두 처리
            const safeParseDateOrNull = (dateValue: any): Date | null => {
              if (!dateValue) {
                return null;
              }

              // Date 객체인 경우
              if (dateValue instanceof Date) {
                return isNaN(dateValue.getTime()) ? null : dateValue;
              }

              // 문자열인 경우
              if (typeof dateValue === 'string') {
                const trimmed = dateValue.trim();
                if (!trimmed) return null;

                try {
                  // ISO 8601 형식 처리 (예: "2025-01-15T00:00:00.000Z")
                  if (trimmed.includes('T')) {
                    const isoDate = new Date(trimmed);
                    return isNaN(isoDate.getTime()) ? null : isoDate;
                  }

                  // YYYY-MM-DD 형식 처리
                  const parsed = parseDateString(trimmed);
                  return isNaN(parsed.getTime()) ? null : parsed;
                } catch {
                  return null;
                }
              }

              return null;
            };

            return tx.roadmapOtherPlan.upsert({
              where: { id: item.id },
              update: {
                planContent: item.planContent?.trim() || '',
                expectedPeriodStartDate: safeParseDateOrNull(item.expectedPeriodStartDate),
                expectedPeriodEndDate: safeParseDateOrNull(item.expectedPeriodEndDate),
                focusItems: item.focusItems?.trim() || '',
                achievementStrategy: item.achievementStrategy?.trim() || '',
                thingsToGiveUp: item.thingsToGiveUp?.trim() || ''
              },
              create: {
                id: item.id,  // 클라이언트 UUID 사용
                sessionId,
                planContent: item.planContent?.trim() || '',
                expectedPeriodStartDate: safeParseDateOrNull(item.expectedPeriodStartDate),
                expectedPeriodEndDate: safeParseDateOrNull(item.expectedPeriodEndDate),
                focusItems: item.focusItems?.trim() || '',
                achievementStrategy: item.achievementStrategy?.trim() || '',
                thingsToGiveUp: item.thingsToGiveUp?.trim() || ''
              }
            });
          })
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
    console.error('RoadmapOtherPlan 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
