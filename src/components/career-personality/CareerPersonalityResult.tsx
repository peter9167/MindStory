'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  TrendingUp, 
  Users, 
  Lightbulb, 
  Target, 
  Briefcase, 
  Zap,
  BarChart3,
  AlertCircle
} from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from 'recharts';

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
}

export default function CareerPersonalityResult({ resultId }: CareerPersonalityResultProps) {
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
        maxScore: 100
      },
      {
        code: 'I',
        name: '탐구형',
        personalityScore: result.details.iPersonalityScore,
        abilityScore: result.details.iAbilityScore,
        totalScore: result.details.iTotalScore,
        maxScore: 100
      },
      {
        code: 'A',
        name: '예술형',
        personalityScore: result.details.aPersonalityScore,
        abilityScore: result.details.aAbilityScore,
        totalScore: result.details.aTotalScore,
        maxScore: 100
      },
      {
        code: 'S',
        name: '사회형',
        personalityScore: result.details.sPersonalityScore,
        abilityScore: result.details.sAbilityScore,
        totalScore: result.details.sTotalScore,
        maxScore: 100
      },
      {
        code: 'E',
        name: '진취형',
        personalityScore: result.details.ePersonalityScore,
        abilityScore: result.details.eAbilityScore,
        totalScore: result.details.eTotalScore,
        maxScore: 100
      },
      {
        code: 'C',
        name: '관습형',
        personalityScore: result.details.cPersonalityScore,
        abilityScore: result.details.cAbilityScore,
        totalScore: result.details.cTotalScore,
        maxScore: 100
      }
    ].sort((a, b) => b.totalScore - a.totalScore);
  };

  // 상위 3개 유형 추출 함수 (현재 사용되지 않음)
  // const getTopThreeTypes = () => {
  //   const scoreData = getScoreData();
  //   return scoreData.slice(0, 3);
  // };

  // 레이더 차트용 데이터 변환 (0-100 점수 기준 - 성격, 능력, 총점)
  const getRadarChartData = () => {
    if (!result) return [];

    // 점수는 이미 0-100 범위이므로 직접 사용
    return [
      {
        subject: '현실형(R)',
        성격: result.details.rPersonalityScore,
        능력: result.details.rAbilityScore,
        총점: result.details.rTotalScore,
        fullMark: 100
      },
      {
        subject: '탐구형(I)',
        성격: result.details.iPersonalityScore,
        능력: result.details.iAbilityScore,
        총점: result.details.iTotalScore,
        fullMark: 100
      },
      {
        subject: '예술형(A)',
        성격: result.details.aPersonalityScore,
        능력: result.details.aAbilityScore,
        총점: result.details.aTotalScore,
        fullMark: 100
      },
      {
        subject: '사회형(S)',
        성격: result.details.sPersonalityScore,
        능력: result.details.sAbilityScore,
        총점: result.details.sTotalScore,
        fullMark: 100
      },
      {
        subject: '진취형(E)',
        성격: result.details.ePersonalityScore,
        능력: result.details.eAbilityScore,
        총점: result.details.eTotalScore,
        fullMark: 100
      },
      {
        subject: '관습형(C)',
        성격: result.details.cPersonalityScore,
        능력: result.details.cAbilityScore,
        총점: result.details.cTotalScore,
        fullMark: 100
      }
    ];
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      <div className="space-y-6">


        <div className="space-y-8">
          {/* 헤더 섹션 */}
          <div className="text-center space-y-4 py-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 mb-4">
              <BarChart3 className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent mb-2">
                나의 진로 성향 분석
              </h1>
              <p className="text-lg text-muted-foreground">
                Holland 이론 기반 진로 적성을 발견해보세요
              </p>
            </div>
          </div>

          {/* 레이더 차트 */}
          <Card className="shadow-lg border-0 bg-gradient-to-br from-white to-gray-50">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold mb-2">RIASEC 영역별 종합 분석</CardTitle>
              <CardDescription className="text-base">
                각 Holland 유형별 성격, 능력, 총점 분포를 시각적으로 확인해보세요
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[500px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={getRadarChartData()}>
                    <PolarGrid gridType="polygon" radialLines={true} />
                    <PolarAngleAxis 
                      dataKey="subject" 
                      className="text-sm font-medium"
                      tick={{ fontSize: 14, fontWeight: 500 }}
                    />
                    <PolarRadiusAxis 
                      angle={90} 
                      domain={[0, 100]} 
                      tick={{ fontSize: 12 }} 
                      tickCount={6}
                    />
                    <Radar
                      name="성격"
                      dataKey="성격"
                      stroke="var(--color-primary-500)"
                      fill="var(--color-primary-500)"
                      fillOpacity={0.1}
                      strokeWidth={3}
                      dot={{ fill: 'var(--color-primary-500)', strokeWidth: 2, r: 5 }}
                      strokeDasharray="0"
                    />
                    <Radar
                      name="능력"
                      dataKey="능력"
                      stroke="var(--color-primary-600)"
                      fill="var(--color-primary-600)"
                      fillOpacity={0.1}
                      strokeWidth={3}
                      dot={{ fill: 'var(--color-primary-600)', strokeWidth: 2, r: 5 }}
                    />
                    <Radar
                      name="총점"
                      dataKey="총점"
                      stroke="var(--color-secondary-500)"
                      fill="var(--color-secondary-500)"
                      fillOpacity={0.2}
                      strokeWidth={4}
                      dot={{ fill: 'var(--color-secondary-500)', strokeWidth: 3, r: 6 }}
                    />
                    <Legend 
                      wrapperStyle={{ paddingTop: '30px', fontSize: '14px', fontWeight: '500' }}
                      iconType="line"
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* 상세 점수 분석 */}
          <Card className="shadow-lg border-0 bg-gradient-to-br from-white to-gray-50">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold mb-2">영역별 상세 점수</CardTitle>
              <CardDescription className="text-base">
                각 유형별 성격과 능력 점수를 상세히 분석해보세요
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-8">
                {scoreData.map((type, index) => {
                  const info = getHollandCodeInfo(type.code);
                  const Icon = getHollandCodeIcon(type.code);
                  const isTop3 = index < 3;
                  return (
                    <div key={type.code} className={`relative p-6 rounded-xl border-2 transition-all hover:shadow-md ${
                      isTop3 
                        ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 shadow-sm' 
                        : 'bg-white border-gray-200'
                    }`}>
                      {isTop3 && (
                        <div className="absolute -top-3 -right-3">
                          <Badge className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-3 py-1 text-sm font-medium">
                            TOP {index + 1}
                          </Badge>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 mb-4">
                        <div className={`p-3 rounded-full ${getHollandCodeColor(type.code)} shadow-sm`}>
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center">
                            <div>
                              <h3 className="text-xl font-bold text-gray-900">{info?.nameKr}</h3>
                              <p className="text-sm text-gray-600">({type.code}) Holland 유형</p>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-gray-900">{type.totalScore}</div>
                              <div className="text-sm text-gray-500">/ 100점</div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-700">성격 적합도</span>
                            <span className="text-sm font-bold">{type.personalityScore}/100</span>
                          </div>
                          <Progress value={type.personalityScore} className="h-3" />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-700">능력 적합도</span>
                            <span className="text-sm font-bold">{type.abilityScore}/100</span>
                          </div>
                          <Progress value={type.abilityScore} className="h-3" />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-700">종합 점수</span>
                            <span className="text-sm font-bold text-purple-600">{type.totalScore}/100</span>
                          </div>
                          <Progress value={type.totalScore} className="h-3" />
                        </div>
                      </div>
                      
                      {index !== scoreData.length - 1 && <Separator className="mt-6" />}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}