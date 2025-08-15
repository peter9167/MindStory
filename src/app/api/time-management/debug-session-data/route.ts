import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/debug-session-data - 세션별 데이터 분포 확인 (디버깅용)
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;
    
    // 각 테이블별 sessionId 분포 조회
    const [
      studySubjectsStats,
      weeklySchedulesStats,
      monthlyPlansStats,
      weeklyPlanRowsStats,
      allSessions
    ] = await Promise.all([
      // 학습 현황 세션별 분포
      prisma.studySubject.groupBy({
        by: ['sessionId'],
        where: { userId },
        _count: { id: true }
      }),

      // 주간 일정표 세션별 분포
      prisma.weeklySchedule.groupBy({
        by: ['sessionId'],
        where: { userId },
        _count: { id: true }
      }),

      // 월간 계획 세션별 분포
      prisma.monthlyPlan.groupBy({
        by: ['sessionId'],
        where: { userId },
        _count: { id: true }
      }),

      // 주간 계획 행 세션별 분포
      prisma.weeklyPlanRow.groupBy({
        by: ['sessionId'],
        where: { userId },
        _count: { id: true }
      }),

      // 모든 세션 목록
      prisma.timeManagementSession.findMany({
        where: { userId },
        select: {
          id: true,
          sessionName: true,
          createdAt: true
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const result = {
      userId,
      sessions: allSessions,
      dataDistribution: {
        studySubjects: studySubjectsStats.map(stat => ({
          sessionId: stat.sessionId || 'null',
          count: stat._count.id
        })),
        weeklySchedules: weeklySchedulesStats.map(stat => ({
          sessionId: stat.sessionId || 'null',
          count: stat._count.id
        })),
        monthlyPlans: monthlyPlansStats.map(stat => ({
          sessionId: stat.sessionId || 'null',
          count: stat._count.id
        })),
        weeklyPlanRows: weeklyPlanRowsStats.map(stat => ({
          sessionId: stat.sessionId || 'null',
          count: stat._count.id
        }))
      }
    };

    return NextResponse.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('[디버그] 세션 데이터 분석 실패:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: '세션 데이터 분석에 실패했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}