import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const questions = await prisma.careerPersonalityQuestion.findMany({
      take: 5,
      select: {
        id: true,
        questionText: true,
        questionType: true,
        hollandCode: true,
      }
    });
    
    
    return NextResponse.json({
      success: true,
      count: questions.length,
      questions: questions.map(q => ({
        id: Number(q.id),
        questionText: q.questionText,
        questionType: q.questionType,
        hollandCode: q.hollandCode,
      }))
    });
  } catch (error) {
    console.error('❌ 에러 발생:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}