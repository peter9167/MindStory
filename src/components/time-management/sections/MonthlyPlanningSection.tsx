'use client';

import React, { useState, useEffect, useCallback } from 'react';
import MonthlyPlanning from '../../self-observation/MonthlyPlanning';
import { useAutoSave } from '@/hooks/useAutoSave';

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
}

export default function MonthlyPlanningSection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  sessionData,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: MonthlyPlanningSectionProps) {
  const [planningData, setPlanningData] = useState<MonthlyPlanningData>({
    selectedMonth: '',
    events: [],
    dailyPlans: []
  });

  const [isLoading, setIsLoading] = useState(false);

  // MonthlyPlanning 컴포넌트가 자체적으로 자동 저장을 처리하므로
  // 여기서는 상태 표시만을 위한 더미 자동 저장 훅 사용
  const autoSaveStatus = useAutoSave({
    data: planningData,
    saveFunction: async (data: MonthlyPlanningData) => {
      // MonthlyPlanning 컴포넌트에서 직접 monthlyPlansApi와 weeklyPlanRowsApi를 사용하여 저장
      // 여기서는 별도 저장 로직이 필요 없음
      return;
    },
    enabled: false // MonthlyPlanning 컴포넌트에서 자체 관리하므로 비활성화
  });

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
      onDataChange(planningData);
    }
  }, [planningData, isLoading, onDataChange]);

  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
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
        />
      )}
    </div>
  );
}