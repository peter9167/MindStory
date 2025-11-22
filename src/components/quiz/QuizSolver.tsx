'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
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
        return (
          <RadioGroup
            value={answers[currentQuestion.id] || ''}
            onValueChange={handleAnswerChange}
          >
            <div className="space-y-3">
              {currentQuestion.options?.map((option, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-3 p-4 rounded-lg border border-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  <RadioGroupItem value={option} id={`option-${index}`} />
                  <Label
                    htmlFor={`option-${index}`}
                    className="flex-1 cursor-pointer text-base"
                  >
                    {option}
                  </Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        );

      case 'ox':
        return (
          <RadioGroup
            value={answers[currentQuestion.id] || ''}
            onValueChange={handleAnswerChange}
          >
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-4 rounded-lg border border-gray-300 hover:bg-gray-50 cursor-pointer">
                <RadioGroupItem value="O" id="ox-o" />
                <Label htmlFor="ox-o" className="flex-1 cursor-pointer text-base">
                  O (맞다)
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-4 rounded-lg border border-gray-300 hover:bg-gray-50 cursor-pointer">
                <RadioGroupItem value="X" id="ox-x" />
                <Label htmlFor="ox-x" className="flex-1 cursor-pointer text-base">
                  X (틀리다)
                </Label>
              </div>
            </div>
          </RadioGroup>
        );

      case 'short-answer':
        return (
          <Input
            value={answers[currentQuestion.id] || ''}
            onChange={(e) => handleAnswerChange(e.target.value)}
            placeholder="답을 입력하세요"
            className="text-base border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0"
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* 진행 상황 */}
      <Card className="bg-primary-50 border-primary-200">
        <CardContent className="pt-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold text-gray-700">
              <span>
                문제 {currentQuestionIndex + 1} / {quiz.questions.length}
              </span>
              <span>{Math.round(progress)}% 완료</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* 문제 카드 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="text-sm text-gray-600 mb-2">
                {currentQuestion.type === 'multiple-choice' && '객관식'}
                {currentQuestion.type === 'short-answer' && '주관식'}
                {currentQuestion.type === 'ox' && 'OX 퀴즈'}
              </div>
              <CardTitle className="text-lg leading-relaxed">
                {currentQuestion.question}
              </CardTitle>
            </div>
            <div className="ml-4 flex items-center gap-2 text-sm text-gray-600">
              {answers[currentQuestion.id] && (
                <CheckCircle className="h-5 w-5 text-green-600" />
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {renderQuestionInput()}
        </CardContent>
      </Card>

      {/* 네비게이션 버튼 */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentQuestionIndex === 0}
          className="flex-1"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          이전
        </Button>
        <Button
          onClick={handleNext}
          className={isLastQuestion ? 'flex-1 bg-secondary-600 hover:bg-secondary-700' : 'flex-1'}
        >
          {isLastQuestion ? '제출하기' : '다음'}
          {!isLastQuestion && <ChevronRight className="h-4 w-4 ml-1" />}
        </Button>
      </div>

      {/* 문제 네비게이션 (작은 점들) */}
      <div className="flex justify-center gap-2 pt-2">
        {quiz.questions.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentQuestionIndex(index)}
            className={`w-3 h-3 rounded-full transition-colors ${
              index === currentQuestionIndex
                ? 'bg-primary-600'
                : answers[quiz.questions[index].id]
                ? 'bg-green-500'
                : 'bg-gray-300'
            }`}
            aria-label={`문제 ${index + 1}번으로 이동`}
          />
        ))}
      </div>
    </div>
  );
}
