import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// POST /api/time-management/test-batch-save - 배치 저장 테스트
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;
    const testSessionId = 'test-session-123';
    
    console.log('[테스트] 배치 저장 테스트 시작');
    
    // 테스트 데이터 준비
    const testData = {
      sessionId: testSessionId,
      studySubjects: [
        {
          subject: '테스트 수학',
          textbook: '테스트 교재',
          purpose: '테스트 목적',
          priority: 'HIGH',
          weeklyHours: 5,
          periodStartDate: new Date('2024-01-01'),
          periodEndDate: new Date('2024-12-31'),
          rolePerformance: '테스트 중'
        }
      ]
    };

    console.log('[테스트] 저장할 데이터:', testData);

    // 배치 저장 로직 실행
    const result = await prisma.$transaction(async (prisma) => {
      const results: any = {};

      // 기존 테스트 데이터 삭제
      await prisma.studySubject.deleteMany({
        where: {
          userId: userId,
          sessionId: testSessionId
        }
      });

      // 새 데이터 생성
      const createdSubjects = await Promise.all(
        testData.studySubjects.map((subject: any) =>
          prisma.studySubject.create({
            data: {
              userId: userId,
              sessionId: testSessionId,
              subject: subject.subject,
              textbook: subject.textbook,
              purpose: subject.purpose,
              priority: subject.priority,
              weeklyHours: subject.weeklyHours,
              periodStartDate: subject.periodStartDate,
              periodEndDate: subject.periodEndDate,
              rolePerformance: subject.rolePerformance,
            }
          })
        )
      );

      results.studySubjects = createdSubjects;
      return results;
    });

    console.log('[테스트] 저장 결과:', result);

    // 저장된 데이터 다시 조회해서 확인
    const savedData = await prisma.studySubject.findMany({
      where: {
        userId: userId,
        sessionId: testSessionId
      }
    });

    console.log('[테스트] 저장 후 재조회 결과:', savedData);

    return NextResponse.json({
      success: true,
      message: '배치 저장 테스트 완료',
      data: {
        savedCount: result.studySubjects?.length || 0,
        verificationCount: savedData.length,
        savedData: savedData
      }
    });

  } catch (error) {
    console.error('[테스트] 배치 저장 테스트 실패:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: '배치 저장 테스트에 실패했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}