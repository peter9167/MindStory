import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { MonthlyPlanListResponse } from '@/types/time-management';

// GET /api/time-management/monthly-plans - 월간 계획 목록 조회
export async function GET(request: NextRequest): Promise<NextResponse<MonthlyPlanListResponse>> {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const month = url.searchParams.get('month');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const sessionId = url.searchParams.get('sessionId');

    // WHERE 조건 구성
    const whereClause: any = { userId: authResult.user.id };
    
    // 세션별 필터링 추가
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      // sessionId가 제공되지 않으면 sessionId가 null인 데이터만 (기존 데이터)
      whereClause.sessionId = null;
    }

    if (year && month) {
      // 특정 년월의 계획들 조회
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0);
      
      whereClause.date = {
        gte: startDate,
        lte: endDate,
      };
    } else if (dateFrom || dateTo) {
      // 날짜 범위로 조회
      whereClause.date = {};
      if (dateFrom) whereClause.date.gte = new Date(dateFrom);
      if (dateTo) whereClause.date.lte = new Date(dateTo);
    }

    const monthlyPlans = await prisma.monthlyPlan.findMany({
      where: whereClause,
      include: {
        dailyStudyPlan: {
          include: {
            learningAttitudes: true,
            subjectContents: true,
          },
        },
      },
      orderBy: {
        date: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      data: monthlyPlans,
    });

  } catch (error) {
    console.error('월간 계획 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/monthly-plans - 새 월간 계획 추가
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { 
      title, 
      date, 
      description, 
      backgroundColor, 
      borderColor,
      dailyStudyPlan,
      sessionId
    } = body;

    // 입력 검증
    if (!title || !date) {
      return NextResponse.json(
        { success: false, message: '제목과 날짜를 입력해주세요.' },
        { status: 400 }
      );
    }

    // 날짜 검증
    const planDate = new Date(date);
    if (isNaN(planDate.getTime())) {
      return NextResponse.json(
        { success: false, message: '올바른 날짜 형식을 입력해주세요.' },
        { status: 400 }
      );
    }

    // 트랜잭션으로 월간 계획과 일일 학습 계획을 함께 생성
    const monthlyPlan = await prisma.$transaction(async (prisma) => {
      // 월간 계획 생성
      const plan = await prisma.monthlyPlan.create({
        data: {
          userId: authResult.user!.id,
          sessionId: sessionId || null,
          title: title.trim(),
          date: planDate,
          description: description?.trim(),
          backgroundColor,
          borderColor,
        },
      });

      // 일일 학습 계획이 있다면 함께 생성
      if (dailyStudyPlan) {
        const studyPlan = await prisma.dailyStudyPlan.create({
          data: {
            monthlyPlanId: plan.id,
            meta: dailyStudyPlan.meta,
          },
        });

        // 학습 태도 데이터 생성
        if (dailyStudyPlan.attitudes && dailyStudyPlan.attitudes.length > 0) {
          await prisma.learningAttitude.createMany({
            data: dailyStudyPlan.attitudes.map((attitude: any) => ({
              dailyStudyPlanId: studyPlan.id,
              type: attitude.type,
              isChecked: attitude.isChecked || false,
              startTime: attitude.startTime,
              endTime: attitude.endTime,
            })),
          });
        }

        // 과목별 학습 내용 생성
        if (dailyStudyPlan.subjectContents && dailyStudyPlan.subjectContents.length > 0) {
          await prisma.subjectContent.createMany({
            data: dailyStudyPlan.subjectContents.map((content: any) => ({
              dailyStudyPlanId: studyPlan.id,
              subject: content.subject.trim(),
              content: content.content.trim(),
            })),
          });
        }
      }

      // 생성된 계획을 모든 관련 데이터와 함께 반환
      return prisma.monthlyPlan.findUnique({
        where: { id: plan.id },
        include: {
          dailyStudyPlan: {
            include: {
              learningAttitudes: true,
              subjectContents: true,
            },
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: monthlyPlan,
      message: '월간 계획이 성공적으로 생성되었습니다.',
    });

  } catch (error) {
    console.error('월간 계획 생성 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}