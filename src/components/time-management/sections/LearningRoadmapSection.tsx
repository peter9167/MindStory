'use client';

import { Card, CardContent } from '@/components/ui/card';
import EmbeddedLearningRoadmap, { LearningRoadmapData } from './EmbeddedLearningRoadmap';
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
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: LearningRoadmapSectionProps) {
  return (
    <div className="space-y-6">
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