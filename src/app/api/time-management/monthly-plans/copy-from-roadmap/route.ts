import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { parseDateString } from '@/utils/dayjs';

/**
 * POST /api/time-management/monthly-plans/copy-from-roadmap
 * 학습 로드맵에서 월간 계획으로 복사 (수동 트리거, 현재 월 기준)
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

    // 1. 학습 로드맵의 DailySubjectStudy 조회 (userId 제거)
    const dailySubjectStudies = await prisma.dailySubjectStudy.findMany({
      where: {
        sessionId
      }
    });

    console.log(`[과목 복사] 전체 과목 수: ${dailySubjectStudies.length}`);
    console.log(`[과목 복사] 날짜가 설정된 과목 수: ${dailySubjectStudies.filter(s => s.studyDate && Array.isArray(s.studyDate) && s.studyDate.length > 0).length}`);

    if (dailySubjectStudies.length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 과목이 없습니다.'
      });
    }

    // 2. studyDate 배열을 flatten하여 날짜별로 그룹화 (현재 월 필터링 적용)
    const studiesByDate = dailySubjectStudies.reduce((acc, study) => {
      // studyDate 검증: 배열인지 확인
      if (!study.studyDate || !Array.isArray(study.studyDate)) {
        return acc;
      }

      study.studyDate.forEach((dateStr: any) => {
        // 날짜 타입 검증: string이어야 함
        if (typeof dateStr !== 'string' || !dateStr.trim()) {
          return;
        }

        // 날짜 형식 검증: YYYY-MM-DD 형식인지 확인
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(dateStr)) {
          return;
        }

        // 날짜 필터링 제거: 모든 날짜의 데이터 가져오기

        if (!acc[dateStr]) {
          acc[dateStr] = [];
        }
        acc[dateStr].push(study);
      });

      return acc;
    }, {} as Record<string, typeof dailySubjectStudies>);

    if (Object.keys(studiesByDate).length === 0) {
      return NextResponse.json({
        success: true,
        copied: 0,
        message: '학습 로드맵에 날짜가 설정된 과목이 없습니다.'
      });
    }

    let copiedCount = 0;
    let updatedCount = 0;

    // 3. 트랜잭션으로 월간 계획 생성/업데이트
    await prisma.$transaction(async (tx) => {
      for (const [dateStr, studies] of Object.entries(studiesByDate)) {
        // 날짜 파싱 (YYYY-MM-DD 형식) - dayjs 사용 (현재 locale)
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
        for (const study of studies) {
          // 기존 SubjectContent 찾기
          const existingContent = await tx.subjectContent.findFirst({
            where: {
              monthlyPlanId: monthlyPlan.id,
              sourceSubjectStudyId: study.id
            }
          });

          if (existingContent) {
            // 업데이트
            await tx.subjectContent.update({
              where: { id: existingContent.id },
              data: {
                subject: study.subject,
                textbook: study.textbook || null,
                publisher: study.publisher || null,
                learningContent: study.learningContent || null,
                allocatedDuration: study.allocatedDuration,
                displayColor: 'primary'
              }
            });
            updatedCount++;
          } else {
            // 생성
            await tx.subjectContent.create({
              data: {
                monthlyPlanId: monthlyPlan.id,
                subject: study.subject,
                textbook: study.textbook || null,
                publisher: study.publisher || null,
                learningContent: study.learningContent || null,
                allocatedDuration: study.allocatedDuration,
                sourceSubjectStudyId: study.id,
                displayColor: 'primary'
              }
            });
            copiedCount++;
          }
        }
      }
    });

    const totalCount = copiedCount + updatedCount;
    const message = [];
    if (copiedCount > 0) message.push(`${copiedCount}개 과목을 새로 추가`);
    if (updatedCount > 0) message.push(`${updatedCount}개 과목을 업데이트`);

    const resultMessage = message.length > 0 ? message.join(', ') + '했습니다.' : '변경 사항이 없습니다.';

    return NextResponse.json({
      success: true,
      copied: totalCount,
      message: resultMessage
    });

  } catch (error) {
    console.error('과목 복사 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
