import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSessionAccess } from '@/lib/api-auth';

// GET /api/time-management/batch-load - 세션의 모든 데이터를 한 번에 로드
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    const userId = authResult.targetUserId!;  // 세션 소유자의 userId

    // 병렬로 모든 데이터 조회
    const [
      studySubjects,
      weeklySchedules,
      monthlyPlans,
      session
    ] = await Promise.all([
      // 학습 현황
      prisma.studySubject.findMany({
        where: {
          userId,
          sessionId
        },
        orderBy: { createdAt: 'desc' }
      }),

      // 주간 일정표 (시간 슬롯 포함)
      prisma.fixedScheduleSettings.findMany({
        where: {
          userId,
          sessionId
        },
        include: {
          timeSlots: {
            orderBy: [
              { day: 'asc' },
              { startTime: 'asc' }
            ]
          }
        },
        orderBy: { createdAt: 'desc' }
      }),

      // 월간 계획 (일일 학습 계획 포함)
      prisma.monthlyPlan.findMany({
        where: {
          userId,
          sessionId
        },
        include: {
          dailyStudyPlan: {
            include: {
              subjectContents: true,
            }
          }
        },
        orderBy: { date: 'asc' }
      }),

      // 세션 정보
      prisma.timeManagementSession.findUnique({
        where: { id: sessionId }
      })
    ]);

    const result = {
      session,
      studySubjects,
      weeklySchedules,
      monthlyPlans,
      summary: {
        studySubjectsCount: studySubjects.length,
        weeklySchedulesCount: weeklySchedules.length,
        monthlyPlansCount: monthlyPlans.length,
        totalItems: studySubjects.length + weeklySchedules.length + monthlyPlans.length
      }
    };

    // console.log('[배치 로드] 성공:', result.summary);

    return NextResponse.json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error('[배치 로드] 오류:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: '배치 로드 중 오류가 발생했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}