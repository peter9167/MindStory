import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';

interface QuizGenerateRequest {
  subject: string;
  textbook?: string;
  publisher?: string;
  learningContent?: string;
  selfStudyStory?: string;
  coreTalk?: string;
  questionType: 'multiple-choice' | 'short-answer' | 'ox' | 'mixed';
  questionCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

/**
 * AI 문제 생성 API
 *
 * TODO: 실제 OpenAI API 또는 다른 LLM API를 연동해야 합니다.
 * 현재는 mock 데이터를 반환합니다.
 */
export async function POST(request: NextRequest) {
  try {
    const body: QuizGenerateRequest = await request.json();

    const {
      subject,
      textbook,
      learningContent,
      questionType,
      questionCount,
      difficulty,
    } = body;

    // Mock 데이터 생성
    const questions = generateMockQuestions(
      subject,
      textbook || '',
      learningContent || '',
      questionType,
      questionCount,
      difficulty
    );

    const quiz = {
      questions,
      metadata: {
        subject,
        textbook,
        difficulty,
        questionCount,
        generatedAt: new Date().toISOString(),
      },
    };

    return NextResponse.json(quiz);
  } catch (error) {
    console.error('Quiz generation error:', error);
    return NextResponse.json(
      { error: '문제 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * Mock 문제 생성 함수
 * TODO: 실제 AI API로 교체
 */
function generateMockQuestions(
  subject: string,
  textbook: string,
  learningContent: string,
  questionType: string,
  questionCount: number,
  difficulty: string
) {
  const questions = [];

  for (let i = 0; i < questionCount; i++) {
    let type: 'multiple-choice' | 'short-answer' | 'ox';

    if (questionType === 'mixed') {
      const types: ('multiple-choice' | 'short-answer' | 'ox')[] = ['multiple-choice', 'short-answer', 'ox'];
      type = types[Math.floor(Math.random() * types.length)];
    } else {
      type = questionType as 'multiple-choice' | 'short-answer' | 'ox';
    }

    const question = generateMockQuestion(i + 1, type, subject, learningContent, difficulty);
    questions.push(question);
  }

  return questions;
}

/**
 * 개별 Mock 문제 생성
 */
function generateMockQuestion(
  index: number,
  type: 'multiple-choice' | 'short-answer' | 'ox',
  subject: string,
  learningContent: string,
  difficulty: string
) {
  const baseQuestion = {
    id: uuidv4(),
    type,
  };

  switch (type) {
    case 'multiple-choice':
      return {
        ...baseQuestion,
        title: `${subject} 관련 문제 ${index}: 개념의 이해`,
        question: `${learningContent ? learningContent.substring(0, 30) + '...' : '개념'}에 대한 설명으로 올바른 것은?`,
        options: [
          '첫 번째 선택지입니다.',
          '두 번째 선택지입니다.',
          '세 번째 선택지입니다.',
          '네 번째 선택지입니다.',
        ],
        correctAnswer: '첫 번째 선택지입니다.',
        explanation: `정답은 첫 번째 선택지입니다. ${learningContent ? '학습 내용을 바탕으로' : ''} 이는 ${subject}의 핵심 개념입니다.`,
      };

    case 'ox':
      return {
        ...baseQuestion,
        title: `${subject} 관련 문제 ${index}: 개념의 참/거짓`,
        question: `${learningContent ? learningContent.substring(0, 40) + '...' : '이 설명'}은 올바른 설명이다.`,
        correctAnswer: 'O',
        explanation: `정답은 O입니다. 이는 ${subject}에서 ${difficulty === 'easy' ? '기본적인' : difficulty === 'medium' ? '중요한' : '심화된'} 개념입니다.`,
      };

    case 'short-answer':
      return {
        ...baseQuestion,
        title: `${subject} 관련 문제 ${index}: 개념의 핵심 용어는 무엇입니까?`,
        question: `${learningContent ? learningContent.substring(0, 30) + '...' : '개념'}의 핵심 용어는 무엇입니까?`,
        correctAnswer: subject,
        explanation: `정답은 "${subject}"입니다. 이는 학습 내용의 핵심 개념입니다.`,
      };

    default:
      return baseQuestion;
  }
}
