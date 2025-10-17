'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import MonthlyPlanning from '../../self-observation/MonthlyPlanning';
// 자동 저장 기능 제거 - 수동 저장만 사용

interface MonthlyPlanningData {
  selectedMonth: string;
  events: any[];
  dailyPlans: any[];
}

interface MonthlyPlanningSectionProps {
  isEditMode: boolean;
  onDataChange: (data: MonthlyPlanningData) => void;
  sessionId: string;
  sessionData?: {
    studySubjects?: any[];
    strategicSubjects?: any[];
    learningRoadmap?: any;
  };
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function MonthlyPlanningSection({
  isEditMode,
  onDataChange,
  sessionId,
  sessionData,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: MonthlyPlanningSectionProps) {
  const [planningData, setPlanningData] = useState<MonthlyPlanningData>({
    selectedMonth: '',
    events: [],
    dailyPlans: []
  });

  const [isLoading, setIsLoading] = useState(false);

  // onDataChange를 ref로 관리하여 무한 루프 방지
  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => {
    onDataChangeRef.current = onDataChange;
  }, [onDataChange]);

  // 자동 저장 제거 - MonthlyPlanning 컴포넌트에서 수동 저장 처리

  // MonthlyPlanning 컴포넌트에서 데이터 변경 시 처리
  const handleMonthlyPlanningDataChange = useCallback((data: any) => {
    const newData = {
      selectedMonth: data.selectedMonth || '',
      events: data.events || [],
      dailyPlans: data.dailyPlans || []
    };

    // 데이터가 실제로 변경된 경우에만 업데이트
    setPlanningData(prev => {
      if (JSON.stringify(prev) === JSON.stringify(newData)) {
        return prev; // 변경사항이 없으면 이전 상태 유지
      }
      return newData;
    });
  }, []);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading) {
      onDataChangeRef.current(planningData);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planningData, isLoading]);

  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600" />
          <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
        </div>
      ) : (
        <MonthlyPlanning
          onDataChange={handleMonthlyPlanningDataChange}
          sessionData={sessionData}
          sessionId={sessionId}
          onManualSave={onManualSave}
          hasPendingChanges={hasPendingChanges}
          isAutoSaving={isAutoSaving}
          onHandlerReady={onHandlerReady}
        />
      )}
    </div>
  );
}