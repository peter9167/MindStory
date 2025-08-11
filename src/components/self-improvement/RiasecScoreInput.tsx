'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { RiasecScoresInput } from '@/types/career-personality-camp';

interface RiasecScores {
  personality: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
  };
  ability: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
  };
  total: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
  };
  careerCode: string;
}

interface Props {
  onScoresSave?: (scores: RiasecScoresInput) => Promise<void>;
  isLoading?: boolean;
  onScoresChange?: (scores: RiasecScores) => void;
  initialScores?: RiasecScores;
}

export default function RiasecScoreInput({ onScoresSave: _onScoresSave, isLoading: _isLoading = false, onScoresChange, initialScores }: Props) {
  const [scores, setScores] = useState<RiasecScores>(() => {
    if (initialScores) {
      return initialScores;
    }
    return {
      personality: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
      ability: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
      total: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
      careerCode: ''
    };
  });

  const riasecLabels = {
    R: '현실형',
    I: '탐구형', 
    A: '예술형',
    S: '사회형',
    E: '진취형',
    C: '관습형'
  };

  const riasecOrder = useMemo(() => ['R', 'I', 'A', 'S', 'E', 'C'], []); // RIASEC 순서 정의
  const prevScoresRef = useRef<string>('');
  const initializedRef = useRef<boolean>(false);

  // 유효한 점수인지 확인하는 함수 - 모든 필드가 0보다 커야 함
  const hasValidScores = Object.values(scores.personality).every(score => score > 0) &&
                        Object.values(scores.ability).every(score => score > 0);

  // initialScores가 변경되면 scores 상태 업데이트 (한 번만)
  useEffect(() => {
    if (initialScores && !initializedRef.current) {
      setScores(initialScores);
      initializedRef.current = true;
    }
  }, [initialScores]);


  // 각 행별 최고점과 평균 기준 진로코드 생성
  useEffect(() => {
    // 평균 점수 계산 (성격적성 + 능력적성) / 2
    const averageScores = {
      R: (scores.personality.R + scores.ability.R) / 2,
      I: (scores.personality.I + scores.ability.I) / 2,
      A: (scores.personality.A + scores.ability.A) / 2,
      S: (scores.personality.S + scores.ability.S) / 2,
      E: (scores.personality.E + scores.ability.E) / 2,
      C: (scores.personality.C + scores.ability.C) / 2
    };

    // 진로코드 생성 (평균 점수 기준 상위 2개 유형)
    const sortedTypes = Object.entries(averageScores)
      .sort(([typeA, scoreA], [typeB, scoreB]) => {
        // 점수가 같으면 RIASEC 순서로 우선순위 결정
        if (scoreB === scoreA) {
          return riasecOrder.indexOf(typeA) - riasecOrder.indexOf(typeB);
        }
        return scoreB - scoreA;
      })
      .slice(0, 2) // 상위 2개만
      .map(([type]) => type);
    
    // 유효한 점수가 있을 때만 진로코드 생성, 없으면 빈 문자열
    const careerCode = hasValidScores ? sortedTypes.join('') : '';

    setScores(prev => ({
      ...prev,
      total: averageScores,
      careerCode
    }));
  }, [scores.personality, scores.ability, riasecOrder, hasValidScores]);

  // 점수 변경 시 부모에 알림 (별도 useEffect) - 이전 값과 비교해서 실제 변경시만 호출
  useEffect(() => {
    const currentScoresString = JSON.stringify(scores);
    if (onScoresChange && prevScoresRef.current !== currentScoresString) {
      prevScoresRef.current = currentScoresString;
      onScoresChange(scores);
    }
  }, [scores, onScoresChange]);

  // 각 행별 상위 2개 찾기 함수
  const getTopTwoInRow = (rowScores: Record<string, number>) => {
    const maxScore = Math.max(...Object.values(rowScores));
    if (maxScore === 0) return [];
    
    // 최고점과 같은 점수를 가진 모든 유형들을 찾고, RIASEC 순서로 정렬
    const topScores = riasecOrder.filter(key => rowScores[key] === maxScore);
    
    // 최고점이 2개 이상이면 상위 2개만, 1개면 2등도 찾기
    if (topScores.length >= 2) {
      return topScores.slice(0, 2);
    } else {
      // 2등 찾기
      const remainingScores = riasecOrder.filter(key => {
        const score = rowScores[key];
        return score !== undefined && score < maxScore && score > 0;
      });
      if (remainingScores.length === 0) return topScores;
      
      const remainingValues = remainingScores.map(key => rowScores[key]).filter(score => score !== undefined) as number[];
      if (remainingValues.length === 0) return topScores;
      
      const secondMaxScore = Math.max(...remainingValues);
      const secondScores = riasecOrder.filter(key => rowScores[key] === secondMaxScore);
      
      return [...topScores, ...(secondScores.slice(0, 1))]; // 1등 + 2등 1개
    }
  };

  const updateScore = (category: 'personality' | 'ability', type: keyof typeof riasecLabels, value: string) => {
    const numValue = parseInt(value) || 0;
    setScores(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [type]: numValue
      }
    }));
  };

  return (
    <Card className="w-full bg-gradient-to-br from-white to-slate-50 shadow-lg border border-slate-200">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-slate-700 to-slate-600 bg-clip-text text-transparent">
            RIASEC 진로성격 점수
          </CardTitle>
        </div>
        <p className="text-slate-600 mt-2">
          성격적성과 능력적성 점수를 입력하면 자동으로 진로코드가 계산됩니다.
        </p>
      </CardHeader>
      
      <CardContent>
        <div className="overflow-x-auto">
          <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-slate-200">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 to-slate-100">
                  <th className="w-20 px-3 py-4 text-center font-semibold text-slate-700 border-r border-slate-200 text-sm">
                    구분
                  </th>
                  {Object.entries(riasecLabels).map(([key, label]) => (
                    <th key={key} className="px-2 py-4 text-center font-semibold text-slate-700 border-r border-slate-200">
                      <div className="space-y-1">
                        <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-white font-bold text-sm ${
                          key === 'R' ? 'bg-rose-400' : 
                          key === 'I' ? 'bg-blue-400' : 
                          key === 'A' ? 'bg-purple-400' : 
                          key === 'S' ? 'bg-emerald-400' : 
                          key === 'E' ? 'bg-amber-400' : 
                          'bg-indigo-400'
                        }`}>
                          {key}
                        </div>
                        <div className="text-xs text-slate-600">{label}</div>
                      </div>
                    </th>
                  ))}
                  <th className="w-24 px-3 py-4 text-center font-semibold text-slate-700 text-sm border-r border-slate-200">
                    진로코드
                  </th>
                </tr>
              </thead>
              <tbody className="">
                {/* 성격적성 행 */}
                <tr className="bg-gradient-to-r from-blue-50/40 to-sky-50/40 hover:from-blue-50/60 hover:to-sky-50/60 transition-all duration-200">
                  <td className="px-3 py-4 font-semibold text-slate-800 bg-white border-r border-slate-200 text-sm">
                    성격적성
                  </td>
                  {Object.keys(riasecLabels).map((key) => {
                    const personalityTopTwo = getTopTwoInRow(scores.personality);
                    const isTopScore = personalityTopTwo.includes(key);
                    return (
                      <td key={key} className={`px-2 py-4 text-center border-r border-slate-200 ${isTopScore ? 'bg-yellow-100' : ''}`}>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={scores.personality[key as keyof typeof riasecLabels] || ''}
                          onChange={(e) => updateScore('personality', key as keyof typeof riasecLabels, e.target.value)}
                          className="w-full h-10 text-center font-semibold border border-slate-300 rounded-md bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-200 transition-all duration-200 text-sm"
                          placeholder="0"
                        />
                      </td>
                    );
                  })}
                  <td className="px-3 py-4 text-center font-bold text-base bg-gradient-to-r from-blue-50/40 to-sky-50/40 text-slate-800 border-r border-slate-200">
                    {getTopTwoInRow(scores.personality).join('')}
                  </td>
                </tr>

                {/* 능력적성 행 */}
                <tr className="bg-gradient-to-r from-emerald-50/40 to-teal-50/40 hover:from-emerald-50/60 hover:to-teal-50/60 transition-all duration-200">
                  <td className="px-3 py-4 font-semibold text-slate-800 bg-white border-r border-slate-200 text-sm">
                    능력적성
                  </td>
                  {Object.keys(riasecLabels).map((key) => {
                    const abilityTopTwo = getTopTwoInRow(scores.ability);
                    const isTopScore = abilityTopTwo.includes(key);
                    return (
                      <td key={key} className={`px-2 py-4 text-center border-r border-slate-200 ${isTopScore ? 'bg-yellow-100' : ''}`}>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={scores.ability[key as keyof typeof riasecLabels] || ''}
                          onChange={(e) => updateScore('ability', key as keyof typeof riasecLabels, e.target.value)}
                          className="w-full h-10 text-center font-semibold border border-slate-300 rounded-md bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-200 transition-all duration-200 text-sm"
                          placeholder="0"
                        />
                      </td>
                    );
                  })}
                  <td className="px-3 py-4 text-center font-bold text-base bg-gradient-to-r from-emerald-50/40 to-teal-50/40 text-slate-800 border-r border-slate-200">
                    {getTopTwoInRow(scores.ability).join('')}
                  </td>
                </tr>

                {/* 종합 행 */}
                <tr className="bg-gradient-to-r from-slate-50/60 to-slate-100/60">
                  <td className="px-3 py-4 font-bold text-center text-slate-800 bg-white border-r border-slate-200 text-sm">
                    종합
                  </td>
                  {Object.keys(riasecLabels).map((key) => {
                    const score = scores.total[key as keyof typeof riasecLabels];
                    const isTopInFinal = scores.careerCode.includes(key);
                    return (
                      <td key={key} className={`px-2 py-4 text-center border-r border-slate-200 ${isTopInFinal ? 'bg-amber-100/80' : ''}`}>
                        <span className={`text-sm font-bold ${isTopInFinal ? 'text-amber-700' : 'text-slate-700'}`}>
                          {score.toFixed(1)}
                        </span>
                      </td>
                    );
                  })}
                  <td className="px-3 py-4 text-center font-bold text-xl bg-gradient-to-r from-slate-50/60 to-slate-100/60 text-slate-800 border-r border-slate-200">
                    {scores.careerCode}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}