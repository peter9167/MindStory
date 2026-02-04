import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';
import { saveAssessmentSchema, categoryScoresSchema } from '@/lib/validations/assessment';

// 점수 계산 함수
function calculateScores(answers: number[]) {
  return {
    timeAwareness: answers.slice(0, 5).reduce((a, b) => a + b, 0),
    timeAllocation: answers.slice(5, 10).reduce((a, b) => a + b, 0),
    gapTime: answers.slice(10, 15).reduce((a, b) => a + b, 0),
    planDesign: answers.slice(15, 20).reduce((a, b) => a + b, 0),
    selfCheck: answers.slice(20, 25).reduce((a, b) => a + b, 0),
    executionControl: answers.slice(25, 30).reduce((a, b) => a + b, 0),
    totalScore: answers.reduce((a, b) => a + b, 0),
  };
}

// GET: 사용자의 진단 결과 조회
export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;

    // 진단 결과 조회
    const assessment = await prisma.timeManagementAssessment.findUnique({
      where: { userId },
    });

    if (!assessment) {
      return NextResponse.json({ exists: false }, { status: 200 });
    }

    // 카테고리 점수 계산
    const categoryScores = {
      timeAwareness: assessment.timeAwareness,
      timeAllocation: assessment.timeAllocation,
      gapTime: assessment.gapTime,
      planDesign: assessment.planDesign,
      selfCheck: assessment.selfCheck,
      executionControl: assessment.executionControl,
    };

    return NextResponse.json({
      exists: true,
      assessment: {
        id: assessment.id,
        userName: assessment.userName,
        userGrade: assessment.userGrade,
        categoryScores,
        totalScore: assessment.totalScore,
        answers: assessment.answers as number[],
        createdAt: assessment.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching assessment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST: 진단 결과 저장
export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const authResult = await verifyTokenFromRequest(request);
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = authResult.user.id;

    // 요청 데이터 파싱
    const body = await request.json();

    // Zod 검증
    const validationResult = saveAssessmentSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const { userName, userGrade, answers } = validationResult.data;

    // 점수 계산
    const scores = calculateScores(answers);

    // 카테고리 점수 검증
    const categoryScoresValidation = categoryScoresSchema.safeParse({
      timeAwareness: scores.timeAwareness,
      timeAllocation: scores.timeAllocation,
      gapTime: scores.gapTime,
      planDesign: scores.planDesign,
      selfCheck: scores.selfCheck,
      executionControl: scores.executionControl,
    });

    if (!categoryScoresValidation.success) {
      return NextResponse.json(
        { error: 'Invalid calculated scores', details: categoryScoresValidation.error.errors },
        { status: 400 }
      );
    }

    // Upsert (userId가 unique이므로)
    const assessment = await prisma.timeManagementAssessment.upsert({
      where: { userId },
      update: {
        userName,
        userGrade,
        timeAwareness: scores.timeAwareness,
        timeAllocation: scores.timeAllocation,
        gapTime: scores.gapTime,
        planDesign: scores.planDesign,
        selfCheck: scores.selfCheck,
        executionControl: scores.executionControl,
        totalScore: scores.totalScore,
        answers: answers,
      },
      create: {
        userId,
        userName,
        userGrade,
        timeAwareness: scores.timeAwareness,
        timeAllocation: scores.timeAllocation,
        gapTime: scores.gapTime,
        planDesign: scores.planDesign,
        selfCheck: scores.selfCheck,
        executionControl: scores.executionControl,
        totalScore: scores.totalScore,
        answers: answers,
      },
    });

    return NextResponse.json({
      success: true,
      assessment: {
        id: assessment.id,
        categoryScores: {
          timeAwareness: assessment.timeAwareness,
          timeAllocation: assessment.timeAllocation,
          gapTime: assessment.gapTime,
          planDesign: assessment.planDesign,
          selfCheck: assessment.selfCheck,
          executionControl: assessment.executionControl,
        },
        totalScore: assessment.totalScore,
      },
    });
  } catch (error) {
    console.error('Error saving assessment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
