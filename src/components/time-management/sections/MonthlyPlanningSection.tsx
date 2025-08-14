'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import MonthlyPlanning from '../../self-observation/MonthlyPlanning';
import { useAutoSave } from '@/hooks/useAutoSave';
import AutoSaveIndicator from '../AutoSaveIndicator';

interface MonthlyPlanningData {
  planName: string;
  selectedMonth: string;
  events: any[];
  dailyPlans: any[];
}

interface MonthlyPlanningSectionProps {
  isEditMode: boolean;
  onDataChange: (data: MonthlyPlanningData) => void;
}

export default function MonthlyPlanningSection({ 
  isEditMode, 
  onDataChange 
}: MonthlyPlanningSectionProps) {
  const [planningData, setPlanningData] = useState<MonthlyPlanningData>({
    planName: '나의 월간 계획',
    selectedMonth: '',
    events: [],
    dailyPlans: []
  });

  const [isLoading, setIsLoading] = useState(false);

  // 자동 저장 훅
  const autoSaveStatus = useAutoSave({
    data: planningData,
    saveFunction: async (data: MonthlyPlanningData) => {
      if (!data.planName?.trim() || !data.selectedMonth?.trim()) {
        return; // 기본 정보가 없으면 저장하지 않음
      }
      
      // 월간 계획 저장 로직 (실제 API 호출로 교체 가능)
      console.log('월간 계획 자동 저장:', data);
    },
    enabled: isEditMode && !isLoading
  });

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading) {
      onDataChange(planningData);
    }
  }, [planningData, isLoading]); // onDataChange 제거하여 의존성 순환 방지

  // MonthlyPlanning 컴포넌트에서 데이터 변경 시 처리
  const handleMonthlyPlanningDataChange = (data: any) => {
    setPlanningData({
      planName: data.planName || '나의 월간 계획',
      selectedMonth: data.selectedMonth || '',
      events: data.events || [],
      dailyPlans: data.dailyPlans || []
    });
  };

  return (
    <div className="space-y-6">
      {/* 활동 목표 및 방법 안내 카드 */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-indigo-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 월간 단위의 중장기 계획을 수립하여 체계적인 시간 관리와 목표 달성을 위한 로드맵을 구축할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 일별 세부 계획을 통해 월간 목표를 달성하기 위한 구체적인 실행 방안을 마련할 수 있다.
              </p>
            </div>
          </div>
          
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                월간 달력을 활용하여 중요한 일정과 목표를 설정하고, 각 날짜별로 세부 실행 계획을 작성하여 월간 목표 달성을 위한 체계적인 관리 시스템을 구축한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 월간 계획 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CalendarDays className="h-5 w-5 text-indigo-600" />
              <CardTitle className="text-xl font-semibold text-gray-800">
                월간 계획 수립
              </CardTitle>
            </div>
            <AutoSaveIndicator
              isSaving={autoSaveStatus.isSaving}
              lastSaved={autoSaveStatus.lastSaved}
              hasUnsavedChanges={autoSaveStatus.hasUnsavedChanges}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <div className="bg-white rounded-lg">
              {/* 기존 MonthlyPlanning 컴포넌트 임베드 */}
              <MonthlyPlanning />
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}