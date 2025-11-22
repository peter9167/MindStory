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

const STORAGE_KEY = 'quiz-results';

/**
 * localStorage에서 모든 퀴즈 결과 가져오기
 */
export function getAllQuizResults(): QuizResult[] {
  if (typeof window === 'undefined') return [];

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load quiz results:', error);
    return [];
  }
}

/**
 * 특정 sessionId의 퀴즈 결과만 가져오기
 */
export function getQuizResultsBySession(sessionId: string): QuizResult[] {
  return getAllQuizResults().filter((result) => result.sessionId === sessionId);
}

/**
 * 특정 planId의 퀴즈 결과만 가져오기
 */
export function getQuizResultsByPlan(planId: string): QuizResult[] {
  return getAllQuizResults().filter((result) => result.planId === planId);
}

/**
 * 퀴즈 결과 저장
 */
export function saveQuizResult(
  planId: string,
  sessionId: string,
  subject: string,
  textbook: string | undefined,
  title: string | undefined,
  date: string,
  quiz: GeneratedQuiz,
  userAnswers: UserAnswers
): QuizResult {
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

  // 기존 결과 가져오기
  const allResults = getAllQuizResults();

  // 새 결과 추가 (최신순)
  allResults.unshift(result);

  // 저장 (최대 100개까지만 보관)
  const limitedResults = allResults.slice(0, 100);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedResults));
  } catch (error) {
    console.error('Failed to save quiz result:', error);
  }

  return result;
}

/**
 * 특정 퀴즈 결과 삭제
 */
export function deleteQuizResult(resultId: string): void {
  const allResults = getAllQuizResults();
  const filtered = allResults.filter((result) => result.id !== resultId);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to delete quiz result:', error);
  }
}

/**
 * 모든 퀴즈 결과 삭제
 */
export function clearAllQuizResults(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear quiz results:', error);
  }
}
