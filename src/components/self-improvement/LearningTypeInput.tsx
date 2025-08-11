'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { LearningTypeScores } from './LearningTypeRadarChart';

interface LearningTypeInputProps {
  onScoresChange: (scores: LearningTypeScores) => void;
  initialScores?: LearningTypeScores;
  isLoading?: boolean;
}

/**
 * 학습 유형 점수 입력 컴포넌트
 * 8개 학습 유형별 점수를 입력받아 차트에 반영
 */
export default function LearningTypeInput({ 
  onScoresChange, 
  initialScores,
  isLoading = false 
}: LearningTypeInputProps) {
  const [scores, setScores] = useState<LearningTypeScores>(
    initialScores || {
      행동: 0,
      경험: 0,
      성찰: 0,
      사고: 0
    }
  );

  // initialScores가 변경될 때 scores 업데이트
  useEffect(() => {
    if (initialScores) {
      setScores(initialScores);
    }
  }, [initialScores]);

  // 점수 변경 핸들러
  const handleScoreChange = (type: keyof LearningTypeScores, value: string) => {
    const numValue = Math.min(Math.max(parseInt(value) || 0, 0), 100);
    const newScores = { ...scores, [type]: numValue };
    setScores(newScores);
    onScoresChange(newScores);
  };

  // 모든 점수가 유효한지 확인
  const isValidScores = Object.values(scores).every(score => score > 0 && score <= 100);

  // 점수 초기화
  const handleReset = () => {
    const resetScores: LearningTypeScores = {
      행동: 0,
      경험: 0,
      성찰: 0,
      사고: 0
    };
    setScores(resetScores);
    onScoresChange(resetScores);
    toast.info('학습 유형 점수가 초기화되었습니다.');
  };

  // 예시 데이터 입력
  const handleLoadExample = () => {
    const exampleScores: LearningTypeScores = {
      행동: 75,
      경험: 82,
      성찰: 65,
      사고: 58
    };
    setScores(exampleScores);
    onScoresChange(exampleScores);
    toast.success('예시 점수가 입력되었습니다.');
  };

  // 학습 유형별 설정 (4축 - Kolb 학습유형)
  const learningTypes = [
    { 
      key: '행동' as keyof LearningTypeScores, 
      label: '행동', 
      description: '활동적 실험',
      color: 'bg-emerald-100', 
      textColor: 'text-emerald-700' 
    },
    { 
      key: '경험' as keyof LearningTypeScores, 
      label: '경험', 
      description: '구체적 경험',
      color: 'bg-blue-100', 
      textColor: 'text-blue-700' 
    },
    { 
      key: '성찰' as keyof LearningTypeScores, 
      label: '성찰', 
      description: '반성적 관찰',
      color: 'bg-purple-100', 
      textColor: 'text-purple-700' 
    },
    { 
      key: '사고' as keyof LearningTypeScores, 
      label: '사고', 
      description: '추상적 개념화',
      color: 'bg-amber-100', 
      textColor: 'text-amber-700' 
    }
  ];

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-800">학습 유형 점수 입력</span>
          <div className="flex space-x-2">
            <Button
              onClick={handleLoadExample}
              variant="outline"
              size="sm"
              disabled={isLoading}
            >
              예시 입력
            </Button>
            <Button
              onClick={handleReset}
              variant="outline"
              size="sm"
              disabled={isLoading}
            >
              초기화
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="text-sm text-gray-600 mb-4">
            <p className="mb-2">각 학습 스타일 구간별 점수를 0-100점 범위로 입력해주세요.</p>
            <p className="text-xs text-emerald-600">💡 Kolb 학습유형 이론에 기반한 4가지 학습 선호도를 측정합니다.</p>
          </div>
          
          {/* 점수 입력 그리드 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {learningTypes.map(type => (
              <div key={type.key} className={`p-4 rounded-xl ${type.color} border-2 border-transparent hover:border-emerald-200 transition-all`}>
                <Label htmlFor={type.key} className={`text-sm font-semibold ${type.textColor} mb-1 block`}>
                  {type.label}
                </Label>
                <div className="text-xs text-gray-600 mb-3">
                  {type.description}
                </div>
                <Input
                  id={type.key}
                  type="number"
                  min="0"
                  max="100"
                  value={scores[type.key] || ''}
                  onChange={(e) => handleScoreChange(type.key, e.target.value)}
                  className="text-center font-bold text-lg border-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="0-100"
                  disabled={isLoading}
                />
              </div>
            ))}
          </div>

          {/* 입력 상태 표시 */}
          <div className="flex items-center justify-between mt-6 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
            <div className="text-sm text-emerald-700 font-medium">
              입력된 유형: {Object.values(scores).filter(score => score > 0).length}/4
            </div>
            <div className={`text-sm font-semibold px-3 py-1 rounded-full ${
              isValidScores 
                ? 'text-emerald-700 bg-emerald-100' 
                : 'text-amber-700 bg-amber-100'
            }`}>
              {isValidScores ? '✓ 모든 점수 입력 완료' : '점수를 모두 입력해주세요'}
            </div>
          </div>

          {/* 합계 및 평균 표시 */}
          {isValidScores && (
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="text-center p-4 bg-white/70 rounded-xl border border-emerald-200 shadow-sm">
                <div className="text-sm text-slate-600 mb-1">총합</div>
                <div className="text-2xl font-bold text-emerald-600">
                  {Object.values(scores).reduce((sum, score) => sum + score, 0)}점
                </div>
              </div>
              <div className="text-center p-4 bg-white/70 rounded-xl border border-emerald-200 shadow-sm">
                <div className="text-sm text-slate-600 mb-1">평균</div>
                <div className="text-2xl font-bold text-teal-600">
                  {Math.round(Object.values(scores).reduce((sum, score) => sum + score, 0) / 4)}점
                </div>
              </div>
            </div>
          )}

          {/* 학습 유형 미리보기 */}
          {isValidScores && (
            <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-sm text-slate-600 text-center">
                <span className="font-medium">💡 입력이 완료되면 아래에서 나의 학습유형을 확인할 수 있습니다!</span>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}