'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft, ChevronRight, CheckCircle, Clock, Target } from 'lucide-react';
import type { GeneratedQuiz, QuizQuestion } from './QuizGenerator';
import { toast } from 'sonner';

interface QuizSolverProps {
  quiz: GeneratedQuiz;
  onComplete: (answers: UserAnswers) => void;
}

export interface UserAnswers {
  [questionId: string]: string;
}

export default function QuizSolver({ quiz, onComplete }: QuizSolverProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<UserAnswers>({});

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;
  const isLastQuestion = currentQuestionIndex === quiz.questions.length - 1;

  const handleAnswerChange = (answer: string) => {
    setAnswers({
      ...answers,
      [currentQuestion.id]: answer,
    });
  };

  const handleNext = () => {
    if (!answers[currentQuestion.id]) {
      toast.error('답을 선택해주세요.');
      return;
    }

    if (isLastQuestion) {
      // 마지막 문제면 완료
      onComplete(answers);
    } else {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const renderQuestionInput = () => {
    switch (currentQuestion.type) {
      case 'multiple-choice':
        // options 유효성 검사
        if (!currentQuestion.options || currentQuestion.options.length === 0) {
          console.error('객관식 문제에 options가 없습니다:', currentQuestion);
          return (
            <div className="bg-red-50 border border-red-300 rounded-lg p-4">
              <p className="text-base text-red-700 font-bold mb-3 text-center">⚠️ 문제 생성 오류</p>
              <p className="text-sm text-red-600 mb-2">
                이 문제의 보기가 생성되지 않았습니다.
              </p>
              <p className="text-xs text-red-500">
                문제: {currentQuestion.question}
              </p>
              <div className="mt-4 text-center">
                <Button
                  onClick={() => window.location.reload()}
                  className="bg-secondary-600 hover:bg-secondary-700"
                >
                  문제 다시 생성하기
                </Button>
              </div>
            </div>
          );
        }

        return (
          <RadioGroup
            value={answers[currentQuestion.id] || ''}
            onValueChange={handleAnswerChange}
          >
            <div className="space-y-2">
              {currentQuestion.options.map((option, index) => {
                const isSelected = answers[currentQuestion.id] === option;
                return (
                  <div
                    key={index}
                    onClick={() => handleAnswerChange(option)}
                    className={`flex items-center space-x-2 p-2.5 sm:p-3 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300 hover:border-primary-300 hover:bg-gray-50'
                    }`}
                  >
                    <RadioGroupItem value={option} id={`option-${index}`} />
                    <Label
                      htmlFor={`option-${index}`}
                      className="flex-1 cursor-pointer text-sm font-medium"
                    >
                      {option}
                    </Label>
                  </div>
                );
              })}
            </div>
          </RadioGroup>
        );

      case 'ox':
        return (
          <RadioGroup
            value={answers[currentQuestion.id] || ''}
            onValueChange={handleAnswerChange}
          >
            <div className="grid grid-cols-2 gap-2">
              <div
                onClick={() => handleAnswerChange('O')}
                className={`flex items-center justify-center space-x-2 p-3 rounded-lg border transition-colors cursor-pointer ${
                  answers[currentQuestion.id] === 'O'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-300 hover:border-green-300 hover:bg-gray-50'
                }`}
              >
                <RadioGroupItem value="O" id="ox-o" />
                <Label htmlFor="ox-o" className="cursor-pointer text-sm font-bold text-green-700">
                  O (맞다)
                </Label>
              </div>
              <div
                onClick={() => handleAnswerChange('X')}
                className={`flex items-center justify-center space-x-2 p-3 rounded-lg border transition-colors cursor-pointer ${
                  answers[currentQuestion.id] === 'X'
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-300 hover:border-red-300 hover:bg-gray-50'
                }`}
              >
                <RadioGroupItem value="X" id="ox-x" />
                <Label htmlFor="ox-x" className="cursor-pointer text-sm font-bold text-red-700">
                  X (틀리다)
                </Label>
              </div>
            </div>
          </RadioGroup>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* 전체 퀴즈 제목 */}
      {quiz.title && (
        <div className="bg-white border border-gray-300 rounded-lg p-3 sm:p-4 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 text-center">
            {quiz.title}
          </h2>
        </div>
      )}

      {/* 진행 상황 */}
      <div className="bg-primary-50 border border-gray-300 rounded-lg p-3 sm:p-4 shadow-sm">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary-600" />
              <div>
                <div className="text-xs text-gray-600">문제 진행도</div>
                <div className="text-sm font-bold text-gray-900">
                  {currentQuestionIndex + 1} / {quiz.questions.length}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-600">완료율</div>
              <div className="text-base font-bold text-gray-900">{Math.round(progress)}%</div>
            </div>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      {/* 문제 카드 */}
      <Card className="border-gray-300 shadow-sm">
        <div className="bg-gray-50 px-3 sm:px-4 py-3 border-b border-gray-300">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary-100 text-primary-700 text-xs font-semibold">
                  {currentQuestion.type === 'multiple-choice' && '객관식'}
                  {currentQuestion.type === 'short-answer' && '주관식'}
                  {currentQuestion.type === 'ox' && 'OX 퀴즈'}
                </div>
                {currentQuestion.title && (
                  <div className="text-sm sm:text-base font-bold text-gray-900">
                    {currentQuestion.title}
                  </div>
                )}
              </div>
              <CardTitle className="text-base sm:text-lg leading-relaxed text-gray-900">
                {currentQuestion.question}
              </CardTitle>
            </div>
            {answers[currentQuestion.id] && (
              <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
            )}
          </div>
        </div>
        <CardContent className="p-3 sm:p-4">
          {renderQuestionInput()}
        </CardContent>
      </Card>

      {/* 네비게이션 버튼 */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentQuestionIndex === 0}
          className="flex-1 h-9 text-sm font-semibold disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          이전
        </Button>
        <Button
          onClick={handleNext}
          disabled={!answers[currentQuestion.id]}
          className={`flex-1 h-9 text-sm font-semibold disabled:opacity-40 ${
            isLastQuestion
              ? 'bg-secondary-600 hover:bg-secondary-700'
              : ''
          }`}
        >
          {isLastQuestion ? '제출하기' : '다음'}
          {!isLastQuestion && <ChevronRight className="h-4 w-4 ml-1" />}
        </Button>
      </div>

      {/* 문제 네비게이션 (작은 점들) */}
      <Card className="bg-gray-50 border-gray-300 shadow-sm">
        <CardContent className="p-3">
          <div className="flex justify-center items-center gap-1.5">
            {quiz.questions.map((_, index) => {
              const hasAnswer = answers[quiz.questions[index].id];

              // 순서대로만 이동 가능: 이전 문제들이 모두 풀렸는지 확인
              let canNavigate = true;
              for (let i = 0; i < index; i++) {
                if (!answers[quiz.questions[i].id]) {
                  canNavigate = false;
                  break;
                }
              }

              return (
                <button
                  key={index}
                  onClick={() => canNavigate && setCurrentQuestionIndex(index)}
                  disabled={!canNavigate}
                  className={`w-8 h-8 rounded-full font-semibold text-xs transition-colors ${
                    index === currentQuestionIndex
                      ? 'bg-primary-600 text-white'
                      : hasAnswer
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : canNavigate
                      ? 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed opacity-50'
                  }`}
                  aria-label={`문제 ${index + 1}번으로 이동`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
