import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { saveQuizResultSchema } from '@/lib/validations/quiz';
import { v4 as uuidv4 } from 'uuid';

/**
 * GET: 퀴즈 결과 조회
 * Query: sessionId, planId (optional)
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(req);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');
    const planId = searchParams.get('planId');

    // sessionId는 필수
    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = authResult.user.id;

    // 필터 조건 구성
    const where: any = {
      userId,
      sessionId,
    };

    if (planId) {
      where.planId = planId;
    }

    // 퀴즈 결과 조회 (문제와 답변 포함)
    const quizResults = await prisma.quizResult.findMany({
      where,
      include: {
        questions: {
          orderBy: {
            displayOrder: 'asc',
          },
        },
        userAnswers: true,
      },
      orderBy: {
        solvedAt: 'desc', // 최신순
      },
    });

    // 프론트엔드 형식으로 변환
    const formattedResults = quizResults.map((result) => {
      // GeneratedQuiz 형식으로 변환
      const quiz = {
        title: result.title || `${result.subject} 문제`,
        questions: result.questions.map((q) => ({
          id: q.id,
          type: q.questionType === 'multiple_choice' ? 'multiple-choice' : 'ox',
          question: q.question,
          options: q.options as string[] | undefined,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || undefined,
        })),
        metadata: {
          subject: result.subject,
          textbook: result.textbook || undefined,
          difficulty: result.difficulty,
          questionCount: result.questionCount,
          generatedAt: result.generatedAt.toISOString(),
        },
      };

      // UserAnswers 형식으로 변환
      const userAnswers: { [key: string]: string } = {};
      result.userAnswers.forEach((answer) => {
        userAnswers[answer.questionId] = answer.answer;
      });

      return {
        id: result.id,
        planId: result.planId,
        sessionId: result.sessionId,
        subject: result.subject,
        textbook: result.textbook || undefined,
        title: result.title || undefined,
        date: result.date.toISOString().split('T')[0], // YYYY-MM-DD
        quiz,
        userAnswers,
        score: result.score,
        correctCount: result.correctCount,
        totalCount: result.totalCount,
        solvedAt: result.solvedAt.toISOString(),
      };
    });

    return NextResponse.json({ success: true, data: formattedResults });
  } catch (error) {
    console.error('퀴즈 결과 조회 실패:', error);
    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * POST: 퀴즈 결과 저장
 * Body: QuizResult (from quiz-storage.ts)
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(req);

    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await req.json();

    // Zod 검증
    const validationResult = saveQuizResultSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: '잘못된 요청입니다.',
          errors: validationResult.error.issues,
        },
        { status: 400 }
      );
    }

    const data = validationResult.data;
    const userId = authResult.user.id;

    // 트랜잭션으로 저장
    const result = await prisma.$transaction(async (tx) => {
      // 1. QuizResult 생성
      const quizResult = await tx.quizResult.create({
        data: {
          id: data.id,
          userId,
          sessionId: data.sessionId,
          planId: data.planId,
          subject: data.subject,
          textbook: data.textbook || null,
          title: data.title || null,
          date: new Date(data.date),
          difficulty: data.quiz.metadata.difficulty as 'easy' | 'medium' | 'hard',
          questionCount: data.quiz.metadata.questionCount,
          score: data.score,
          correctCount: data.correctCount,
          totalCount: data.totalCount,
          generatedAt: new Date(data.quiz.metadata.generatedAt),
          solvedAt: new Date(data.solvedAt),
        },
      });

      // 2. QuizQuestion 생성 (일괄 삽입)
      const questions = data.quiz.questions.map((q, index) => ({
        id: q.id,
        quizResultId: quizResult.id,
        questionType: q.type === 'multiple-choice' ? 'multiple_choice' : 'ox',
        question: q.question,
        options: q.options || null,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        displayOrder: index,
      }));

      await tx.quizQuestion.createMany({
        data: questions,
      });

      // 3. UserAnswer 생성 (일괄 삽입)
      const answers = Object.entries(data.userAnswers).map(([questionId, answer]) => {
        const question = data.quiz.questions.find((q) => q.id === questionId);
        const isCorrect = question
          ? answer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase()
          : false;

        return {
          id: uuidv4(),
          quizResultId: quizResult.id,
          questionId,
          answer,
          isCorrect,
          answeredAt: new Date(data.solvedAt),
        };
      });

      await tx.userAnswer.createMany({
        data: answers,
      });

      return quizResult;
    });

    return NextResponse.json({
      success: true,
      data: { id: result.id },
      message: '퀴즈 결과가 저장되었습니다.',
    });
  } catch (error: any) {
    console.error('퀴즈 결과 저장 실패:', error);

    // Prisma 고유 제약 위반 (이미 존재하는 ID)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, message: '이미 저장된 퀴즈 결과입니다.' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
