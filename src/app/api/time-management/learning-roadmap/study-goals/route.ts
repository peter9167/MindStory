import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { parseDateString } from '@/utils/dayjs';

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

    // 날짜 필드를 YYYY-MM-DD 문자열로 변환
    const formattedGoal = studyGoal ? {
      ...studyGoal,
      sessionStartDate: studyGoal.sessionStartDate
        ? studyGoal.sessionStartDate.toISOString().split('T')[0]
        : '',
      sessionEndDate: studyGoal.sessionEndDate
        ? studyGoal.sessionEndDate.toISOString().split('T')[0]
        : '',
    } : null;

    return NextResponse.json({
      success: true,
      data: formattedGoal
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

    // 날짜 문자열을 Date 객체로 파싱
    const safeParseDateOrNull = (dateStr: any): Date | null => {
      if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) {
        return null;
      }
      try {
        const parsed = parseDateString(dateStr);
        return isNaN(parsed.getTime()) ? null : parsed;
      } catch {
        return null;
      }
    };

    let studyGoal;

    if (existingGoal) {
      // 업데이트
      studyGoal = await prisma.studyGoal.update({
        where: { id: existingGoal.id },
        data: {
          sessionName: sessionName || '',
          sessionGoal: sessionGoal || '',
          sessionStartDate: safeParseDateOrNull(sessionStartDate),
          sessionEndDate: safeParseDateOrNull(sessionEndDate),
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
          sessionStartDate: safeParseDateOrNull(sessionStartDate),
          sessionEndDate: safeParseDateOrNull(sessionEndDate),
          targetRank: targetRank || '',
          totalSubjectScore: totalSubjectScore || '',
          strategicSubjectScore: strategicSubjectScore || ''
        }
      });
    }

    // 날짜 필드를 YYYY-MM-DD 문자열로 변환하여 반환
    const formattedGoal = {
      ...studyGoal,
      sessionStartDate: studyGoal.sessionStartDate
        ? studyGoal.sessionStartDate.toISOString().split('T')[0]
        : '',
      sessionEndDate: studyGoal.sessionEndDate
        ? studyGoal.sessionEndDate.toISOString().split('T')[0]
        : '',
    };

    return NextResponse.json({
      success: true,
      data: formattedGoal
    });

  } catch (error) {
    console.error('Study Goal 저장 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
