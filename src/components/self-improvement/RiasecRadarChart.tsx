'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from 'recharts';

interface RiasecScores {
  R: number;
  I: number;
  A: number;
  S: number;
  E: number;
  C: number;
}

interface RiasecRadarChartProps {
  personality: RiasecScores;
  ability: RiasecScores;
  total: RiasecScores;
  careerCode: string;
}

export default function RiasecRadarChart({ personality, ability, total, careerCode }: RiasecRadarChartProps) {
  // 레이더 차트용 데이터 변환
  const getRadarChartData = () => {
    return [
      {
        subject: '현실형(R)',
        성격: personality.R,
        능력: ability.R,
        총점: total.R,
        fullMark: 100
      },
      {
        subject: '탐구형(I)',
        성격: personality.I,
        능력: ability.I,
        총점: total.I,
        fullMark: 100
      },
      {
        subject: '예술형(A)',
        성격: personality.A,
        능력: ability.A,
        총점: total.A,
        fullMark: 100
      },
      {
        subject: '사회형(S)',
        성격: personality.S,
        능력: ability.S,
        총점: total.S,
        fullMark: 100
      },
      {
        subject: '진취형(E)',
        성격: personality.E,
        능력: ability.E,
        총점: total.E,
        fullMark: 100
      },
      {
        subject: '관습형(C)',
        성격: personality.C,
        능력: ability.C,
        총점: total.C,
        fullMark: 100
      }
    ];
  };

  return (
    <Card className="w-full shadow-lg border-0 bg-gradient-to-br from-white to-slate-50 mt-8">
      <CardHeader className="text-center pb-6">
        <CardTitle className="text-2xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          나의 RIASEC 진로성격 분석
        </CardTitle>
        <CardDescription className="text-base">
          진로코드 <span className="font-bold text-lg text-blue-600">{careerCode}</span> 영역별 상세 분석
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
                name="성격적성"
                dataKey="성격"
                stroke="var(--color-primary-500)"
                fill="var(--color-primary-500)"
                fillOpacity={0.1}
                strokeWidth={3}
                dot={{ fill: 'var(--color-primary-500)', strokeWidth: 2, r: 5 }}
                strokeDasharray="0"
              />
              <Radar
                name="능력적성"
                dataKey="능력"
                stroke="var(--color-primary-600)"
                fill="var(--color-primary-600)"
                fillOpacity={0.1}
                strokeWidth={3}
                dot={{ fill: 'var(--color-primary-600)', strokeWidth: 2, r: 5 }}
              />
              <Radar
                name="종합점수"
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

        {/* 진로코드 설명 */}
        <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
          <div className="text-center">
            <h4 className="text-lg font-semibold text-slate-800 mb-2">
              나의 진로코드: <span className="text-2xl font-bold text-blue-600">{careerCode}</span>
            </h4>
            <p className="text-sm text-slate-600">
              상위 2개 영역의 조합으로 나타낸 나의 진로성격 유형입니다.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}