'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="space-y-6">
      {/* 점수 카드 */}
      <Card className={isPassed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <div className="text-6xl font-bold" style={{ color: isPassed ? '#16a34a' : '#dc2626' }}>
              {score}점
            </div>
            <div className="text-xl font-semibold text-gray-700">
              {correctCount} / {totalQuestions} 정답
            </div>
            <div className="text-lg text-gray-600">
              {isPassed ? '🎉 합격입니다!' : '💪 조금 더 노력해보세요!'}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 문제별 결과 */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">문제별 결과</h3>
        {quiz.questions.map((question, index) => {
          const result = results[question.id];
          return (
            <Card
              key={question.id}
              className={result.isCorrect ? 'border-green-300' : 'border-red-300'}
            >
              <CardHeader>
                <div className="flex items-start gap-3">
                  {result.isCorrect ? (
                    <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-1" />
                  ) : (
                    <XCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-1" />
                  )}
                  <div className="flex-1">
                    <div className="text-sm text-gray-600 mb-1">
                      문제 {index + 1}.{' '}
                      {question.type === 'multiple-choice' && '객관식'}
                      {question.type === 'short-answer' && '주관식'}
                      {question.type === 'ox' && 'OX 퀴즈'}
                    </div>
                    <CardTitle className="text-base leading-relaxed">
                      {question.question}
                    </CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* 사용자 답변 */}
                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                  <div className="text-sm font-semibold text-gray-700 mb-1">내 답변:</div>
                  <div className={`text-base ${result.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                    {result.userAnswer || '(답변 없음)'}
                  </div>
                </div>

                {/* 정답 (오답인 경우에만 표시) */}
                {!result.isCorrect && (
                  <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                    <div className="text-sm font-semibold text-gray-700 mb-1">정답:</div>
                    <div className="text-base text-green-700">{result.correctAnswer}</div>
                  </div>
                )}

                {/* 해설 */}
                {question.explanation && (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-sm font-semibold text-gray-700 mb-1">해설:</div>
                    <div className="text-sm text-gray-900 whitespace-pre-wrap">
                      {question.explanation}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 액션 버튼 */}
      <div className="flex gap-3 pt-4">
        <Button variant="outline" onClick={onBackToSetup} className="flex-1">
          <Home className="h-4 w-4 mr-2" />
          처음으로
        </Button>
        <Button onClick={onRetry} className="flex-1">
          <RotateCcw className="h-4 w-4 mr-2" />
          다시 풀기
        </Button>
      </div>
    </div>
  );
}
