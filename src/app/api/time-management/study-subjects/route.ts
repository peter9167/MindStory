import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { StudySubjectListResponse } from '@/types/time-management';
/**
 * GET /api/time-management/study-subjects
 * 학습 현황 목록 조회
 */
export async function GET(request: NextRequest): Promise<NextResponse<StudySubjectListResponse>> {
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

    // DB 쿼리 조건 구성
    const whereClause: { userId: string; sessionId?: string | null } = { 
      userId: authResult.user.id
    };
    
    if (sessionId) {
      whereClause.sessionId = sessionId;
    } else {
      whereClause.sessionId = null;
    }

    const studySubjects = await prisma.studySubject.findMany({
      where: whereClause,
      orderBy: {
        sortOrder: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      data: studySubjects,
    });

  } catch (error) {
    console.error('학습 현황 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/study-subjects
 * 학습 현황 전체 저장 (Auto-save용)
 * 기존 데이터를 모두 삭제하고 새 데이터로 교체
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

    // Auto-save용: 검증 없이 데이터 그대로 저장
    // (불완전한 데이터도 저장 가능 - 완료 버튼에서만 검증)

    // Upsert 패턴: 동시성 안전 + 클라이언트 UUID 사용
    const validatedData = Array.isArray(data) ? data : [];

    // 트랜잭션으로 Upsert 처리
    await prisma.$transaction(async (tx) => {
      if (validatedData.length > 0) {
        // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
        const clientIds = validatedData.map((item: any) => item.id);
        await tx.studySubject.deleteMany({
          where: {
            userId: authResult.user!.id,
            sessionId,
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          validatedData.map((item: any, index: number) =>
            tx.studySubject.upsert({
              where: { id: item.id },
              update: {
                subject: item.subject?.trim() || '',
                textbookName: item.textbookName?.trim() || '',
                publisher: item.publisher?.trim() || null,
                purpose: item.purpose?.trim() || '',
                priority: item.priority || null,
                weeklyHours: item.weeklyHours || null,
                rolePerformance: item.rolePerformance?.trim() || null,
                learningPeriod: item.learningPeriod || null,
                sortOrder: item.sortOrder ?? index
              },
              create: {
                id: item.id,  // 클라이언트 UUID 사용
                user: {
                  connect: { id: authResult.user!.id }
                },
                session: sessionId ? {
                  connect: { id: sessionId }
                } : undefined,
                subject: item.subject?.trim() || '',
                textbookName: item.textbookName?.trim() || '',
                publisher: item.publisher?.trim() || null,
                purpose: item.purpose?.trim() || '',
                priority: item.priority || null,
                weeklyHours: item.weeklyHours || null,
                rolePerformance: item.rolePerformance?.trim() || null,
                learningPeriod: item.learningPeriod || null,
                sortOrder: item.sortOrder ?? index
              }
            })
          )
        );
      } else {
        // 빈 배열일 때 전체 삭제
        await tx.studySubject.deleteMany({
          where: {
            userId: authResult.user!.id,
            sessionId
          }
        });
      }
    });

    return NextResponse.json({
      success: true,
      message: '저장되었습니다.',
      count: validatedData.length
    });

  } catch (error) {
    console.error('학습 현황 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

