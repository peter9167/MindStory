import { NextRequest, NextResponse } from 'next/server';
import { requireSessionAccess } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

// GET: 세션의 모든 ExamScope 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const strategicSelectionId = searchParams.get('strategicSelectionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    // StrategicSubjectSelection 찾기 (strategicSelectionId 우선)
    const strategicSelection = strategicSelectionId
      ? await prisma.strategicSubjectSelection.findUnique({
          where: { id: strategicSelectionId }
        })
      : await prisma.strategicSubjectSelection.findFirst({
          where: {
            sessionId
          },
          orderBy: { updatedAt: 'desc' }
        });

    if (!strategicSelection) {
      // 없으면 빈 배열 반환
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    // ExamScope 조회
    const scopes = await prisma.examScope.findMany({
      where: {
        strategicSelectionId: strategicSelection.id
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: scopes
    });

  } catch (error) {
    console.error('ExamScope 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/exam-scopes
 * 시험 범위 자동 저장 (Auto-save용)
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, data, strategicSelectionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    const validatedData = Array.isArray(data) ? data : [];

    await prisma.$transaction(async (tx) => {
      // StrategicSubjectSelection upsert (race condition 방지를 위한 에러 처리)
      let strategicSelection;
      try {
        strategicSelection = await tx.strategicSubjectSelection.upsert({
          where: { sessionId },
          update: {}, // 이미 존재하면 아무것도 업데이트하지 않음
          create: {
            sessionId,
            gradeLevel: 1,
            semester: 1,
            examType: '',
            educationStage: '',
            ratingSystem: '',
            otherSubjectsText: null,
            totalScore: null
          },
          select: { id: true }
        });
      } catch (error: unknown) {
        // P2002: Unique constraint failed - 다른 트랜잭션이 먼저 생성함
        if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
          strategicSelection = await tx.strategicSubjectSelection.findUnique({
            where: { sessionId },
            select: { id: true }
          });
          if (!strategicSelection) {
            throw new Error('StrategicSubjectSelection을 찾을 수 없습니다.');
          }
        } else {
          throw error;
        }
      }

      // 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
      const clientIds = validatedData.map((item: any) => item.id);
      await tx.examScope.deleteMany({
        where: {
          strategicSelectionId: strategicSelection.id,
          id: { notIn: clientIds }  // clientIds가 빈 배열이면 모든 항목 삭제
        }
      });

      // Upsert: validatedData가 있을 때만
      if (validatedData.length > 0) {
        await Promise.all(
          validatedData.map((item: any) =>
            tx.examScope.upsert({
              where: { id: item.id },
              update: {
                subjectName: item.subjectName?.trim() || '',
                expectedScope: item.expectedScope?.trim() || '',
                pageCount: item.pageCount || null,
                studyMaterials: item.studyMaterials?.trim() || null
              },
              create: {
                id: item.id,
                strategicSelectionId: strategicSelection!.id,
                subjectName: item.subjectName?.trim() || '',
                expectedScope: item.expectedScope?.trim() || '',
                pageCount: item.pageCount || null,
                studyMaterials: item.studyMaterials?.trim() || null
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
    console.error('ExamScope 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
