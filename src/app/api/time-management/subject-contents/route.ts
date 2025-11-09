import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

/**
 * SubjectContent 전체 조회 (GET)
 * sessionId로 필터링
 */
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
      return NextResponse.json({ success: false, message: 'sessionId 필요' }, { status: 400 });
    }

    const userId = authResult.user.id;

    // 해당 세션의 모든 SubjectContent 조회
    const subjectContents = await prisma.subjectContent.findMany({
      where: {
        monthlyPlan: {
          userId,
          sessionId
        }
      },
      orderBy: [
        { monthlyPlanId: 'asc' },
        { createdAt: 'asc' }
      ]
    });

    return NextResponse.json({
      success: true,
      data: subjectContents
    });
  } catch (error) {
    console.error('SubjectContent 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '조회 실패' },
      { status: 500 }
    );
  }
}

/**
 * SubjectContent 일괄 저장 (PUT)
 * Upsert 패턴 사용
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

    if (!sessionId || !Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'sessionId와 data 배열 필요' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // 트랜잭션으로 처리
    await prisma.$transaction(async (tx) => {
      if (data.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터 삭제
        const clientIds = data.map(item => item.id);
        await tx.subjectContent.deleteMany({
          where: {
            monthlyPlan: {
              userId,
              sessionId
            },
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          data.map(item =>
            tx.subjectContent.upsert({
              where: { id: item.id },
              update: {
                subject: item.subject?.trim() || '',
                textbook: item.textbook?.trim() || null,
                publisher: item.publisher?.trim() || null,
                learningContent: item.learningContent?.trim() || null,
                chapter: item.chapter?.trim() || null,
                pages: item.pages?.trim() || null,
                allocatedDuration: item.allocatedDuration ?? null,
                sourceSubjectStudyId: item.sourceSubjectStudyId || null,
                sourceRoadmapOtherPlanId: item.sourceRoadmapOtherPlanId || null,
                planContent: item.planContent?.trim() || null,
                expectedPeriodStartDate: item.expectedPeriodStartDate || null,
                expectedPeriodEndDate: item.expectedPeriodEndDate || null,
                focusItems: item.focusItems?.trim() || null,
                achievementStrategy: item.achievementStrategy?.trim() || null,
                thingsToGiveUp: item.thingsToGiveUp?.trim() || null,
                displayColor: item.displayColor?.trim() || null,
                date: item.date || null
              },
              create: {
                id: item.id,
                monthlyPlanId: item.monthlyPlanId,
                subject: item.subject?.trim() || '',
                textbook: item.textbook?.trim() || null,
                publisher: item.publisher?.trim() || null,
                learningContent: item.learningContent?.trim() || null,
                chapter: item.chapter?.trim() || null,
                pages: item.pages?.trim() || null,
                allocatedDuration: item.allocatedDuration ?? null,
                sourceSubjectStudyId: item.sourceSubjectStudyId || null,
                sourceRoadmapOtherPlanId: item.sourceRoadmapOtherPlanId || null,
                planContent: item.planContent?.trim() || null,
                expectedPeriodStartDate: item.expectedPeriodStartDate || null,
                expectedPeriodEndDate: item.expectedPeriodEndDate || null,
                focusItems: item.focusItems?.trim() || null,
                achievementStrategy: item.achievementStrategy?.trim() || null,
                thingsToGiveUp: item.thingsToGiveUp?.trim() || null,
                displayColor: item.displayColor?.trim() || null,
                date: item.date || null
              }
            })
          )
        );
      } else {
        // 데이터가 없으면 전체 삭제
        await tx.subjectContent.deleteMany({
          where: {
            monthlyPlan: {
              userId,
              sessionId
            }
          }
        });
      }
    });

    return NextResponse.json({
      success: true,
      message: 'SubjectContent 저장 완료'
    });
  } catch (error) {
    console.error('SubjectContent 저장 실패:', error);
    return NextResponse.json(
      { success: false, message: '저장 실패' },
      { status: 500 }
    );
  }
}
