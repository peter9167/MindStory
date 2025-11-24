import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/monthly-plans/copy-meta-cognition-from-roadmap
 * 학습 로드맵의 "메타인지"에서 월간 계획으로 복사 (수동 트리거, 현재 월 기준)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { sessionId, month } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== userId) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 1. 학습 로드맵의 MetaCognition 조회 (userId 제거)
    const metaCognitions = await prisma.metaCognition.findMany({
      where: {
        sessionId
      }
    });

    if (metaCognitions.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 메타인지가 없습니다.'
      });
    }

    // 2. studyDate 배열을 flatten하여 날짜별로 그룹화 (현재 월 필터링 적용)
    const cognitionsByDate = metaCognitions.reduce((acc, cognition) => {
      // studyDate는 string[] 형식
      if (!cognition.studyDate || !Array.isArray(cognition.studyDate)) {
        return acc;
      }

      cognition.studyDate.forEach((dateStr: string) => {
        // month 필터링: 예) month="2025-11"이면 "2025-11-XX" 날짜만 필터링
        if (month && !dateStr.startsWith(month)) {
          return;
        }

        if (!acc[dateStr]) {
          acc[dateStr] = [];
        }
        acc[dateStr].push(cognition);
      });

      return acc;
    }, {} as Record<string, typeof metaCognitions>);

    if (Object.keys(cognitionsByDate).length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: month
          ? `${month}월에 해당하는 메타인지가 없습니다.`
          : '학습 로드맵에 날짜가 설정된 메타인지가 없습니다.'
      });
    }

    let copiedCount = 0;
    let updatedCount = 0;

    // 3. 트랜잭션으로 월간 계획 생성/업데이트
    await prisma.$transaction(async (tx) => {
      for (const [dateStr, cognitions] of Object.entries(cognitionsByDate)) {
        // 날짜 파싱 (YYYY-MM-DD 형식)
        const date = parseDateString(dateStr);

        // 해당 날짜의 MonthlyPlan 찾기 또는 생성
        let monthlyPlan = await tx.monthlyPlan.findFirst({
          where: {
            userId,
            sessionId,
            date
          }
        });

        if (!monthlyPlan) {
          monthlyPlan = await tx.monthlyPlan.create({
            data: {
              userId,
              sessionId,
              date
            }
          });
        }

        // SubjectContent 생성 또는 업데이트 (중복 시 업데이트)
        for (const cognition of cognitions) {
          // 기존 SubjectContent 찾기
          const existingContent = await tx.subjectContent.findFirst({
            where: {
              monthlyPlanId: monthlyPlan.id,
              sourceMetaCognitionId: cognition.id
            }
          });

          if (existingContent) {
            // 업데이트
            await tx.subjectContent.update({
              where: { id: existingContent.id },
              data: {
                subject: cognition.content || '',  // content를 subject로 사용
                planContent: cognition.content || '',
                expectedPeriodStartDate: cognition.expectedPeriodStartDate,
                expectedPeriodEndDate: cognition.expectedPeriodEndDate,
                focusItems: cognition.focusItems || '',
                achievementStrategy: cognition.achievementStrategy || '',
                thingsToGiveUp: cognition.thingsToGiveUp || '',
                displayColor: 'orange'
              }
            });
            updatedCount++;
          } else {
            // 생성
            await tx.subjectContent.create({
              data: {
                monthlyPlanId: monthlyPlan.id,
                subject: cognition.content || '',  // content를 subject로 사용
                planContent: cognition.content || '',
                expectedPeriodStartDate: cognition.expectedPeriodStartDate,
                expectedPeriodEndDate: cognition.expectedPeriodEndDate,
                focusItems: cognition.focusItems || '',
                achievementStrategy: cognition.achievementStrategy || '',
                thingsToGiveUp: cognition.thingsToGiveUp || '',
                sourceMetaCognitionId: cognition.id,
                displayColor: 'orange'
              }
            });
            copiedCount++;
          }
        }
      }
    });

    const totalCount = copiedCount + updatedCount;
    const message = [];
    if (copiedCount > 0) message.push(`${copiedCount}개 메타인지를 새로 추가`);
    if (updatedCount > 0) message.push(`${updatedCount}개 메타인지를 업데이트`);

    const resultMessage = message.length > 0 ? message.join(', ') + '했습니다.' : '변경 사항이 없습니다.';

    return NextResponse.json({
      success: true,
      copied: totalCount,
      message: resultMessage
    });

  } catch (error) {
    console.error('메타인지 복사 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
