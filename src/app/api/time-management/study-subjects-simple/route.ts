import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/study-subjects-simple - 학습 현황 목록 조회 (간단 버전)
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const studySubjects = await prisma.studySubject.findMany({
      where: {
        userId: authResult.user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: studySubjects,
    });

  } catch (error) {
    console.error('학습 현황 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '학습 현황을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/study-subjects-simple - 새 학습 현황 추가 (간단 버전)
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
    const { subject, textbook, purpose, priority, weeklyHours, period, rolePerformance } = body;

    // 입력 검증
    if (!subject || !textbook || !purpose || !period || !rolePerformance) {
      return NextResponse.json(
        { success: false, message: '모든 필수 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    const studySubject = await prisma.studySubject.create({
      data: {
        userId: authResult.user.id,
        subject: subject.trim(),
        textbook: textbook.trim(),
        purpose: purpose.trim(),
        priority: priority || 'MEDIUM',
        weeklyHours: parseInt(weeklyHours) || 0,
        period: period.trim(),
        rolePerformance: rolePerformance.trim(),
      },
    });

    return NextResponse.json({
      success: true,
      data: studySubject,
      message: '학습 현황이 추가되었습니다.',
    });

  } catch (error) {
    console.error('학습 현황 추가 오류:', error);
    return NextResponse.json(
      { success: false, message: '학습 현황 추가에 실패했습니다.' },
      { status: 500 }
    );
  }
}