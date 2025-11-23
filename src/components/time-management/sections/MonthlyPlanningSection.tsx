'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import MonthlyPlanning from '../../self-observation/MonthlyPlanning';
import { SectionLoading } from '@/components/ui/section-loading';
import type { FixedScheduleSettings } from '@/types/time-management';

interface MonthlyPlanningData {
  selectedMonth: string;
  events: any[];
  dailyPlans: any[];
}

interface MonthlyPlanningSectionProps {
  isEditMode: boolean;
  onDataChange: (data: MonthlyPlanningData) => void;
  sessionId: string;
  isCompleted?: boolean;
  sessionData?: {
    studySubjects?: any[];
    strategicSubjects?: any[];
    learningRoadmap?: any;
    startDate?: string;
    endDate?: string;
  };
  fixedScheduleData?: FixedScheduleSettings | null;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function MonthlyPlanningSection({
  isEditMode,
  onDataChange,
  sessionId,
  isCompleted = false,
  sessionData,
  fixedScheduleData,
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
        <SectionLoading />
      ) : (
        <MonthlyPlanning
          onDataChange={handleMonthlyPlanningDataChange}
          sessionData={sessionData}
          sessionId={sessionId}
          fixedScheduleData={fixedScheduleData}
          onManualSave={onManualSave}
          hasPendingChanges={hasPendingChanges}
          isAutoSaving={isAutoSaving}
          onHandlerReady={onHandlerReady}
        />
      )}
    </div>
  );
}