import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: 세션의 모든 DailySubjectStudy 조회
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
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // DailySubjectStudy 조회 (userId 제거)
    const dailySubjectStudies = await prisma.dailySubjectStudy.findMany({
      where: {
        sessionId
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: dailySubjectStudies
    });

  } catch (error) {
    console.error('DailySubjectStudy 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/learning-roadmap/daily-subject-studies
 * DailySubjectStudy 전체 저장 (Auto-save용 Upsert 패턴)
 */
export async function PUT(request: NextRequest): Promise<NextResponse> {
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

    console.log('[API] 📥 PUT /daily-subject-studies 요청 받음:', {
      sessionId,
      dataLength: data?.length,
      data,
      timestamp: new Date().toISOString()
    });

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { success: false, message: 'data는 배열이어야 합니다.' },
        { status: 400 }
      );
    }

    // session 소유권 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId }
    });

    if (!session || session.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '세션에 대한 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - 완료 버튼에서만 검증)

    const validatedData = Array.isArray(data) ? data : [];

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    await prisma.$transaction(async (tx) => {
      // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
      const clientIds = validatedData.map((item: any) => item.id);
      console.log('[API] 🗑️ deleteMany 실행:', {
        sessionId,
        clientIds,
        clientIdsLength: clientIds.length,
        message: clientIds.length === 0 ? '모든 항목 삭제' : '서버에만 있는 항목 삭제'
      });
      const deleteResult = await tx.dailySubjectStudy.deleteMany({
        where: {
          sessionId,
          id: { notIn: clientIds }  // clientIds가 빈 배열이면 모든 항목 삭제
        }
      });
      console.log('[API] 🗑️ deleteMany 결과:', { deletedCount: deleteResult.count });

      // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE (validatedData가 있을 때만)
      if (validatedData.length > 0) {
        await Promise.all(
          validatedData.map((item: any) =>
            tx.dailySubjectStudy.upsert({
              where: { id: item.id },
              update: {
                subject: item.subject?.trim() || '',
                isCustomSubject: item.isCustomSubject ?? false,
                textbook: item.textbook?.trim() || '',
                publisher: item.publisher?.trim() || '',
                learningContent: item.learningContent?.trim() || '',
                studyChapters: item.studyChapters?.trim() || '',
                studyPages: item.studyPages?.trim() || '',
                allocatedDuration: item.allocatedDuration ?? null,
                dailyGoal: item.dailyGoal ?? null,
                studyDate: item.studyDate || []
              },
              create: {
                id: item.id,  // 클라이언트 UUID 사용
                sessionId,
                subject: item.subject?.trim() || '',
                isCustomSubject: item.isCustomSubject ?? false,
                textbook: item.textbook?.trim() || '',
                publisher: item.publisher?.trim() || '',
                learningContent: item.learningContent?.trim() || '',
                studyChapters: item.studyChapters?.trim() || '',
                studyPages: item.studyPages?.trim() || '',
                allocatedDuration: item.allocatedDuration ?? null,
                dailyGoal: item.dailyGoal ?? null,
                studyDate: item.studyDate || []
              }
            })
          )
        );
      }
    });

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('DailySubjectStudy 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
