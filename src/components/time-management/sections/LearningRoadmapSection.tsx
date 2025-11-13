'use client';

import { Card, CardContent } from '@/components/ui/card';
import EmbeddedLearningRoadmap, { LearningRoadmapData } from './EmbeddedLearningRoadmap';
import { AITutorGuide } from '../AITutorGuide';
import { useState, useEffect } from 'react';
import type { TimeManagementSessionData } from '@/lib/api/sessions';
import type { FixedScheduleSettings } from '@/types/time-management';

interface LearningRoadmapSectionProps {
  isEditMode: boolean;
  onDataChange: (data: LearningRoadmapData) => void;
  sessionId: string;
  sessionData: TimeManagementSessionData | null;
  fixedScheduleData: FixedScheduleSettings | null;
  isCompleted?: boolean;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function LearningRoadmapSection({
  isEditMode,
  onDataChange,
  sessionId,
  sessionData,
  fixedScheduleData,
  isCompleted = false,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: LearningRoadmapSectionProps) {
  // AI 가이드 초기 펼침 상태 계산
  const alreadyShown = typeof window !== 'undefined' && localStorage.getItem('ai-teacher-shown-learningRoadmap');
  const shouldBeExpanded = !isCompleted && !alreadyShown;

  return (
    <div className="space-y-6">
      <AITutorGuide
        title="AI 학습 가이드"
        objectives={[
          "① 특정 기간 활용 가능한 공부 시간을 파악할 수 있다.",
          "② 특정 기간 동안 학습할 분량의 과제와 목표를 정한다."
        ]}
        method="고정 시간 조사 자료를 통해 공부 가능 시간을 조사하고, 과목별 교재에서 학습해야 할 학습량을 기록하여 체계적인 학습 계획을 수립한다."
        requiredFields={[]}
        enhanced={shouldBeExpanded}
        initiallyExpanded={shouldBeExpanded}
      />

      {/* 학습 로드맵 - 임베디드 컴포넌트 */}
      <EmbeddedLearningRoadmap
        isEditMode={isEditMode}
        onDataChange={onDataChange}
        sessionId={sessionId}
        sessionData={sessionData}
        fixedScheduleData={fixedScheduleData}
        onManualSave={onManualSave}
        hasPendingChanges={hasPendingChanges}
        isAutoSaving={isAutoSaving}
        onHandlerReady={onHandlerReady}
      />
    </div>
  );
}