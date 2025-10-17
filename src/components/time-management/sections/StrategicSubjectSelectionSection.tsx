'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import EmbeddedStrategicSubjectSelection from './EmbeddedStrategicSubjectSelection';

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
  return (
    <div className="space-y-6">
      {/* 활동 목표 및 방법 안내 카드 */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-gray-50 p-4 rounded-lg border border-border">
              <p className="text-sm text-gray-700 leading-relaxed font-semibold">
                ① 자주해야 할 과목에 대한 우선순위를 정할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2 font-semibold">
                ② 과목별 목표와 도움받을 수 있는 자원을 찾을 수 있다.
              </p>
            </div>
          </div>

          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-gray-50 p-4 rounded-lg border border-border">
              <p className="text-sm text-gray-700 font-semibold">
                이번 시험에 가장 집중해야 할 과목을 전략 과목으로 정하고 목표와 구체적 방법을 모색하여 예상 시험 범위와 전략을 수립한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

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