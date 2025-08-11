'use client';

import { useCallback } from 'react';
import { CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import LearningTypeInput from './LearningTypeInput';
import LearningTypeRadarChart, { LearningTypeScores } from './LearningTypeRadarChart';

/**
 * 학습 유형 데이터 구조 (점수 + 기본 필드)
 */
export interface LearningTypeData {
  currentState: string;
  selfInterpretation: string;
  scores?: LearningTypeScores;
}

interface LearningTypeSectionProps {
  data: LearningTypeData;
  isEditMode: boolean;
  isLoading: boolean;
  onDataChange: (field: string, value: string) => void;
  onScoresChange: (scores: LearningTypeScores) => void;
}

/**
 * 학습 유형 섹션 컴포넌트
 * 학습 유형 점수 입력, 방사형 차트, 현재 상태와 자기 해석 텍스트를 담당
 */
export default function LearningTypeSection({
  data,
  isEditMode,
  isLoading,
  onDataChange,
  onScoresChange
}: LearningTypeSectionProps) {

  /**
   * 학습 유형 점수 변경 시 호출되는 콜백
   */
  const handleLearningTypeScoresChange = useCallback((scores: LearningTypeScores) => {
    onScoresChange(scores);
  }, [onScoresChange]);

  return (
    <CardContent>
      <div className="space-y-6">
        {/* 학습 유형 점수 입력 */}
        {isEditMode && (
          <LearningTypeInput
            onScoresChange={handleLearningTypeScoresChange}
            initialScores={data.scores}
            isLoading={isLoading}
          />
        )}

        {/* 학습 유형 차트 표시 */}
        {data.scores && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <LearningTypeRadarChart
              scores={data.scores}
            />
          </div>
        )}

        {/* 기존 텍스트 입력 필드들 */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* 현재의 모습 입력 영역 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <h4 className="font-medium text-gray-800">현재의 모습</h4>
            </div>
            {isEditMode ? (
              <Textarea
                placeholder="학습 유형에 대한 현재 상태를 자유롭게 적어보세요..."
                value={data.currentState}
                onChange={(e) => onDataChange('currentState', e.target.value)}
                className="min-h-[120px] resize-none"
              />
            ) : (
              <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                {data.currentState || '내용이 입력되지 않았습니다.'}
              </div>
            )}
          </div>

          {/* 자기 해석 입력 영역 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full" />
              <h4 className="font-medium text-gray-800">자기 해석</h4>
            </div>
            {isEditMode ? (
              <Textarea
                placeholder="학습 유형에 대한 자기 분석과 해석을 적어보세요..."
                value={data.selfInterpretation}
                onChange={(e) => onDataChange('selfInterpretation', e.target.value)}
                className="min-h-[120px] resize-none"
              />
            ) : (
              <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                {data.selfInterpretation || '내용이 입력되지 않았습니다.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </CardContent>
  );
}