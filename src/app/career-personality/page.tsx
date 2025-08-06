'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Play, RotateCcw, TrendingUp, Users, Lightbulb, Target, Briefcase, Zap } from 'lucide-react';
import CareerPersonalityTest from '@/components/career-personality/CareerPersonalityTest';
import CareerPersonalityResult from '@/components/career-personality/CareerPersonalityResult';

interface HollandCode {
  code: string;
  nameKr: string;
  nameEn: string;
  description: string;
  characteristics: string;
}

interface TestProgress {
  isStarted: boolean;
  isCompleted: boolean;
  currentStep: 'intro' | 'test' | 'result';
  resultId?: number;
}

export default function CareerPersonalityPage() {
  const [hollandCodes, setHollandCodes] = useState<HollandCode[]>([]);
  const [testProgress, setTestProgress] = useState<TestProgress>({
    isStarted: false,
    isCompleted: false,
    currentStep: 'intro',
  });
  const [loading, setLoading] = useState(true);

  // Holland Codes 데이터 로드
  useEffect(() => {
    const fetchHollandCodes = async () => {
      try {
        const response = await fetch('/api/career-personality/holland-codes');
        if (response.ok) {
          const codes = await response.json();
          setHollandCodes(codes);
        }
      } catch (error) {
        console.error('Holland Codes 로드 실패:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHollandCodes();
  }, []);

  const handleStartTest = () => {
    setTestProgress(prev => ({
      ...prev,
      isStarted: true,
      currentStep: 'test'
    }));
  };

  const handleTestComplete = (resultId: number) => {
    setTestProgress({
      isStarted: true,
      isCompleted: true,
      currentStep: 'result',
      resultId
    });
  };

  const handleRestartTest = () => {
    setTestProgress({
      isStarted: false,
      isCompleted: false,
      currentStep: 'intro'
    });
  };

  const getHollandCodeIcon = (code: string) => {
    const icons = {
      R: Briefcase,
      I: TrendingUp,
      A: Lightbulb,
      S: Users,
      E: Target,
      C: Zap
    };
    return icons[code as keyof typeof icons] || Briefcase;
  };

  const getHollandCodeColor = (code: string) => {
    const colors = {
      R: 'bg-blue-100 text-blue-800 border-blue-200',
      I: 'bg-green-100 text-green-800 border-green-200',
      A: 'bg-purple-100 text-purple-800 border-purple-200',
      S: 'bg-pink-100 text-pink-800 border-pink-200',
      E: 'bg-orange-100 text-orange-800 border-orange-200',
      C: 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[code as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">진로성격 평가를 준비하고 있습니다...</p>
          </div>
        </div>
      </div>
    );
  }

  // 테스트 진행 중
  if (testProgress.currentStep === 'test') {
    return (
      <div className="container mx-auto px-4 py-8">
        <CareerPersonalityTest onComplete={handleTestComplete} />
      </div>
    );
  }

  // 결과 페이지
  if (testProgress.currentStep === 'result' && testProgress.resultId) {
    return (
      <div className="container mx-auto px-4 py-8">
        <CareerPersonalityResult 
          resultId={testProgress.resultId} 
          onRestart={handleRestartTest}
        />
      </div>
    );
  }

  // 소개 페이지
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* 헤더 */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-4">진로성격 평가</h1>
        <p className="text-xl text-muted-foreground mb-6">
          Holland 이론 기반 진로 적성을 발견해보세요
        </p>
        <div className="flex justify-center gap-2 mb-6">
          <Badge variant="secondary">10개 문항 (테스트)</Badge>
          <Badge variant="secondary">약 2분 소요</Badge>
          <Badge variant="secondary">과학적 검증</Badge>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">평가 개요</TabsTrigger>
          <TabsTrigger value="holland-codes">Holland 코드</TabsTrigger>
          <TabsTrigger value="guide">평가 가이드</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                진로성격 평가란?
              </CardTitle>
              <CardDescription>
                Holland의 직업흥미이론을 바탕으로 개발된 과학적 진로 탐색 도구입니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold">평가 특징</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• 성격 특성과 능력을 종합적으로 평가</li>
                    <li>• 6가지 Holland 코드 기반 분석</li>
                    <li>• 개인의 흥미와 적성을 과학적으로 측정</li>
                    <li>• 진로 방향성과 직업 선택에 도움</li>
                  </ul>
                </div>
                <div className="space-y-4">
                  <h3 className="font-semibold">활용 방법</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• 진로 탐색 및 직업 선택 시 참고</li>
                    <li>• 전공 선택과 학습 방향 설정</li>
                    <li>• 개인 강점 파악 및 개발</li>
                    <li>• 팀 구성 및 역할 배정 참고</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="text-center">
            <Button 
              size="lg" 
              onClick={handleStartTest}
              className="px-8 py-6 text-lg"
            >
              <Play className="mr-2 h-5 w-5" />
              평가 시작하기
            </Button>
            <p className="text-sm text-muted-foreground mt-2">
              정확한 결과를 위해 솔직하게 답변해 주세요
            </p>
          </div>
        </TabsContent>

        <TabsContent value="holland-codes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Holland 6가지 성격 유형</CardTitle>
              <CardDescription>
                각 유형의 특성을 미리 살펴보세요
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {hollandCodes.map((code) => {
                  const Icon = getHollandCodeIcon(code.code);
                  return (
                    <Card key={code.code} className="relative">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${getHollandCodeColor(code.code)}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{code.nameKr}</CardTitle>
                            <CardDescription className="text-sm">
                              {code.nameEn} ({code.code})
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-sm text-muted-foreground mb-3">
                          {code.description}
                        </p>
                        <div className="space-y-1">
                          <p className="text-xs font-medium">주요 특성</p>
                          <div className="flex flex-wrap gap-1">
                            {code.characteristics.split(', ').map((char, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {char}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guide" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>평가 방법</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">1</div>
                    <div>
                      <p className="font-medium">질문 읽기</p>
                      <p className="text-sm text-muted-foreground">각 문항을 신중하게 읽어보세요</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">2</div>
                    <div>
                      <p className="font-medium">솔직한 응답</p>
                      <p className="text-sm text-muted-foreground">자신의 실제 성향에 맞게 응답하세요</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">3</div>
                    <div>
                      <p className="font-medium">결과 확인</p>
                      <p className="text-sm text-muted-foreground">상세한 분석 결과를 확인하세요</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>주의사항</CardTitle>
              </CardHeader>
              <CardContent>
                <Alert>
                  <AlertDescription className="space-y-2">
                    <p>• 정확한 결과를 위해 솔직하게 답변해 주세요</p>
                    <p>• 깊이 생각하지 말고 직감적으로 선택하세요</p>
                    <p>• 중간에 중단하면 처음부터 다시 시작해야 합니다</p>
                    <p>• 평가는 약 2분 정도 소요됩니다 (테스트 버전)</p>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>

          <div className="text-center">
            <Button 
              size="lg" 
              onClick={handleStartTest}
              className="px-8 py-6 text-lg"
            >
              <Play className="mr-2 h-5 w-5" />
              평가 시작하기
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}