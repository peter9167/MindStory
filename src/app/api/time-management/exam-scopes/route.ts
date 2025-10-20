import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: 세션의 모든 ExamScope 조회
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

    // StrategicSubjectSelection 찾기
    const strategicSelection = await prisma.strategicSubjectSelection.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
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

    const validatedData = Array.isArray(data) ? data : [];

    await prisma.$transaction(async (tx) => {
      let strategicSelection = await tx.strategicSubjectSelection.findFirst({
        where: {
          userId: authResult.user!.id,
          sessionId
        }
      });

      if (!strategicSelection) {
        strategicSelection = await tx.strategicSubjectSelection.create({
          data: {
            userId: authResult.user!.id,
            sessionId,
            gradeLevel: 1,
            semester: 1,
            examType: '',
            educationStage: '',
            ratingSystem: ''
          }
        });
      }

      if (validatedData.length > 0) {
        const clientIds = validatedData.map((item: any) => item.id);
        await tx.examScope.deleteMany({
          where: {
            strategicSelectionId: strategicSelection.id,
            id: { notIn: clientIds }
          }
        });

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
      } else {
        await tx.examScope.deleteMany({
          where: {
            strategicSelectionId: strategicSelection.id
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
    console.error('ExamScope 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
