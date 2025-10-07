import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/time-management/net-study-times
 * 날짜별 순공시간 조회
 */
export async function GET(req: NextRequest) {
	try {
		const authResult = await verifyTokenFromRequest(req);
		if (!authResult.success || !authResult.user) {
			return NextResponse.json({ success: false, error: authResult.error }, { status: 401 });
		}

		const searchParams = req.nextUrl.searchParams;
		const startDate = searchParams.get('startDate');
		const endDate = searchParams.get('endDate');
		const date = searchParams.get('date');

		// 단일 날짜 조회
		if (date) {
			const netStudyTime = await prisma.netStudyTime.findUnique({
				where: { date: new Date(date) }
			});
			return NextResponse.json({ success: true, data: netStudyTime });
		}

		// 날짜 범위 조회
		if (startDate && endDate) {
			const netStudyTimes = await prisma.netStudyTime.findMany({
				where: {
					date: {
						gte: new Date(startDate),
						lte: new Date(endDate)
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
