'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Loader2 } from 'lucide-react';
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

// 퀴즈 생성 가능 여부 체크
const canGenerateQuiz = (plan: DailyPlan): boolean => {
  if (!plan.subject || plan.subject.trim() === '') return false;
  const hasContent =
    (plan.learningContent && plan.learningContent.trim() !== '') ||
    (plan.selfStudyStory && plan.selfStudyStory.trim() !== '') ||
    (plan.coreTalk && plan.coreTalk.trim() !== '');
  return hasContent;
};

function QuizPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const planId = searchParams.get('planId');
  const date = searchParams.get('date');
  const sessionId = searchParams.get('sessionId');
  const returnTab = searchParams.get('returnTab');

  const [currentTab, setCurrentTab] = useState<QuizTab>('solve');
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [allPlans, setAllPlans] = useState<DailyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuiz, setGeneratedQuiz] = useState<GeneratedQuiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<UserAnswers>({});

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

        // 모든 계획과 현재 계획 저장
        setAllPlans(plans);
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

  // 과목 선택 시 URL 업데이트
  const handleSubjectChange = (newPlanId: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set('planId', newPlanId);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  // 퀴즈 생성 가능한 과목 목록 필터링
  const availablePlans = allPlans.filter(canGenerateQuiz);

  // 자동 퀴즈 생성
  useEffect(() => {
    const generateQuiz = async () => {
      if (!plan || generatedQuiz || isGenerating) return;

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
            questionType: 'short-answer',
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
        handleBack(); // 에러 시 뒤로 가기
      } finally {
        setIsGenerating(false);
      }
    };

    generateQuiz();
  }, [plan, generatedQuiz, isGenerating]);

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
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4" />
          <p className="text-gray-600">데이터를 불러오는 중...</p>
        </div>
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
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            {/* 뒤로 가기 버튼 */}
            <Button
              variant="ghost"
              onClick={handleBack}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">일일 계획으로</span>
            </Button>

            {/* 제목 */}
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">
              AI 문제 풀이
            </h1>

            {/* 빈 공간 (레이아웃 균형) */}
            <div className="w-9 h-9"></div>
          </div>
        </div>
      </div>

      {/* Info Bar */}
      <div className="bg-primary-50 border-b border-primary-100">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-col gap-3">
            {/* 상단: 날짜와 과목 선택 */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="text-sm text-gray-600">
                📅 {formatDateToFull(date!)}
              </div>
              {availablePlans.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-700">과목 선택:</span>
                  <Select value={plan.id} onValueChange={handleSubjectChange}>
                    <SelectTrigger className="w-[180px] h-8 border-gray-700 justify-center text-center text-sm data-[placeholder]:text-gray-500 focus-visible:ring-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availablePlans.map((p) => (
                        <SelectItem key={p.id} value={p.id} className="text-sm">
                          {p.subject}
                          {p.textbook && ` - ${p.textbook}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            {/* 하단: 과목 정보 */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-700">과목:</span>
                <span className="text-sm font-bold text-gray-900">{plan.subject}</span>
              </div>
              {plan.textbook && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-700">교재:</span>
                  <span className="text-sm text-gray-900">{plan.textbook}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1 sm:gap-2">
            <button
              onClick={() => generatedQuiz && setCurrentTab('solve')}
              disabled={!generatedQuiz}
              className={`px-4 py-3 text-sm sm:text-base font-medium border-b-2 transition-colors ${
                currentTab === 'solve'
                  ? 'border-primary-600 text-primary-600'
                  : generatedQuiz
                  ? 'border-transparent text-gray-500 hover:text-gray-700'
                  : 'border-transparent text-gray-400 cursor-not-allowed'
              }`}
            >
              문제 풀이
            </button>
            <button
              onClick={() => userAnswers && Object.keys(userAnswers).length > 0 && setCurrentTab('result')}
              disabled={!userAnswers || Object.keys(userAnswers).length === 0}
              className={`px-4 py-3 text-sm sm:text-base font-medium border-b-2 transition-colors ${
                currentTab === 'result'
                  ? 'border-primary-600 text-primary-600'
                  : userAnswers && Object.keys(userAnswers).length > 0
                  ? 'border-transparent text-gray-500 hover:text-gray-700'
                  : 'border-transparent text-gray-400 cursor-not-allowed'
              }`}
            >
              결과
            </button>
            <button
              onClick={() => setCurrentTab('history')}
              className={`px-4 py-3 text-sm sm:text-base font-medium border-b-2 transition-colors ${
                currentTab === 'history'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              이전 결과
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {isGenerating && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12">
            <div className="text-center space-y-4">
              <Loader2 className="h-16 w-16 animate-spin text-primary-600 mx-auto" />
              <h2 className="text-2xl font-bold text-gray-900">AI가 문제를 생성하고 있습니다</h2>
              <p className="text-gray-600">
                학습 내용을 바탕으로 10개의 주관식 문제를 만들고 있어요.<br />
                잠시만 기다려주세요!
              </p>
            </div>
          </div>
        )}

        {!isGenerating && currentTab === 'solve' && generatedQuiz && (
          <QuizSolver quiz={generatedQuiz} onComplete={handleQuizComplete} />
        )}

        {!isGenerating && currentTab === 'result' && generatedQuiz && (
          <QuizResult
            quiz={generatedQuiz}
            userAnswers={userAnswers}
            onRetry={handleRetry}
            onBackToSetup={handleBackToSetup}
          />
        )}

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
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4" />
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    }>
      <QuizPageContent />
    </Suspense>
  );
}
