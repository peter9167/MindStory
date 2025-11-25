import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSessionAccess } from '@/lib/api-auth';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { FixedScheduleSettings } from '@/types/time-management';
import { parseDateString } from '@/utils/dayjs';

/**
 * GET /api/time-management/fixed-schedule-settings
 * 고정 스케줄 설정 목록 조회 (세션별 필터링 가능)
 */
export async function GET(request: NextRequest): Promise<NextResponse<{ success: boolean; data: FixedScheduleSettings[] }>> {
  try {
    // 쿼리 파라미터에서 sessionId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    // sessionId가 있으면 세션 접근 권한 확인
    if (sessionId) {
      const authResult = await requireSessionAccess(request, sessionId);
      if (authResult.error) return authResult.error;

      const userId = authResult.targetUserId!;

      const fixedScheduleSettings = await prisma.fixedScheduleSettings.findMany({
        where: { userId, sessionId },
        include: { timeSlots: true },
        orderBy: { createdAt: 'desc' }
      });

      return NextResponse.json({
        success: true,
        data: fixedScheduleSettings
      });
    }

    // sessionId가 없으면 기존 방식 (본인 데이터만)
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, data: [] },
        { status: 401 }
      );
    }

    const fixedScheduleSettings = await prisma.fixedScheduleSettings.findMany({
      where: { userId: authResult.user.id },
      include: { timeSlots: true },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: fixedScheduleSettings
    });

  } catch (error) {
    console.error('고정 스케줄 설정 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, data: [] },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/fixed-schedule-settings
 * 고정 스케줄 설정 저장 (Auto-save용)
 * Upsert 패턴: 클라이언트 UUID 사용
 */
export async function PUT(request: NextRequest): Promise<NextResponse> {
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

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    const validatedData = Array.isArray(data) ? data : [];

    // 트랜잭션으로 Upsert 처리
    await prisma.$transaction(async (tx) => {
      // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
      const clientIds = validatedData.map((item: any) => item.id);
      await tx.fixedScheduleSettings.deleteMany({
        where: {
          userId,
          sessionId,
          id: { notIn: clientIds }  // clientIds가 빈 배열이면 모든 항목 삭제
        }
      });

      // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE (validatedData가 있을 때만)
      if (validatedData.length > 0) {
        await Promise.all(
          validatedData.map((item: any) => {
            // 날짜 안전 파싱 헬퍼 (YYYY-MM-DD 및 ISO 형식 모두 지원)
            const safeParseDateOrNull = (dateStr: any): Date | null => {
              if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) {
                return null;
              }
              try {
                // ISO 형식 (YYYY-MM-DDTHH:mm:ss.sssZ)인 경우 Date로 변환 후 YYYY-MM-DD 추출
                if (dateStr.includes('T')) {
                  const isoDate = new Date(dateStr);
                  if (isNaN(isoDate.getTime())) return null;

                  // ISO Date를 YYYY-MM-DD 문자열로 변환 후 parseDateString 사용
                  const year = isoDate.getUTCFullYear();
                  const month = String(isoDate.getUTCMonth() + 1).padStart(2, '0');
                  const day = String(isoDate.getUTCDate()).padStart(2, '0');
                  const dateOnly = `${year}-${month}-${day}`;

                  return parseDateString(dateOnly);
                }

                // YYYY-MM-DD 형식은 기존 로직 사용
                const parsed = parseDateString(dateStr);
                return isNaN(parsed.getTime()) ? null : parsed;
              } catch {
                return null;
              }
            };

            return tx.fixedScheduleSettings.upsert({
              where: { id: item.id },
              update: {
                name: item.name?.trim() || '',
                startDate: safeParseDateOrNull(item.startDate),
                endDate: safeParseDateOrNull(item.endDate)
              },
              create: {
                id: item.id,  // 클라이언트 UUID 사용
                userId,
                sessionId,
                name: item.name?.trim() || '',
                startDate: safeParseDateOrNull(item.startDate),
                endDate: safeParseDateOrNull(item.endDate)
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
    console.error('고정 스케줄 설정 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}