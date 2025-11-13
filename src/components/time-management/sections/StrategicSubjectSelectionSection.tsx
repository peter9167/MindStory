'use client';

import React from 'react';
import EmbeddedStrategicSubjectSelection from './EmbeddedStrategicSubjectSelection';
import { AITutorGuide } from '../AITutorGuide';

interface StrategicSubjectSelectionSectionProps {
  isEditMode: boolean;
  sessionId: string;
  isCompleted?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function StrategicSubjectSelectionSection({
  isEditMode,
  sessionId,
  isCompleted = false,
  onHandlerReady
}: StrategicSubjectSelectionSectionProps) {
  // AI 가이드 초기 펼침 상태 계산
  const alreadyShown = typeof window !== 'undefined' && localStorage.getItem('ai-teacher-shown-strategicSubjects');
  const shouldBeExpanded = !isCompleted && !alreadyShown;

  return (
    <div className="space-y-6">
      <AITutorGuide
        title="AI 학습 가이드"
        objectives={[
          "① 자주해야 할 과목에 대한 우선순위를 정할 수 있다.",
          "② 과목별 목표와 도움받을 수 있는 자원을 찾을 수 있다."
        ]}
        method="이번 시험에 가장 집중해야 할 과목을 전략 과목으로 정하고 목표와 구체적 방법을 모색하여 예상 시험 범위와 전략을 수립한다."
        requiredFields={[]}
        enhanced={shouldBeExpanded}
        initiallyExpanded={shouldBeExpanded}
      />

      {/* 전략과목 선정 - 임베디드 컴포넌트 */}
      <EmbeddedStrategicSubjectSelection
        isEditMode={isEditMode}
        sessionId={sessionId}
        onHandlerReady={onHandlerReady}
      />
    </div>
  );
}