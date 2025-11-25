import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSessionAccess } from '@/lib/api-auth';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { StudySubjectListResponse } from '@/types/time-management';
/**
 * GET /api/time-management/study-subjects
 * 학습 현황 목록 조회
 */
export async function GET(request: NextRequest): Promise<NextResponse<StudySubjectListResponse>> {
  try {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    // sessionId가 있으면 세션 접근 권한 확인
    if (sessionId) {
      const authResult = await requireSessionAccess(request, sessionId);
      if (authResult.error) return authResult.error as NextResponse<StudySubjectListResponse>;

      const userId = authResult.targetUserId!;

      const studySubjects = await prisma.studySubject.findMany({
        where: { userId, sessionId },
        orderBy: { createdAt: 'asc' },
      });

      return NextResponse.json({
        success: true,
        data: studySubjects,
      });
    }

    // sessionId가 없으면 기존 방식 (본인 데이터만)
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const studySubjects = await prisma.studySubject.findMany({
      where: { userId: authResult.user.id, sessionId: null },
      orderBy: { createdAt: 'asc' },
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
    const body = await request.json();
    const { sessionId, data } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    const userId = authResult.targetUserId!;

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
            userId,
            sessionId,
            id: { notIn: clientIds }
          }
        });

        // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
        await Promise.all(
          validatedData.map((item: any) =>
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
                learningPeriod: item.learningPeriod || null
              },
              create: {
                id: item.id,  // 클라이언트 UUID 사용
                user: {
                  connect: { id: userId }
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
                learningPeriod: item.learningPeriod || null
              }
            })
          )
        );
      } else {
        // 빈 배열일 때 전체 삭제
        await tx.studySubject.deleteMany({
          where: {
            userId,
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

