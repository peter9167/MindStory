'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import EmbeddedStrategicSubjectSelection from './EmbeddedStrategicSubjectSelection';
import { AITutorGuide } from '../AITutorGuide';

interface StrategicSubjectData {
  educationLevel: string;
  currentGrades: {
    rows: Array<{
      id: string;
      grade: string;
      semester: string;
      exam: string;
      subjectScores: Array<{
        id: string;
        subject: string;
        score: string;
        grade: string;
      }>;
    }>;
  };
  strategicSubjects: Array<{
    id: string;
    rank: '1순위' | '2순위';
    subjectType: '전략과목1' | '전략과목2' | '취약과목1' | '취약과목2' | '주요과목1' | '주요과목2';
    subjectName: string;
    targetScore: string;
    grade: string;
    resources: string;
    support: string;
  }>;
  otherSubjects: Array<{
    id: string;
    subjectName: string;
    score: string;
    grade: string;
    note: string;
  }>;
  totalScore: string;
  examScopes: Array<{
    id: string;
    subject: string;
    scope: string;
    count: number | string;
    resources: string;
  }>;
}

interface StrategicSubjectSelectionSectionProps {
  isEditMode: boolean;
  onDataChange: (data: StrategicSubjectData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function StrategicSubjectSelectionSection({
  isEditMode,
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: StrategicSubjectSelectionSectionProps) {
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const handleInput = (e: Event) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      ) {
        if (!showGuide) {
          setShowGuide(true);
        }
      }
    };

    document.addEventListener('input', handleInput);

    return () => {
      document.removeEventListener('input', handleInput);
    };
  }, [showGuide]);

  return (
    <div className="space-y-6">
      {showGuide && (
        <AITutorGuide
          title="AI 학습 가이드"
          objectives={[
            "① 자주해야 할 과목에 대한 우선순위를 정할 수 있다.",
            "② 과목별 목표와 도움받을 수 있는 자원을 찾을 수 있다."
          ]}
          method="이번 시험에 가장 집중해야 할 과목을 전략 과목으로 정하고 목표와 구체적 방법을 모색하여 예상 시험 범위와 전략을 수립한다."
          requiredFields={[]}
          enhanced={true}
        />
      )}

      {/* 전략과목 선정 - 임베디드 컴포넌트 */}
      <EmbeddedStrategicSubjectSelection
        isEditMode={isEditMode}
        onDataChange={onDataChange}
        sessionId={sessionId}
        onManualSave={onManualSave}
        hasPendingChanges={hasPendingChanges}
        isAutoSaving={isAutoSaving}
        onHandlerReady={onHandlerReady}
      />
    </div>
  );
}