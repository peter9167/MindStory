import type { GeneratedQuiz } from '@/components/quiz/QuizGenerator';
import type { UserAnswers } from '@/components/quiz/QuizSolver';
import { v4 as uuidv4 } from 'uuid';

export interface QuizResult {
  id: string;
  planId: string;
  sessionId: string;
  subject: string;
  textbook?: string;
  title?: string; // 사용자 정의 제목
  date: string; // YYYY-MM-DD
  quiz: GeneratedQuiz;
  userAnswers: UserAnswers;
  score: number;
  correctCount: number;
  totalCount: number;
  solvedAt: string; // ISO timestamp
}

/**
 * API에서 모든 퀴즈 결과 가져오기
 * @deprecated 이 함수는 sessionId를 알 수 없어서 사용 불가. getQuizResultsBySession을 사용하세요.
 */
export function getAllQuizResults(): QuizResult[] {
  console.warn('getAllQuizResults는 deprecated입니다. getQuizResultsBySession을 사용하세요.');
  return [];
}

/**
 * 특정 sessionId의 퀴즈 결과만 가져오기
 */
export async function getQuizResultsBySession(sessionId: string): Promise<QuizResult[]> {
  try {
    const response = await fetch(`/api/quiz/results?sessionId=${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('퀴즈 결과 조회 실패:', response.statusText);
      return [];
    }

    const result = await response.json();
    return result.success ? result.data : [];
  } catch (error) {
    console.error('Failed to load quiz results:', error);
    return [];
  }
}

/**
 * 특정 planId의 퀴즈 결과만 가져오기
 */
export async function getQuizResultsByPlan(planId: string): Promise<QuizResult[]> {
  try {
    const response = await fetch(`/api/quiz/results?planId=${planId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('퀴즈 결과 조회 실패:', response.statusText);
      return [];
    }

    const result = await response.json();
    return result.success ? result.data : [];
  } catch (error) {
    console.error('Failed to load quiz results:', error);
    return [];
  }
}

/**
 * 퀴즈 결과 저장 (DB에 저장)
 */
export async function saveQuizResult(
  planId: string,
  sessionId: string,
  subject: string,
  textbook: string | undefined,
  title: string | undefined,
  date: string,
  quiz: GeneratedQuiz,
  userAnswers: UserAnswers
): Promise<QuizResult> {
  // 채점
  let correctCount = 0;
  quiz.questions.forEach((question) => {
    const userAnswer = userAnswers[question.id] || '';
    const correctAnswer = question.correctAnswer;
    const isCorrect = userAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
    if (isCorrect) {
      correctCount++;
    }
  });

  const totalCount = quiz.questions.length;
  const score = Math.round((correctCount / totalCount) * 100);

  const result: QuizResult = {
    id: uuidv4(),
    planId,
    sessionId,
    subject,
    textbook,
    title,
    date,
    quiz,
    userAnswers,
    score,
    correctCount,
    totalCount,
    solvedAt: new Date().toISOString(),
  };

  try {
    // API로 저장
    const response = await fetch('/api/quiz/results', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(result),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('퀴즈 결과 저장 실패:', error);
      throw new Error(error.message || '퀴즈 결과 저장에 실패했습니다.');
    }

    return result;
  } catch (error) {
    console.error('Failed to save quiz result:', error);
    throw error;
  }
}

/**
 * 특정 퀴즈 결과 삭제 (DB에서 삭제)
 */
export async function deleteQuizResult(resultId: string): Promise<void> {
  try {
    const response = await fetch(`/api/quiz/results/${resultId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('퀴즈 결과 삭제 실패:', error);
      throw new Error(error.message || '퀴즈 결과 삭제에 실패했습니다.');
    }
  } catch (error) {
    console.error('Failed to delete quiz result:', error);
    throw error;
  }
}

/**
 * 모든 퀴즈 결과 삭제
 * @deprecated DB에서는 개별 삭제만 지원합니다.
 */
export function clearAllQuizResults(): void {
  console.warn('clearAllQuizResults는 DB 모드에서 지원하지 않습니다. 개별 삭제를 사용하세요.');
}
