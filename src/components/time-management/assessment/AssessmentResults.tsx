'use client';

import { useRouter } from 'next/navigation';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell } from 'recharts';
import { Button } from '@/components/ui/button';
import { categoryInfo, type CategoryKey } from '@/lib/data/assessment-questions';
import { CategoryScores } from '@/lib/validations/assessment';

interface AssessmentResultsProps {
  userName: string;
  userGrade: string;
  categoryScores: CategoryScores;
  totalScore: number;
}

export default function AssessmentResults({ userName, userGrade, categoryScores, totalScore }: AssessmentResultsProps) {
  const router = useRouter();
  const totalPercentage = Math.round((totalScore / 120) * 100);

  const categories: CategoryKey[] = [
    'timeAwareness',
    'timeAllocation',
    'gapTime',
    'planDesign',
    'selfCheck',
    'executionControl',
  ];

  const radarData = categories.map((cat) => ({
    category: categoryInfo[cat].name,
    score: categoryScores[cat],
    fullMark: 20,
  }));

  const barData = categories.map((cat) => ({
    name: categoryInfo[cat].name,
    score: categoryScores[cat],
    percentage: Math.round((categoryScores[cat] / 20) * 100),
    color: categoryInfo[cat].color,
  }));

  const getLevel = (score: number) => {
    const percentage = (score / 20) * 100;
    if (percentage >= 70) return { level: '높음', color: '#22c55e', bg: '#dcfce7' };
    if (percentage >= 50) return { level: '보통', color: '#f59e0b', bg: '#fef3c7' };
    return { level: '낮음', color: '#ef4444', bg: '#fee2e2' };
  };

  const getInterpretation = (category: CategoryKey, score: number) => {
    const percentage = (score / 20) * 100;
    if (percentage >= 70) return categoryInfo[category].high;
    if (percentage >= 50) return categoryInfo[category].medium;
    return categoryInfo[category].low;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4 pb-20">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-4xl mx-auto">
        <div className="text-center mb-8 pt-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 mb-4 shadow-lg">
            <span className="text-3xl">📊</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            {userName}님의 시간관리 역량 분석
          </h1>
          <p className="text-purple-200">{userGrade}</p>
        </div>

        {/* Total Score */}
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border border-white/20 mb-6">
          <div className="text-center mb-4">
            <div className="inline-block">
              <div className="text-6xl font-bold text-white mb-1">
                {totalPercentage}<span className="text-2xl text-purple-300">점</span>
              </div>
              <div className="text-purple-300 text-sm">종합 점수 (120점 만점 중 {totalScore}점)</div>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#ffffff20" />
                <PolarAngleAxis dataKey="category" tick={{ fill: '#e9d5ff', fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 20]} tick={{ fill: '#ffffff50', fontSize: 10 }} />
                <Radar name="점수" dataKey="score" stroke="#a855f7" fill="#a855f7" fillOpacity={0.4} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border border-white/20 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📈</span> 영역별 점수
          </h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical">
                <XAxis type="number" domain={[0, 20]} tick={{ fill: '#e9d5ff', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#e9d5ff', fontSize: 11 }} width={70} />
                <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Analysis */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span>💡</span> 영역별 상세 분석
          </h2>

          {categories.map((cat) => {
            const score = categoryScores[cat];
            const levelInfo = getLevel(score);
            const interpretation = getInterpretation(cat, score);
            const percentage = Math.round((score / 20) * 100);

            return (
              <div key={cat} className="backdrop-blur-xl bg-white/10 rounded-2xl p-5 border border-white/20">
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
                    style={{ backgroundColor: categoryInfo[cat].color + '30' }}
                  >
                    {categoryInfo[cat].icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-bold text-white">{categoryInfo[cat].name}</h3>
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-1 rounded-lg text-xs font-bold"
                          style={{ backgroundColor: levelInfo.bg, color: levelInfo.color }}
                        >
                          {levelInfo.level}
                        </span>
                        <span className="text-white font-bold">{percentage}%</span>
                      </div>
                    </div>
                    <p className="text-purple-200 text-xs mb-3">{categoryInfo[cat].description}</p>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-3">
                      <div
                        className="h-full rounded-full transition-all duration-1000"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: categoryInfo[cat].color,
                        }}
                      />
                    </div>
                    <p className="text-white/80 text-sm leading-relaxed">{interpretation}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirm Button */}
        <div className="mt-8 text-center">
          <Button
            onClick={() => router.push('/time-management')}
            className="px-8 py-4 rounded-xl bg-secondary-600 hover:bg-secondary-700 text-white font-semibold shadow-lg transition-all"
          >
            확인
          </Button>
        </div>
      </div>
    </div>
  );
}
