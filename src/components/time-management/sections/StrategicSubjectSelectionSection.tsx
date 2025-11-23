'use client';

import React from 'react';
import EmbeddedStrategicSubjectSelection from './EmbeddedStrategicSubjectSelection';

interface StrategicSubjectSelectionSectionProps {
  isEditMode: boolean;
  sessionId: string;
  isCompleted?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function StrategicSubjectSelectionSection({
  isEditMode,
  sessionId,
  onHandlerReady
}: StrategicSubjectSelectionSectionProps) {
  return (
    <div className="space-y-6">
      {/* 전략과목 선정 - 임베디드 컴포넌트 */}
      <EmbeddedStrategicSubjectSelection
        isEditMode={isEditMode}
        sessionId={sessionId}
        onHandlerReady={onHandlerReady}
      />
    </div>
  );
}