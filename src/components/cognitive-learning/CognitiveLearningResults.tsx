'use client';

import { Button } from '@/components/ui/button';
import { abilityInfo, learningStyles, type AbilityKey, type LearningStyleKey } from '@/lib/data/cognitive-questions';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell } from 'recharts';

interface CognitiveLearningResultsProps {
  userName: string;
  userSchool: string;
  abilityScores: Record<AbilityKey, number>;
  learningStyle: LearningStyleKey;
  styleScores: Record<LearningStyleKey, number>;
  onRetake: () => void;
}

export default function CognitiveLearningResults({
  userName,
  userSchool,
  abilityScores,
  learningStyle,
  styleScores,
  onRetake,
}: CognitiveLearningResultsProps) {
  const styleInfo = learningStyles[learningStyle];

  const radarData = (Object.keys(abilityInfo) as AbilityKey[]).map((ability) => ({
    ability: abilityInfo[ability].name,
    score: abilityScores[ability],
    fullMark: 72,
  }));

  const barData = (Object.keys(abilityInfo) as AbilityKey[]).map((ability) => ({
    name: abilityInfo[ability].name,
    score: abilityScores[ability],
    percentage: Math.round((abilityScores[ability] / 72) * 100),
    color: abilityInfo[ability].color,
  }));

  const styleBarData = (Object.keys(learningStyles) as LearningStyleKey[]).map((style) => ({
    name: style,
    score: styleScores[style],
    color: learningStyles[style].color,
    isDominant: style === learningStyle,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-fuchsia-900 p-4 pb-20">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-72 h-72 bg-violet-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-20 w-80 h-80 bg-fuchsia-500/20 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-4xl mx-auto">
        <div className="text-center mb-8 pt-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 mb-4 shadow-lg">
            <span className="text-3xl">🧠</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            {userName}님의 학습유형 분석
          </h1>
          <p className="text-violet-200">{userSchool}</p>
        </div>

        {/* 주요 학습유형 */}
        <div
          className="backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border-2 mb-6"
          style={{ borderColor: styleInfo.color }}
        >
          <div className="text-center">
            <span className="text-6xl mb-4 block">{styleInfo.icon}</span>
            <h2 className="text-2xl font-bold text-white mb-1">{styleInfo.title}</h2>
            <p className="text-lg mb-4" style={{ color: styleInfo.color }}>{styleInfo.subtitle}</p>
            <p className="text-violet-200 text-sm leading-relaxed max-w-2xl mx-auto">
              {styleInfo.description}
            </p>
          </div>

          <div className="mt-6 grid md:grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                <span>✨</span> 주요 특징
              </h3>
              <ul className="space-y-2">
                {styleInfo.features.map((feature, idx) => (
                  <li key={idx} className="text-violet-200 text-sm flex items-start gap-2">
                    <span className="text-violet-400 mt-1">•</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                <span>🚀</span> 추천 전략
              </h3>
              <ul className="space-y-2">
                {styleInfo.strategies.map((strategy, idx) => (
                  <li key={idx} className="text-violet-200 text-sm flex items-start gap-2">
                    <span className="text-fuchsia-400 mt-1">→</span>
                    {strategy}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* 학습유형 점수 */}
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border border-white/20 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📊</span> 학습유형별 성향
          </h2>
          <div className="space-y-3">
            {styleBarData.map((style) => (
              <div key={style.name} className="flex items-center gap-3">
                <div className="w-16 text-right">
                  <span className="text-2xl">{learningStyles[style.name].icon}</span>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className={`text-sm font-medium ${style.isDominant ? 'text-white' : 'text-violet-200'}`}>
                      {style.name}
                    </span>
                    <span className="text-violet-300 text-sm">{style.score}%</span>
                  </div>
                  <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${style.score}%`,
                        backgroundColor: style.color,
                        opacity: style.isDominant ? 1 : 0.6,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 인지능력 레이더 차트 */}
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border border-white/20 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>🎯</span> 인지능력 프로필
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#ffffff20" />
                <PolarAngleAxis
                  dataKey="ability"
                  tick={{ fill: '#e9d5ff', fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 72]}
                  tick={{ fill: '#ffffff50', fontSize: 9 }}
                />
                <Radar
                  name="점수"
                  dataKey="score"
                  stroke="#d946ef"
                  fill="#d946ef"
                  fillOpacity={0.4}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 인지능력 상세 */}
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border border-white/20 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📈</span> 인지능력별 점수
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical">
                <XAxis type="number" domain={[0, 72]} tick={{ fill: '#e9d5ff', fontSize: 10 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: '#e9d5ff', fontSize: 11 }}
                  width={65}
                />
                <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 인지능력 카드 */}
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {(Object.entries(abilityInfo) as [AbilityKey, typeof abilityInfo[AbilityKey]][]).map(([ability, info]) => {
            const score = abilityScores[ability];
            const percentage = Math.round((score / 72) * 100);

            return (
              <div
                key={ability}
                className="backdrop-blur-xl bg-white/10 rounded-2xl p-4 border border-white/20"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                    style={{ backgroundColor: info.color + '30' }}
                  >
                    {info.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-white">{info.name}</h3>
                      <span className="text-white font-bold">{percentage}%</span>
                    </div>
                    <p className="text-violet-300 text-xs">{info.description}</p>
                  </div>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{ width: `${percentage}%`, backgroundColor: info.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <button
            onClick={onRetake}
            className="px-8 py-4 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-semibold shadow-lg shadow-violet-500/30 hover:shadow-xl hover:shadow-violet-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            다시 검사하기
          </button>
        </div>
      </div>
    </div>
  );
}
