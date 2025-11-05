import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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

    const studyGoal = await prisma.studyGoal.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
    });

    return NextResponse.json({
      success: true,
      data: studyGoal
    });

  } catch (error) {
    console.error('Study Goal 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      sessionId,
      sessionName,
      sessionGoal,
      sessionStartDate,
      sessionEndDate,
      targetRank,
      totalSubjectScore,
      strategicSubjectScore
    } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 기존 StudyGoal이 있는지 확인
    const existingGoal = await prisma.studyGoal.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId
      }
    });

    let studyGoal;

    if (existingGoal) {
      // 업데이트
      studyGoal = await prisma.studyGoal.update({
        where: { id: existingGoal.id },
        data: {
          sessionName: sessionName || '',
          sessionGoal: sessionGoal || '',
          sessionStartDate: sessionStartDate || '',
          sessionEndDate: sessionEndDate || '',
          targetRank: targetRank || '',
          totalSubjectScore: totalSubjectScore || '',
          strategicSubjectScore: strategicSubjectScore || ''
        }
      });
    } else {
      // 생성
      studyGoal = await prisma.studyGoal.create({
        data: {
          userId: authResult.user.id,
          sessionId,
          sessionName: sessionName || '',
          sessionGoal: sessionGoal || '',
          sessionStartDate: sessionStartDate || '',
          sessionEndDate: sessionEndDate || '',
          targetRank: targetRank || '',
          totalSubjectScore: totalSubjectScore || '',
          strategicSubjectScore: strategicSubjectScore || ''
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: studyGoal
    });

  } catch (error) {
    console.error('Study Goal 저장 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
