import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// PUT /api/time-management/monthly-plans/[id] - 월간 계획 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { subjectContents, ...monthlyPlanData } = body;

    // 기존 월간 계획 조회 및 권한 확인
    const existingPlan = await prisma.monthlyPlan.findUnique({
      where: { id },
      include: {
        subjectContents: true,
      },
    });

    if (!existingPlan) {
      return NextResponse.json(
        { success: false, message: '월간 계획을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (existingPlan.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 트랜잭션으로 월간 계획과 과목별 학습 내용을 함께 수정
    const updatedPlan = await prisma.$transaction(async (prisma) => {
      // 월간 계획 업데이트
      const plan = await prisma.monthlyPlan.update({
        where: { id },
        data: {
          ...(monthlyPlanData.date && { date: new Date(monthlyPlanData.date) }),
          ...(monthlyPlanData.studyAmount !== undefined && {
            studyAmount: monthlyPlanData.studyAmount?.trim() || null
          }),
          ...(monthlyPlanData.previewScore !== undefined && { previewScore: monthlyPlanData.previewScore || null }),
          ...(monthlyPlanData.noteScore !== undefined && { noteScore: monthlyPlanData.noteScore || null }),
          ...(monthlyPlanData.reviewScore !== undefined && { reviewScore: monthlyPlanData.reviewScore || null }),
          ...(monthlyPlanData.understandScore !== undefined && { understandScore: monthlyPlanData.understandScore || null }),
          ...(monthlyPlanData.rememberScore !== undefined && { rememberScore: monthlyPlanData.rememberScore || null }),
          ...(monthlyPlanData.mediaScore !== undefined && { mediaScore: monthlyPlanData.mediaScore || null }),
          ...(monthlyPlanData.reflection !== undefined && {
            reflection: monthlyPlanData.reflection?.trim() || null
          }),
        },
      });

      // 과목별 학습 내용 업데이트 (기존 것 삭제 후 재생성)
      if (subjectContents !== undefined) {
        // 기존 과목별 학습 내용 삭제
        await prisma.subjectContent.deleteMany({
          where: { monthlyPlanId: id },
        });

        // 새로운 과목별 학습 내용 생성
        if (subjectContents && subjectContents.length > 0) {
          await prisma.subjectContent.createMany({
            data: subjectContents.map((content: any, index: number) => ({
              monthlyPlanId: id,
              subject: content.subject.trim(),
              studyAmount: content.studyAmount?.trim() || null,
              executionOrder: content.executionOrder ?? index + 1,
              startTime: content.startTime || null,
              endTime: content.endTime || null,
            })),
          });
        }
      }

      // 업데이트된 계획 반환
      return prisma.monthlyPlan.findUnique({
        where: { id },
        include: {
          subjectContents: {
            orderBy: {
              executionOrder: 'asc',
            },
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: updatedPlan,
      message: '월간 계획이 수정되었습니다.',
    });

  } catch (error) {
    console.error('월간 계획 수정 오류:', error);
    return NextResponse.json(
      { success: false, message: '월간 계획 수정에 실패했습니다.' },
      { status: 500 }
    );
  }
}

// DELETE /api/time-management/monthly-plans/[id] - 월간 계획 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // 기존 월간 계획 조회 및 권한 확인
    const existingPlan = await prisma.monthlyPlan.findUnique({
      where: { id },
    });

    if (!existingPlan) {
      return NextResponse.json(
        { success: false, message: '월간 계획을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (existingPlan.userId !== authResult.user.id) {
      return NextResponse.json(
        { success: false, message: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // 관련된 일일 학습 계획도 함께 삭제 (CASCADE)
    await prisma.monthlyPlan.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: '월간 계획이 삭제되었습니다.',
    });

  } catch (error) {
    console.error('월간 계획 삭제 오류:', error);
    return NextResponse.json(
      { success: false, message: '월간 계획 삭제에 실패했습니다.' },
      { status: 500 }
    );
  }
}