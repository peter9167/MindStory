'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Sparkles } from 'lucide-react';
import type { DailyPlan } from '@/types/monthly-plan';
import { toast } from 'sonner';

interface QuizGeneratorProps {
  plan: DailyPlan;
  onQuizGenerated: (quiz: GeneratedQuiz) => void;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'short-answer' | 'ox';
  title?: string; // 문제 제목
  question: string;
  options?: string[]; // 객관식인 경우
  correctAnswer: string;
  explanation?: string;
}

export interface GeneratedQuiz {
  title: string; // 유니크한 문제 세트 제목
  questions: QuizQuestion[];
  metadata: {
    subject: string;
    textbook?: string;
    difficulty: string;
    questionCount: number;
    generatedAt: string;
  };
}

export default function QuizGenerator({ plan, onQuizGenerated }: QuizGeneratorProps) {
  const [questionType, setQuestionType] = useState<'multiple-choice' | 'short-answer' | 'ox' | 'mixed'>('multiple-choice');
  const [questionCount, setQuestionCount] = useState('5');
  const [difficulty, setDifficulty] = useState('medium');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    setIsGenerating(true);

    try {
      const response = await fetch('/api/ai/quiz/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: plan.subject,
          textbook: plan.textbook,
          publisher: plan.publisher,
          learningContent: plan.learningContent,
          selfStudyStory: plan.selfStudyStory,
          coreTalk: plan.coreTalk,
          questionType,
          questionCount: parseInt(questionCount),
          difficulty,
        }),
      });

      if (!response.ok) {
        throw new Error('문제 생성에 실패했습니다.');
      }

      const quiz: GeneratedQuiz = await response.json();
      onQuizGenerated(quiz);
      toast.success(`${quiz.questions.length}개의 문제가 생성되었습니다!`);
    } catch (error: any) {
      console.error('Quiz generation error:', error);
      toast.error(error.message || '문제 생성 중 오류가 발생했습니다.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 학습 정보 요약 */}
      <Card className="bg-primary-50 border-primary-200">
        <CardHeader>
          <CardTitle className="text-base text-primary-700">학습 정보</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-semibold text-gray-700">과목:</span>
              <span className="ml-2 text-gray-900">{plan.subject}</span>
            </div>
            {plan.textbook && (
              <div>
                <span className="font-semibold text-gray-700">교재:</span>
                <span className="ml-2 text-gray-900">{plan.textbook}</span>
              </div>
            )}
            {plan.publisher && (
              <div>
                <span className="font-semibold text-gray-700">출판사:</span>
                <span className="ml-2 text-gray-900">{plan.publisher}</span>
              </div>
            )}
          </div>

          {plan.learningContent && (
            <div className="mt-3 pt-3 border-t border-primary-200">
              <div className="font-semibold text-gray-700 mb-1">학습 내용:</div>
              <div className="text-sm text-gray-900 whitespace-pre-wrap bg-white p-3 rounded border border-primary-100">
                {plan.learningContent}
              </div>
            </div>
          )}

          {(plan.selfStudyStory || plan.coreTalk) && (
            <div className="mt-3 pt-3 border-t border-primary-200">
              {plan.selfStudyStory && (
                <div className="mb-2">
                  <div className="font-semibold text-gray-700 mb-1">자기주도학습 이야기:</div>
                  <div className="text-sm text-gray-900 whitespace-pre-wrap bg-white p-3 rounded border border-primary-100">
                    {plan.selfStudyStory}
                  </div>
                </div>
              )}
              {plan.coreTalk && (
                <div>
                  <div className="font-semibold text-gray-700 mb-1">핵심 대화:</div>
                  <div className="text-sm text-gray-900 whitespace-pre-wrap bg-white p-3 rounded border border-primary-100">
                    {plan.coreTalk}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 문제 설정 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">문제 생성 설정</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* 문제 유형 */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">문제 유형</Label>
              <Select value={questionType} onValueChange={(value: any) => setQuestionType(value)}>
                <SelectTrigger className="border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="multiple-choice">객관식</SelectItem>
                  <SelectItem value="short-answer">주관식</SelectItem>
                  <SelectItem value="ox">OX 퀴즈</SelectItem>
                  <SelectItem value="mixed">혼합형</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 문제 개수 */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">문제 개수</Label>
              <Select value={questionCount} onValueChange={setQuestionCount}>
                <SelectTrigger className="border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3개</SelectItem>
                  <SelectItem value="5">5개</SelectItem>
                  <SelectItem value="10">10개</SelectItem>
                  <SelectItem value="15">15개</SelectItem>
                  <SelectItem value="20">20개</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 난이도 */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">난이도</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger className="border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">쉬움</SelectItem>
                  <SelectItem value="medium">보통</SelectItem>
                  <SelectItem value="hard">어려움</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 생성 버튼 */}
          <div className="pt-4">
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  AI가 문제를 생성하고 있습니다...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  AI 문제 생성하기
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
