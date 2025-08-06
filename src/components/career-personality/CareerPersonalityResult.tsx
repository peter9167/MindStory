'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  RotateCcw, 
  Download, 
  Share2, 
  TrendingUp, 
  Users, 
  Lightbulb, 
  Target, 
  Briefcase, 
  Zap,
  BarChart3,
  Star,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface CareerPersonalityResult {
  id: number;
  userId: string;
  testDate: string;
  careerCode: string | null;
  totalScore: number;
  summary: string | null;
  details: {
    rPersonalityScore: number;
    rAbilityScore: number;
    rTotalScore: number;
    iPersonalityScore: number;
    iAbilityScore: number;
    iTotalScore: number;
    aPersonalityScore: number;
    aAbilityScore: number;
    aTotalScore: number;
    sPersonalityScore: number;
    sAbilityScore: number;
    sTotalScore: number;
    ePersonalityScore: number;
    eAbilityScore: number;
    eTotalScore: number;
    cPersonalityScore: number;
    cAbilityScore: number;
    cTotalScore: number;
  };
}

interface HollandCode {
  code: string;
  nameKr: string;
  nameEn: string;
  description: string;
  characteristics: string;
}

interface CareerPersonalityResultProps {
  resultId: number;
  onRestart: () => void;
}

export default function CareerPersonalityResult({ resultId, onRestart }: CareerPersonalityResultProps) {
  const [result, setResult] = useState<CareerPersonalityResult | null>(null);
  const [hollandCodes, setHollandCodes] = useState<HollandCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 결과 데이터 로드
        const [resultResponse, hollandResponse] = await Promise.all([
          fetch(`/api/career-personality/results?resultId=${resultId}`),
          fetch('/api/career-personality/holland-codes')
        ]);

        if (resultResponse.ok && hollandResponse.ok) {
          const resultData = await resultResponse.json();
          const hollandData = await hollandResponse.json();
          
          // API 응답 데이터 구조에 맞게 매핑
          const mappedResult = {
            id: resultData.id,
            userId: resultData.userId,
            testDate: resultData.createdAt,
            careerCode: resultData.recommendedCareerCode,
            totalScore: 0, // 추후 계산
            summary: resultData.summary,
            details: resultData.details
          };
          
          setResult(mappedResult);
          setHollandCodes(hollandData);
        } else {
          setError('결과를 불러오는데 실패했습니다.');
        }
      } catch (error) {
        console.error('데이터 로드 실패:', error);
        setError('결과를 불러오는데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [resultId]);

  const getHollandCodeInfo = (code: string) => {
    return hollandCodes.find(hc => hc.code === code);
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

  const getScoreData = () => {
    if (!result) return [];

    return [
      {
        code: 'R',
        name: '현실형',
        personalityScore: result.details.rPersonalityScore,
        abilityScore: result.details.rAbilityScore,
        totalScore: result.details.rTotalScore,
        maxScore: 10
      },
      {
        code: 'I',
        name: '탐구형',
        personalityScore: result.details.iPersonalityScore,
        abilityScore: result.details.iAbilityScore,
        totalScore: result.details.iTotalScore,
        maxScore: 10
      },
      {
        code: 'A',
        name: '예술형',
        personalityScore: result.details.aPersonalityScore,
        abilityScore: result.details.aAbilityScore,
        totalScore: result.details.aTotalScore,
        maxScore: 10
      },
      {
        code: 'S',
        name: '사회형',
        personalityScore: result.details.sPersonalityScore,
        abilityScore: result.details.sAbilityScore,
        totalScore: result.details.sTotalScore,
        maxScore: 10
      },
      {
        code: 'E',
        name: '진취형',
        personalityScore: result.details.ePersonalityScore,
        abilityScore: result.details.eAbilityScore,
        totalScore: result.details.eTotalScore,
        maxScore: 10
      },
      {
        code: 'C',
        name: '관습형',
        personalityScore: result.details.cPersonalityScore,
        abilityScore: result.details.cAbilityScore,
        totalScore: result.details.cTotalScore,
        maxScore: 10
      }
    ].sort((a, b) => b.totalScore - a.totalScore);
  };

  const getTopThreeTypes = () => {
    const scoreData = getScoreData();
    return scoreData.slice(0, 3);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: '나의 진로성격 평가 결과',
        text: `나의 진로성격 유형은 ${result?.careerCode}형입니다!`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('링크가 복사되었습니다!');
    }
  };

  const handleDownload = () => {
    toast.info('PDF 다운로드 기능은 준비 중입니다.');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">결과를 분석하고 있습니다...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || '결과를 찾을 수 없습니다.'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  // careerCode가 없으면 (아직 계산되지 않은 상태) 에러 표시
  if (!result.careerCode) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            테스트 결과가 아직 계산되지 않았습니다. 테스트를 완료해주세요.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const scoreData = getScoreData();
  const topThreeTypes = getTopThreeTypes();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* 결과 헤더 */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center gap-2 mb-4">
            {result.careerCode.split('').map((code, index) => {
              const Icon = getHollandCodeIcon(code);
              const info = getHollandCodeInfo(code);
              return (
                <div key={index} className={`p-3 rounded-full ${getHollandCodeColor(code)}`}>
                  <Icon className="h-6 w-6" />
                </div>
              );
            })}
          </div>
          <CardTitle className="text-3xl mb-2">
            나의 진로성격 유형
          </CardTitle>
          <div className="text-6xl font-bold text-primary mb-2">
            {result.careerCode}형
          </div>
          <CardDescription className="text-lg">
            {topThreeTypes.map(type => getHollandCodeInfo(type.code)?.nameKr).join(' · ')}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <div className="flex justify-center gap-4 mb-4">
            <Button onClick={handleShare} variant="outline">
              <Share2 className="mr-2 h-4 w-4" />
              공유하기
            </Button>
            <Button onClick={handleDownload} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              PDF 저장
            </Button>
            <Button onClick={onRestart} variant="outline">
              <RotateCcw className="mr-2 h-4 w-4" />
              다시 평가하기
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            평가일: {new Date(result.testDate).toLocaleDateString('ko-KR')}
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="summary" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="summary">종합 결과</TabsTrigger>
          <TabsTrigger value="scores">상세 점수</TabsTrigger>
          <TabsTrigger value="types">유형별 특성</TabsTrigger>
          <TabsTrigger value="recommendations">진로 추천</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="space-y-6">
          {/* 주요 특성 요약 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                나의 주요 특성
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                {topThreeTypes.map((type, index) => {
                  const info = getHollandCodeInfo(type.code);
                  const Icon = getHollandCodeIcon(type.code);
                  return (
                    <Card key={type.code} className="relative">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${getHollandCodeColor(type.code)}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{info?.nameKr}</CardTitle>
                            <CardDescription>{index + 1}순위 · {type.totalScore}점</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <Progress value={(type.totalScore / 10) * 100} className="mb-3" />
                        <p className="text-sm text-muted-foreground mb-3">
                          {info?.description}
                        </p>
                        <div className="space-y-1">
                          <p className="text-xs font-medium">주요 특성</p>
                          <div className="flex flex-wrap gap-1">
                            {info?.characteristics.split(', ').slice(0, 3).map((char, charIndex) => (
                              <Badge key={charIndex} variant="outline" className="text-xs">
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

          {/* AI 분석 요약 */}
          <Card>
            <CardHeader>
              <CardTitle>AI 분석 요약</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <p className="text-muted-foreground whitespace-pre-line">
                  {result.summary || '분석 요약이 아직 생성되지 않았습니다.'}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scores" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                전체 점수 분석
              </CardTitle>
              <CardDescription>
                각 유형별 성격과 능력 점수를 확인해보세요
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {scoreData.map((type) => {
                  const info = getHollandCodeInfo(type.code);
                  const Icon = getHollandCodeIcon(type.code);
                  return (
                    <div key={type.code} className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${getHollandCodeColor(type.code)}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center">
                            <h3 className="font-medium">{info?.nameKr} ({type.code})</h3>
                            <span className="font-bold">{type.totalScore}/10</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-3 gap-4 ml-11">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>성격</span>
                            <span>{type.personalityScore}/5</span>
                          </div>
                          <Progress value={(type.personalityScore / 5) * 100} className="h-2" />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>능력</span>
                            <span>{type.abilityScore}/5</span>
                          </div>
                          <Progress value={(type.abilityScore / 5) * 100} className="h-2" />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>총점</span>
                            <span>{type.totalScore}/10</span>
                          </div>
                          <Progress value={(type.totalScore / 10) * 100} className="h-2" />
                        </div>
                      </div>
                      
                      {type !== scoreData[scoreData.length - 1] && <Separator />}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="types" className="space-y-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {hollandCodes.map((code) => {
              const scoreInfo = scoreData.find(s => s.code === code.code);
              const Icon = getHollandCodeIcon(code.code);
              const isTopType = topThreeTypes.some(t => t.code === code.code);
              
              return (
                <Card key={code.code} className={`relative ${isTopType ? 'ring-2 ring-primary' : ''}`}>
                  {isTopType && (
                    <div className="absolute -top-2 -right-2">
                      <Badge className="bg-primary">TOP 3</Badge>
                    </div>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${getHollandCodeColor(code.code)}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{code.nameKr}</CardTitle>
                        <CardDescription>
                          {code.nameEn} ({code.code}) · {scoreInfo?.totalScore || 0}점
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Progress value={((scoreInfo?.totalScore || 0) / 10) * 100} className="mb-3" />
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
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>추천 진로 분야</CardTitle>
              <CardDescription>
                상위 3개 유형을 바탕으로 한 진로 추천입니다
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <Lightbulb className="h-4 w-4" />
                <AlertDescription>
                  진로 추천 기능은 현재 개발 중입니다. 
                  상세한 진로 가이드와 직업 정보는 추후 업데이트될 예정입니다.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}