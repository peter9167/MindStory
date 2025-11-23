'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, RotateCcw, Home } from 'lucide-react';
import type { GeneratedQuiz } from './QuizGenerator';
import type { UserAnswers } from './QuizSolver';

interface QuizResultProps {
  quiz: GeneratedQuiz;
  userAnswers: UserAnswers;
  onRetry: () => void;
  onBackToSetup: () => void;
}

interface QuestionResult {
  isCorrect: boolean;
  userAnswer: string;
  correctAnswer: string;
}

export default function QuizResult({ quiz, userAnswers, onRetry, onBackToSetup }: QuizResultProps) {
  // 채점
  const results: { [questionId: string]: QuestionResult } = {};
  let correctCount = 0;

  quiz.questions.forEach((question) => {
    const userAnswer = userAnswers[question.id] || '';
    const correctAnswer = question.correctAnswer;

    // 정답 비교 (대소문자 무시, 공백 제거)
    const isCorrect = userAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase();

    if (isCorrect) {
      correctCount++;
    }

    results[question.id] = {
      isCorrect,
      userAnswer,
      correctAnswer,
    };
  });

  const totalQuestions = quiz.questions.length;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const isPassed = score >= 60;

  return (
    <div className="space-y-3">
      {/* 전체 퀴즈 제목 */}
      {quiz.title && (
        <div className="bg-white border border-gray-300 rounded-lg p-3 sm:p-4 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 text-center">
            {quiz.title}
          </h2>
        </div>
      )}

      {/* 점수 카드 */}
      <div className={`rounded-lg p-3 border ${isPassed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        <div className="text-center">
          <div className={`text-3xl font-bold mb-2 ${isPassed ? 'text-green-700' : 'text-red-700'}`}>
            {score}점
          </div>
          <div className="inline-flex items-center gap-1.5 bg-white rounded px-3 py-1 border border-gray-300">
            <span className="text-xs text-gray-600">정답률</span>
            <span className="text-sm font-bold text-gray-900">{correctCount} / {totalQuestions}</span>
          </div>
        </div>
      </div>

      {/* 문제별 결과 */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-gray-900">문제별 결과</h3>
          <span className="text-xs text-gray-600">({correctCount}/{totalQuestions})</span>
        </div>

        {quiz.questions.map((question, index) => {
          const result = results[question.id];
          return (
            <div key={question.id} className={`rounded-lg border overflow-hidden ${result.isCorrect ? 'border-green-300' : 'border-red-300'}`}>
              {/* 문제 헤더 */}
              <div className={`px-3 py-3 ${result.isCorrect ? 'bg-green-100' : 'bg-red-100'}`}>
                <div className="flex items-start gap-2">
                  {result.isCorrect ? (
                    <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="inline-flex px-2 py-0.5 rounded bg-white text-xs font-semibold whitespace-nowrap">
                        문제 {index + 1}. {question.type === 'multiple-choice' ? '객관식' : question.type === 'short-answer' ? '주관식' : 'OX 퀴즈'}
                      </span>
                      {question.title && (
                        <span className="text-sm font-bold text-gray-900 truncate">{question.title}</span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-gray-900">{question.question}</p>
                  </div>
                </div>
              </div>

              {/* 답변 영역 */}
              <div className="p-3 bg-white space-y-2">
                {/* 내 답변 */}
                <div className={`p-2.5 rounded border ${result.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <div className="text-xs font-bold text-gray-700 mb-1">내 답변</div>
                  <div className={`text-sm font-semibold ${result.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                    {result.userAnswer || '(답변 없음)'}
                  </div>
                </div>

                {/* 정답 */}
                {!result.isCorrect && (
                  <div className="p-2.5 rounded bg-green-50 border border-green-300">
                    <div className="text-xs font-bold text-gray-700 mb-1">정답</div>
                    <div className="text-sm font-semibold text-green-700">{result.correctAnswer}</div>
                  </div>
                )}

                {/* 해설 */}
                {question.explanation && (
                  <div className="p-2.5 rounded bg-blue-50 border border-blue-200">
                    <div className="text-xs font-bold text-gray-700 mb-1">💡 해설</div>
                    <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">{question.explanation}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
