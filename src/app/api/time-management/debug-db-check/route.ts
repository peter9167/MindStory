import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/debug-db-check - DB에 실제 저장된 데이터 확인 (디버깅용)
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');
    const userId = authResult.user.id;
    
    console.log('[DB 체크] 요청 정보:', { userId, sessionId });

    // DB에서 실제 데이터 조회
    const [
      studySubjects,
      weeklySchedules,
      monthlyPlans,
      weeklyPlanRows,
      allStudySubjects
    ] = await Promise.all([
      // 특정 세션의 학습 현황
      prisma.studySubject.findMany({
        where: { 
          userId,
          sessionId: sessionId 
        },
        orderBy: { createdAt: 'desc' }
      }),

      // 특정 세션의 주간 일정표
      prisma.weeklySchedule.findMany({
        where: { 
          userId,
          sessionId: sessionId 
        },
        orderBy: { createdAt: 'desc' }
      }),

      // 특정 세션의 월간 계획
      prisma.monthlyPlan.findMany({
        where: { 
          userId,
          sessionId: sessionId 
        },
        orderBy: { createdAt: 'desc' }
      }),

      // 특정 세션의 주간 계획 행
      prisma.weeklyPlanRow.findMany({
        where: { 
          userId,
          sessionId: sessionId 
        },
        orderBy: { createdAt: 'desc' }
      }),

      // 해당 유저의 모든 학습 현황 (세션 구분 없이)
      prisma.studySubject.findMany({
        where: { userId },
        select: {
          id: true,
          subject: true,
          sessionId: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const result = {
      userId,
      sessionId,
      timestamp: new Date().toISOString(),
      sessionData: {
        studySubjects: {
          count: studySubjects.length,
          data: studySubjects
        },
        weeklySchedules: {
          count: weeklySchedules.length,
          data: weeklySchedules
        },
        monthlyPlans: {
          count: monthlyPlans.length,
          data: monthlyPlans
        },
        weeklyPlanRows: {
          count: weeklyPlanRows.length,
          data: weeklyPlanRows
        }
      },
      allUserData: {
        studySubjects: {
          total: allStudySubjects.length,
          bySession: allStudySubjects.reduce((acc, item) => {
            const key = item.sessionId || 'null';
            acc[key] = (acc[key] || 0) + 1;
            return acc;
          }, {} as Record<string, number>),
          recentItems: allStudySubjects.slice(0, 10)
        }
      }
    };

    console.log('[DB 체크] 결과:', {
      sessionStudySubjects: studySubjects.length,
      totalStudySubjects: allStudySubjects.length,
      sessionDistribution: result.allUserData.studySubjects.bySession
    });

    return NextResponse.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('[DB 체크] 오류:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'DB 조회에 실패했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}