'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Calendar, BookOpen, Sparkles, Lightbulb } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { SectionLoading } from '@/components/ui/section-loading';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { DailyPlan } from '@/types/monthly-plan';
import { dailyPlanApi } from '@/lib/api/daily-plans';
import { type GeneratedQuiz } from '@/components/quiz/QuizGenerator';
import QuizSolver, { type UserAnswers } from '@/components/quiz/QuizSolver';
import QuizResult from '@/components/quiz/QuizResult';
import QuizHistory from '@/components/quiz/QuizHistory';
import { saveQuizResult } from '@/lib/quiz-storage';
import { toast } from 'sonner';

// 탭 타입
type QuizTab = 'solve' | 'result' | 'history';

function QuizPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const planId = searchParams.get('planId');
  const date = searchParams.get('date');
  const sessionId = searchParams.get('sessionId');
  const returnTab = searchParams.get('returnTab');

  const [currentTab, setCurrentTab] = useState<QuizTab>('solve');
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuiz, setGeneratedQuiz] = useState<GeneratedQuiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<UserAnswers>({});
  const [questionType, setQuestionType] = useState<'multiple-choice' | 'ox'>('multiple-choice');

  // 날짜 포맷 함수
  const formatDateToFull = (dateStr: string) => {
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    return `${year}년 ${month}월 ${day}일`;
  };

  // DailyPlan 데이터 로드
  useEffect(() => {
    const loadPlan = async () => {
      if (!planId || !date || !sessionId) {
        router.push('/time-management');
        return;
      }

      try {
        setLoading(true);
        const plans = await dailyPlanApi.getAll(sessionId, date);
        const foundPlan = plans.find(p => p.id === planId);

        if (!foundPlan) {
          router.push(`/time-management/${sessionId}`);
          return;
        }

        setPlan(foundPlan);
      } catch (error) {
        console.error('Failed to load plan:', error);
        router.push(`/time-management/${sessionId}`);
      } finally {
        setLoading(false);
      }
    };

    loadPlan();
  }, [planId, date, sessionId, router]);

  // 뒤로 가기
  const handleBack = () => {
    if (!sessionId) {
      router.push('/time-management');
      return;
    }
    const tab = returnTab || 'monthly';
    router.push(`/time-management/${sessionId}?tab=${tab}&date=${date}#section-monthlyPlanning`);
  };

  // 퀴즈 생성 함수
  const generateQuiz = async () => {
    if (!plan || isGenerating) return;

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
          questionType: questionType,
          questionCount: 10,
          difficulty: 'medium',
        }),
      });

      if (!response.ok) {
        throw new Error('문제 생성에 실패했습니다.');
      }

      const quiz: GeneratedQuiz = await response.json();
      setGeneratedQuiz(quiz);
      toast.success(`${quiz.questions.length}개의 문제가 생성되었습니다!`);
    } catch (error: any) {
      console.error('Quiz generation error:', error);
      toast.error(error.message || '문제 생성 중 오류가 발생했습니다.');
    } finally {
      setIsGenerating(false);
    }
  };

  // 퀴즈 제출 핸들러
  const handleQuizComplete = (answers: UserAnswers) => {
    setUserAnswers(answers);
    setCurrentTab('result');

    // localStorage에 결과 저장
    if (plan && generatedQuiz && sessionId && date) {
      saveQuizResult(
        plan.id,
        sessionId,
        plan.subject,
        plan.textbook,
        undefined,
        date,
        generatedQuiz,
        answers
      );
    }
  };

  // 다시 풀기
  const handleRetry = () => {
    setUserAnswers({});
    setCurrentTab('solve');
  };

  // 처음으로 (문제 재생성)
  const handleBackToSetup = () => {
    setGeneratedQuiz(null);
    setUserAnswers({});
    setCurrentTab('solve');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <SectionLoading />
      </div>
    );
  }

  if (!plan) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-col gap-2">
            {/* 상단: 뒤로가기 + 제목 */}
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                onClick={handleBack}
                className="gap-2 h-9"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">일일 계획으로</span>
              </Button>
              <h1 className="text-base sm:text-lg font-bold text-gray-900">
                AI 문제 풀이
              </h1>
            </div>

            {/* 하단: 날짜 + 과목 */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-2 bg-primary-50 px-3 py-1.5 rounded border border-gray-300">
                <Calendar className="h-4 w-4 text-primary-600" />
                <span className="text-sm font-semibold text-gray-800">{formatDateToFull(date!)}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 bg-primary-600 text-white px-3 py-1.5 rounded shadow-sm">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="text-sm font-bold">{plan.subject}</span>
                </div>
                {plan.textbook && (
                  <div className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded border border-gray-300">
                    <span className="text-xs font-semibold text-gray-600">교재:</span>
                    <span className="text-sm font-semibold text-gray-900">{plan.textbook}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-300">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1">
            <button
              onClick={() => generatedQuiz && setCurrentTab('solve')}
              disabled={!generatedQuiz}
              className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
                currentTab === 'solve'
                  ? 'border-primary-600 text-primary-600 bg-primary-50'
                  : generatedQuiz
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  : 'border-transparent text-gray-400 cursor-not-allowed opacity-50'
              }`}
            >
              📝 문제 풀이
            </button>
            <button
              onClick={() => userAnswers && Object.keys(userAnswers).length > 0 && setCurrentTab('result')}
              disabled={!userAnswers || Object.keys(userAnswers).length === 0}
              className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
                currentTab === 'result'
                  ? 'border-primary-600 text-primary-600 bg-primary-50'
                  : userAnswers && Object.keys(userAnswers).length > 0
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  : 'border-transparent text-gray-400 cursor-not-allowed opacity-50'
              }`}
            >
              🎯 결과
            </button>
            <button
              onClick={() => setCurrentTab('history')}
              className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
                currentTab === 'history'
                  ? 'border-primary-600 text-primary-600 bg-primary-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              📚 이전 결과
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6">
        {/* 문제 생성 전 설정 및 버튼 표시 */}
        {!isGenerating && !generatedQuiz && currentTab === 'solve' && (
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm max-w-lg mx-auto">
            <div className="space-y-6">
              {/* 아이콘 & 제목 */}
              <div className="text-center space-y-3">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl shadow-md">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    AI 문제 생성하기
                  </h2>
                  <p className="text-sm text-gray-600">
                    학습 내용을 바탕으로 문제를 생성합니다.
                  </p>
                </div>
              </div>

              {/* 문제 유형 선택 */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold text-gray-700">문제 유형</Label>
                <Select value={questionType} onValueChange={(value: any) => setQuestionType(value)}>
                  <SelectTrigger className="border-gray-300 text-center data-[placeholder]:text-gray-500 focus-visible:ring-0 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="multiple-choice">객관식 (4지선다)</SelectItem>
                    <SelectItem value="ox">OX 퀴즈</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 text-center leading-relaxed">
                  {questionType === 'multiple-choice'
                    ? '4개의 보기 중 정답을 선택하는 문제 10개가 생성됩니다.'
                    : 'O(맞다) 또는 X(틀리다)로 답하는 문제 10개가 생성됩니다.'}
                </p>
              </div>

              {/* 생성 버튼 */}
              <Button
                onClick={generateQuiz}
                className="w-full"
                size="lg"
              >
                AI 문제 생성하기
              </Button>

              {/* 안내 메시지 */}
              <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>생성된 문제는 언제든지 수정할 수 있습니다</span>
              </div>
            </div>
          </div>
        )}

        {/* 문제 생성 중 로딩 */}
        {isGenerating && (
          <div className="bg-primary-50 border border-gray-300 rounded-lg p-6 sm:p-8 shadow-sm">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                AI가 문제를 생성하고 있습니다
              </h2>
              <div className="max-w-md mx-auto space-y-2">
                <p className="text-sm text-gray-700">
                  학습 내용을 바탕으로 10개의 {questionType === 'multiple-choice' ? '객관식' : 'OX'} 문제를 만들고 있어요.
                </p>
                <p className="text-sm text-gray-600">
                  잠시만 기다려주세요! 곧 멋진 문제가 준비됩니다. ✨
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 문제 풀이 */}
        {!isGenerating && currentTab === 'solve' && generatedQuiz && (
          <QuizSolver quiz={generatedQuiz} onComplete={handleQuizComplete} />
        )}

        {/* 결과 */}
        {!isGenerating && currentTab === 'result' && generatedQuiz && (
          <QuizResult
            quiz={generatedQuiz}
            userAnswers={userAnswers}
            onRetry={handleRetry}
            onBackToSetup={handleBackToSetup}
          />
        )}

        {/* 이전 결과 */}
        {currentTab === 'history' && sessionId && (
          <QuizHistory sessionId={sessionId} />
        )}
      </div>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <SectionLoading />
      </div>
    }>
      <QuizPageContent />
    </Suspense>
  );
}
