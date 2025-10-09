'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import EmbeddedLearningRoadmap, { LearningRoadmapData } from './EmbeddedLearningRoadmap';

interface LearningRoadmapSectionProps {
  isEditMode: boolean;
  onDataChange: (data: LearningRoadmapData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function LearningRoadmapSection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: LearningRoadmapSectionProps) {
  return (
    <div className="space-y-6">
      {/* 활동 목표 및 방법 안내 카드 */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed font-semibold">
                ① 특정 기간 활용 가능한 공부 시간을 파악할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2 font-semibold">
                ② 특정 기간 동안 학습할 분량의 과제와 목표를 정한다.
              </p>
            </div>
          </div>

          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 font-semibold">
                고정 시간 조사 자료를 통해 공부 가능 시간을 조사하고, 과목별 교재에서 학습해야 할 학습량을 기록하여 체계적인 학습 계획을 수립한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 학습 로드맵 - 임베디드 컴포넌트 */}
      <EmbeddedLearningRoadmap 
        isEditMode={isEditMode} 
        onDataChange={onDataChange}
        sessionId={sessionId}
        onManualSave={onManualSave}
        hasPendingChanges={hasPendingChanges}
        isAutoSaving={isAutoSaving}
      />
    </div>
  );
}