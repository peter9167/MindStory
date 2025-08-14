import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import type { StudySubjectResponse } from '@/types/time-management';

// GET /api/time-management/study-subjects/[id] - 특정 학습 현황 조회
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<StudySubjectResponse>> {
  try {
    const { id } = await params;
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const studySubject = await prisma.studySubject.findFirst({
      where: {
        id,
        userId: authResult.user.id,
      },
    });

    if (!studySubject) {
      return NextResponse.json(
        { success: false, message: '학습 현황을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: studySubject,
    });

  } catch (error) {
    console.error('학습 현황 조회 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// PUT /api/time-management/study-subjects/[id] - 학습 현황 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<StudySubjectResponse>> {
  try {
    const { id } = await params;
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // 기존 학습 현황 확인
    const existingSubject = await prisma.studySubject.findFirst({
      where: {
        id,
        userId: authResult.user.id,
      },
    });

    if (!existingSubject) {
      return NextResponse.json(
        { success: false, message: '학습 현황을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { subject, textbook, purpose, priority, weeklyHours, period, rolePerformance } = body;

    // 입력 검증
    if (subject !== undefined && !subject.trim()) {
      return NextResponse.json(
        { success: false, message: '과목명을 입력해주세요.' },
        { status: 400 }
      );
    }

    if (weeklyHours !== undefined && weeklyHours < 0) {
      return NextResponse.json(
        { success: false, message: '주간 시간은 0 이상이어야 합니다.' },
        { status: 400 }
      );
    }

    // 우선순위 값 검증
    if (priority !== undefined) {
      const validPriorities = ['HIGH', 'MEDIUM', 'LOW'];
      if (!validPriorities.includes(priority)) {
        return NextResponse.json(
          { success: false, message: '올바른 우선순위를 입력해주세요.' },
          { status: 400 }
        );
      }
    }

    // 업데이트할 데이터 준비
    const updateData: any = {};
    if (subject !== undefined) updateData.subject = subject.trim();
    if (textbook !== undefined) updateData.textbook = textbook.trim();
    if (purpose !== undefined) updateData.purpose = purpose.trim();
    if (priority !== undefined) updateData.priority = priority;
    if (weeklyHours !== undefined) updateData.weeklyHours = parseInt(weeklyHours);
    if (period !== undefined) updateData.period = period.trim();
    if (rolePerformance !== undefined) updateData.rolePerformance = rolePerformance.trim();

    const updatedSubject = await prisma.studySubject.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: updatedSubject,
      message: '학습 현황이 성공적으로 수정되었습니다.',
    });

  } catch (error) {
    console.error('학습 현황 수정 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// DELETE /api/time-management/study-subjects/[id] - 학습 현황 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<{ success: boolean; message: string }>> {
  try {
    const { id } = await params;
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // 기존 학습 현황 확인
    const existingSubject = await prisma.studySubject.findFirst({
      where: {
        id,
        userId: authResult.user.id,
      },
    });

    if (!existingSubject) {
      return NextResponse.json(
        { success: false, message: '학습 현황을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    await prisma.studySubject.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: '학습 현황이 성공적으로 삭제되었습니다.',
    });

  } catch (error) {
    console.error('학습 현황 삭제 중 오류:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}