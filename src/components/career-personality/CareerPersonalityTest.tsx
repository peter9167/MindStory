'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, CheckCircle, ChevronLeft, ChevronRight, Circle, X } from 'lucide-react';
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
  const [responses, setResponses] = useState<Record<number, 'agree' | 'disagree' | null>>({});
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
  const answeredCount = Object.values(responses).filter(response => response !== null).length;
  const progressPercentage = (answeredCount / totalQuestions) * 100;

  const handleResponse = (questionId: number, response: 'agree' | 'disagree') => {
    setResponses(prev => ({
      ...prev,
      [questionId]: response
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

  const fillRandomAnswers = () => {
    const newResponses: Record<number, 'agree' | 'disagree'> = {};
    questions.forEach((question) => {
      // 6개 맞음(agree), 2개 틀림(disagree)의 비율로 랜덤 생성
      const random = Math.random();
      newResponses[question.id] = random < 0.75 ? 'agree' : 'disagree'; // 75% 확률로 agree
    });
    setResponses(newResponses);
    toast.success('모든 답변이 채워졌습니다!');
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
      const responseData = questions.map(question => {
        const response = responses[question.id];
        return {
          questionId: question.id,
          personalityResponse: response === 'agree',
          abilityResponse: response === 'agree'
        };
      });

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
              <Button
                onClick={fillRandomAnswers}
                variant="outline"
                size="sm"
                className="mt-2 text-xs"
              >
                채우기 (테스트용)
              </Button>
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
          <div className="space-y-4">
            <Button
              variant={responses[currentQuestion.id] === 'agree' ? 'default' : 'outline'}
              className="w-full justify-start h-auto p-4 text-left"
              onClick={() => handleResponse(currentQuestion.id, 'agree')}
            >
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  responses[currentQuestion.id] === 'agree' 
                    ? 'bg-green-500 border-green-500 text-white' 
                    : 'border-green-500 text-green-500'
                }`}>
                  <Circle className="w-4 h-4 fill-current" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-green-700">
                    그렇다
                  </div>
                </div>
              </div>
            </Button>

            <Button
              variant={responses[currentQuestion.id] === 'disagree' ? 'default' : 'outline'}
              className="w-full justify-start h-auto p-4 text-left"
              onClick={() => handleResponse(currentQuestion.id, 'disagree')}
            >
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  responses[currentQuestion.id] === 'disagree' 
                    ? 'bg-red-500 border-red-500 text-white' 
                    : 'border-red-500 text-red-500'
                }`}>
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-red-700">
                    그렇지 않다
                  </div>
                </div>
              </div>
            </Button>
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
                disabled={submitting || answeredCount < totalQuestions}
                className="min-w-[100px]"
              >
                {submitting ? '제출 중...' : '평가 완료'}
              </Button>
            ) : (
              <Button
                onClick={goToNextQuestion}
                disabled={responses[currentQuestion.id] === null || responses[currentQuestion.id] === undefined}
              >
                다음
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}