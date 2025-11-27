import { requireAuth } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { parseDateString } from '@/utils/dayjs';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/time-management/net-study-times
 * 날짜별 순공시간 조회
 * Note: NetStudyTime은 sessionId가 없는 전역 데이터로, 인증만 확인
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireAuth(req);
    if (authResult.error) return authResult.error;

    const searchParams = req.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const date = searchParams.get('date');

    // 단일 날짜 조회
    if (date) {
      const netStudyTime = await prisma.netStudyTime.findUnique({
        where: { date: parseDateString(date) }
      });
      return NextResponse.json({ success: true, data: netStudyTime });
    }

    // 날짜 범위 조회
    if (startDate && endDate) {
      const netStudyTimes = await prisma.netStudyTime.findMany({
        where: {
          date: {
            gte: parseDateString(startDate),
            lte: parseDateString(endDate)
          }
        },
        orderBy: { date: 'asc' }
      });
      return NextResponse.json({ success: true, data: netStudyTimes });
    }

    return NextResponse.json(
      { success: false, error: 'date 또는 startDate와 endDate를 제공해야 합니다.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('NetStudyTime 조회 실패:', error);
    return NextResponse.json(
      { success: false, error: 'NetStudyTime 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/net-study-times
 * 순공시간 저장 (Auto-save용)
 * Upsert 패턴: date가 unique key
 * Note: NetStudyTime은 sessionId가 없는 전역 데이터로, 인증만 확인
 */
export async function PUT(req: NextRequest) {
  try {
    const authResult = await requireAuth(req);
    if (authResult.error) return authResult.error;

    const body = await req.json();
    const { data } = body;

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { success: false, error: 'data는 배열이어야 합니다.' },
        { status: 400 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - 완료 버튼에서만 검증)

    const validatedData = Array.isArray(data) ? data : [];

    // Upsert: date를 unique key로 사용 (UTC 정오 기준 - timezone-safe)
    await Promise.all(
      validatedData.map((item: any) => {
        // YYYY-MM-DD 문자열을 UTC 정오로 파싱 (timezone-safe)
        const dateOnly = parseDateString(item.date);

        return prisma.netStudyTime.upsert({
          where: { date: dateOnly },
          update: {
            duration: item.duration || 0
          },
          create: {
            id: item.id,  // 클라이언트 UUID 사용
            duration: item.duration || 0,
            date: dateOnly
          }
        });
      })
    );

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('순공시간 저장 실패:', error);
    return NextResponse.json(
      { success: false, error: '순공시간 저장 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
