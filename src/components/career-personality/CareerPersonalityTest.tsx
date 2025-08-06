'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, Check, CheckCircle, ChevronLeft, ChevronRight, Circle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface CareerPersonalityQuestion {
  id: number;
  questionText: string;
  questionType: 'personality' | 'ability';
  hollandCode: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
}


interface CareerPersonalityTestProps {
  onComplete: (resultId: number) => void;
}

export default function CareerPersonalityTest({ onComplete }: CareerPersonalityTestProps) {
  const [questions, setQuestions] = useState<CareerPersonalityQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, { personality: boolean; ability: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [resultId, setResultId] = useState<number | null>(null);

  // 질문 데이터 로드
  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const response = await fetch('/api/career-personality/questions');
        if (response.ok) {
          const data = await response.json();
          setQuestions(data.questions);
        } else {
          setError('질문을 불러오는데 실패했습니다.');
        }
      } catch (error) {
        console.error('질문 로드 실패:', error);
        setError('질문을 불러오는데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  // 테스트 시작 (결과 ID 생성)
  useEffect(() => {
    const startTest = async () => {
      try {
        const response = await fetch('/api/career-personality/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        if (response.ok) {
          const data = await response.json();
          setResultId(data.resultId);
        } else {
          setError('테스트를 시작할 수 없습니다.');
        }
      } catch (error) {
        console.error('테스트 시작 실패:', error);
        setError('테스트를 시작할 수 없습니다.');
      }
    };

    if (questions.length > 0) {
      startTest();
    }
  }, [questions]);

  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.values(responses).filter(response =>
    response.personality || response.ability
  ).length;
  const progressPercentage = (answeredCount / totalQuestions) * 100;

  const handlePersonalityResponse = (questionId: number, checked: boolean) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: {
        personality: checked,
        ability: prev[questionId]?.ability || false
      }
    }));
  };

  const handleAbilityResponse = (questionId: number, checked: boolean) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: {
        personality: prev[questionId]?.personality || false,
        ability: checked
      }
    }));
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const goToQuestion = (index: number) => {
    setCurrentQuestionIndex(index);
  };

  const submitTest = async () => {
    if (!resultId) {
      toast.error('테스트 ID가 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
      return;
    }

    if (answeredCount < totalQuestions) {
      toast.error('모든 질문에 답변해주세요.');
      return;
    }

    setSubmitting(true);

    try {
      // 응답 저장
      const responseData = questions.map(question => ({
        questionId: question.id,
        personalityResponse: responses[question.id]?.personality || false,
        abilityResponse: responses[question.id]?.ability || false
      }));

      const responseSubmission = await fetch('/api/career-personality/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resultId,
          responses: responseData
        })
      });

      if (!responseSubmission.ok) {
        throw new Error('응답 저장에 실패했습니다.');
      }

      // 결과 계산
      const calculation = await fetch('/api/career-personality/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId })
      });

      if (!calculation.ok) {
        const errorData = await calculation.json();
        console.error('계산 API 에러:', errorData);
        throw new Error(`결과 계산에 실패했습니다: ${errorData.error?.message || calculation.statusText}`);
      }

      toast.success('평가가 완료되었습니다!');
      onComplete(resultId);

    } catch (error) {
      console.error('테스트 제출 실패:', error);
      toast.error('테스트 제출에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  const getHollandCodeColor = (code: string) => {
    const colors = {
      R: 'bg-blue-100 text-blue-800',
      I: 'bg-green-100 text-green-800',
      A: 'bg-purple-100 text-purple-800',
      S: 'bg-pink-100 text-pink-800',
      E: 'bg-orange-100 text-orange-800',
      C: 'bg-gray-100 text-gray-800'
    };
    return colors[code as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getQuestionTypeLabel = (type: string) => {
    return type === 'personality' ? '성격' : '능력';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">평가 문항을 준비하고 있습니다...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>질문을 불러올 수 없습니다.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 진행 상황 헤더 */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>진로성격 평가</CardTitle>
              <CardDescription>
                질문 {currentQuestionIndex + 1} / {totalQuestions}
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{Math.round(progressPercentage)}%</div>
              <div className="text-sm text-muted-foreground">완료</div>
            </div>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </CardHeader>
      </Card>

      {/* 현재 질문 */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge className={getHollandCodeColor(currentQuestion.hollandCode)}>
              {currentQuestion.hollandCode}형
            </Badge>
            <Badge variant="outline">
              {getQuestionTypeLabel(currentQuestion.questionType)}
            </Badge>
          </div>
          <CardTitle className="text-xl leading-relaxed">
            {currentQuestion.questionText}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <p className="text-sm font-semibold text-blue-900">복수 선택 가능</p>
            </div>
            <p className="text-sm text-blue-800 leading-relaxed">
              각 문항에 대해 두 가지 관점에서 선택해주세요:
            </p>
            <div className="flex flex-wrap gap-4 mt-3">
              <div className="flex items-center gap-2 bg-white/70 px-3 py-2 rounded-lg">
                <Circle className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-700">성격적 특성</span>
              </div>
              <div className="flex items-center gap-2 bg-white/70 px-3 py-2 rounded-lg">
                <Check className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-700">수행 능력</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <Label
              htmlFor={`personality-${currentQuestion.id}`}
              className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
            >
              <Checkbox
                id={`personality-${currentQuestion.id}`}
                checked={responses[currentQuestion.id]?.personality || false}
                onCheckedChange={(checked) => handlePersonalityResponse(currentQuestion.id, checked as boolean)}
              />
              <div className="flex-1">
                <div className="font-medium text-blue-700 flex items-center gap-2">
                  <Circle className="w-4 h-4" /> 나의 성격과 같다
                </div>
              </div>
            </Label>

            <Label
              htmlFor={`ability-${currentQuestion.id}`}
              className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
            >
              <Checkbox
                id={`ability-${currentQuestion.id}`}
                checked={responses[currentQuestion.id]?.ability || false}
                onCheckedChange={(checked) => handleAbilityResponse(currentQuestion.id, checked as boolean)}
              />
              <div className="flex-1">
                <div className="font-medium text-green-700 flex items-center gap-2">
                  <Check className="w-4 h-4" /> 내가 잘하거나 잘 할 수 있다
                </div>
              </div>
            </Label>
          </div>

          <Separator />

          {/* 네비게이션 버튼 */}
          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              onClick={goToPreviousQuestion}
              disabled={currentQuestionIndex === 0}
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              이전
            </Button>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                답변 완료: {answeredCount}/{totalQuestions}
              </span>
              {answeredCount === totalQuestions && (
                <CheckCircle className="h-4 w-4 text-green-600" />
              )}
            </div>

            {currentQuestionIndex === totalQuestions - 1 ? (
              <Button
                onClick={submitTest}
                disabled={submitting}
                className="min-w-[100px]"
              >
                {submitting ? '제출 중...' : '평가 완료'}
              </Button>
            ) : (
              <Button
                onClick={goToNextQuestion}
              >
                다음
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 질문 네비게이션 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">질문 네비게이션</CardTitle>
          <CardDescription>
            클릭하여 특정 질문으로 이동할 수 있습니다
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((question, index) => (
              <Button
                key={question.id}
                variant={index === currentQuestionIndex ? "default" :
                  (responses[question.id]?.personality || responses[question.id]?.ability) ? "secondary" : "outline"}
                size="sm"
                className="w-full relative"
                onClick={() => goToQuestion(index)}
              >
                {index + 1}
                {(responses[question.id]?.personality || responses[question.id]?.ability) && (
                  <CheckCircle className="absolute -top-1 -right-1 h-3 w-3 text-green-600" />
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}