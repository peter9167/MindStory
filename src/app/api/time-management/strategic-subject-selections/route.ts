import { NextRequest, NextResponse } from 'next/server';
import { requireSessionAccess } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

// GET: StrategicSubjectSelection 조회 (모든 관련 데이터 포함)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const includeAll = searchParams.get('includeAll') === 'true';

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    // includeAll=true면 모든 관련 데이터를 한 번에 조회 (배치 로드)
    if (includeAll) {
      const selection = await prisma.strategicSubjectSelection.findFirst({
        where: {
          sessionId
        },
        include: {
          strategicSubjects: {
            orderBy: { createdAt: 'asc' }
          },
          strategicSubjectPlans: {
            orderBy: { createdAt: 'asc' }
          },
          otherSubjects: {
            orderBy: { createdAt: 'asc' }
          },
          examScopes: {
            orderBy: { createdAt: 'asc' }
          }
        },
        // 가장 최근에 업데이트된 selection 반환 (데이터가 있는 것일 가능성 높음)
        orderBy: { updatedAt: 'desc' }
      });

      return NextResponse.json({
        success: true,
        data: selection ? {
          ...selection,
          strategicSubjects: selection.strategicSubjects || [],
          strategicSubjectPlans: selection.strategicSubjectPlans || [],
          otherSubjects: selection.otherSubjects || [],
          examScopes: selection.examScopes || []
        } : null
      });
    }

    // 기본: 기본 정보만 조회
    const selection = await prisma.strategicSubjectSelection.findFirst({
      where: {
        sessionId
      },
      orderBy: { updatedAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: selection
    });

  } catch (error) {
    console.error('StrategicSubjectSelection 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// POST: StrategicSubjectSelection 생성 또는 수정 (완료 버튼용)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, gradeLevel, semester, examType, educationStage, ratingSystem } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 세션 접근 권한 확인 (소유자 또는 Teacher/Admin)
    const authResult = await requireSessionAccess(request, sessionId);
    if (authResult.error) return authResult.error;

    // upsert로 원자적 처리 (race condition 방지)
    let selection;
    try {
      selection = await prisma.strategicSubjectSelection.upsert({
        where: { sessionId },
        update: {
          gradeLevel,
          semester,
          examType,
          educationStage,
          ratingSystem
        },
        create: {
          sessionId,
          gradeLevel,
          semester,
          examType,
          educationStage,
          ratingSystem
        }
      });
    } catch (error: unknown) {
      // P2002: Unique constraint failed - 다른 트랜잭션이 먼저 생성함
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
        // 이미 존재하므로 update로 재시도
        const existing = await prisma.strategicSubjectSelection.findUnique({
          where: { sessionId }
        });
        if (existing) {
          selection = await prisma.strategicSubjectSelection.update({
            where: { id: existing.id },
            data: {
              gradeLevel,
              semester,
              examType,
              educationStage,
              ratingSystem
            }
          });
        } else {
          throw new Error('StrategicSubjectSelection을 찾을 수 없습니다.');
        }
      } else {
        throw error;
      }
    }

    return NextResponse.json({
      success: true,
      data: selection,
      message: existing ? '전략과목 선정 기본 정보가 수정되었습니다.' : '전략과목 선정 기본 정보가 생성되었습니다.'
    });

  } catch (error) {
    console.error('StrategicSubjectSelection 저장 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/time-management/strategic-subject-selections
 * 전략과목 선정 기본 정보 자동 저장 (Auto-save용)
 * 검증 없이 데이터 그대로 저장
 */
export async function PUT(request: NextRequest) {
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

    // Auto-save용: 검증 없이 데이터 그대로 저장 (불완전한 데이터도 허용)
    const { gradeLevel, semester, examType, educationStage, ratingSystem, otherSubjectsText, totalScore } = data || {};

    // upsert로 원자적 처리 (sessionId가 unique이므로 race condition 방지)
    const selection = await prisma.strategicSubjectSelection.upsert({
      where: { sessionId },
      update: {
        gradeLevel: gradeLevel || 1,
        semester: semester || 1,
        examType: examType || '',
        educationStage: educationStage || '',
        ratingSystem: ratingSystem || '',
        otherSubjectsText: otherSubjectsText || null,
        totalScore: totalScore || null
      },
      create: {
        sessionId,
        gradeLevel: gradeLevel || 1,
        semester: semester || 1,
        examType: examType || '',
        educationStage: educationStage || '',
        ratingSystem: ratingSystem || '',
        otherSubjectsText: otherSubjectsText || null,
        totalScore: totalScore || null
      }
    });

    return NextResponse.json({
      success: true,
      data: selection,
      message: '저장되었습니다.'
    });

  } catch (error) {
    console.error('StrategicSubjectSelection Auto-save 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
