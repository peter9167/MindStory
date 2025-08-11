'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEffect, useState } from 'react';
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
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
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
        </div>
      </CardContent>
    </Card>
  );
}