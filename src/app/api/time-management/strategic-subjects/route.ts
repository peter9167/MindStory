import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: 세션의 모든 StrategicSubject 조회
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
    const strategicSelectionId = searchParams.get('strategicSelectionId');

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

    // StrategicSubjectSelection 찾기 (strategicSelectionId 우선)
    const strategicSelection = strategicSelectionId
      ? await prisma.strategicSubjectSelection.findUnique({
          where: { id: strategicSelectionId }
        })
      : await prisma.strategicSubjectSelection.findFirst({
          where: {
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

    // StrategicSubject 조회
    const subjects = await prisma.strategicSubject.findMany({
      where: {
        strategicSelectionId: strategicSelection.id
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: subjects
    });

  } catch (error) {
    console.error('StrategicSubject 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/strategic-subjects
 * 전략과목 자동 저장 (Auto-save용)
 * 기존 데이터를 모두 삭제하고 새 데이터로 교체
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
    const { sessionId, data, strategicSelectionId } = body;

    console.log('[API] 📥 PUT /strategic-subjects 요청 받음:', {
      sessionId,
      strategicSelectionId,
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

    // Auto-save용: 검증 없이 데이터 그대로 저장 (불완전한 데이터도 허용)
    const validatedData = Array.isArray(data) ? data : [];
    console.log('[API] validatedData length:', validatedData.length);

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

    await prisma.$transaction(async (tx) => {
      // 1. StrategicSubjectSelection 찾기 또는 생성 (strategicSelectionId 우선)
      let strategicSelection = strategicSelectionId
        ? await tx.strategicSubjectSelection.findUnique({
            where: { id: strategicSelectionId }
          })
        : await tx.strategicSubjectSelection.findFirst({
            where: {
              sessionId
            }
          });

      if (!strategicSelection) {
        // StrategicSubjectSelection이 없으면 생성 (기본값으로)
        strategicSelection = await tx.strategicSubjectSelection.create({
          data: {
            id: strategicSelectionId || undefined,
            sessionId,
            gradeLevel: 1,
            semester: 1,
            examType: '',
            educationStage: '',
            ratingSystem: '',
            otherSubjectsText: null,
            totalScore: null
          }
        });
      }

      // 2. Upsert 패턴: 동시성 안전 + 변경분만 처리
      // 2-1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
      const clientIds = validatedData.map((item: any) => item.id);
      console.log('[API] 🗑️ deleteMany 실행:', {
        strategicSelectionId: strategicSelection.id,
        clientIds,
        clientIdsLength: clientIds.length,
        message: clientIds.length === 0 ? '모든 항목 삭제' : '서버에만 있는 항목 삭제'
      });
      const deleteResult = await tx.strategicSubject.deleteMany({
        where: {
          strategicSelectionId: strategicSelection.id,
          id: { notIn: clientIds }  // clientIds가 빈 배열이면 모든 항목 삭제
        }
      });
      console.log('[API] 🗑️ deleteMany 결과:', { deletedCount: deleteResult.count });

      // 2-2. Upsert: 존재하면 UPDATE, 없으면 CREATE (validatedData가 있을 때만)
      if (validatedData.length > 0) {
        await Promise.all(
          validatedData.map((item: any) =>
            tx.strategicSubject.upsert({
              where: { id: item.id },
              update: {
                subjectName: item.subjectName?.trim() || '',
                score: item.score != null ? String(item.score) : null,
                gradeLevel: item.gradeLevel?.trim() || '',
                grade: item.grade || null,
                semester: item.semester || null,
                examType: item.examType || null,
                tablePosition: item.tablePosition || 'left'
              },
              create: {
                id: item.id,  // 클라이언트 UUID
                strategicSelectionId: strategicSelection!.id,
                subjectName: item.subjectName?.trim() || '',
                score: item.score != null ? String(item.score) : null,
                gradeLevel: item.gradeLevel?.trim() || '',
                grade: item.grade || null,
                semester: item.semester || null,
                examType: item.examType || null,
                tablePosition: item.tablePosition || 'left'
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
    console.error('StrategicSubject 저장 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
