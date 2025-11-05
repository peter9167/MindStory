'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import MonthlyPlanning from '../../self-observation/MonthlyPlanning';
import { AITutorGuide } from '../AITutorGuide';
// 자동 저장 기능 제거 - 수동 저장만 사용

// 시간관리 명언 모음
const TIME_MANAGEMENT_QUOTES = [
  "시간은 가장 희소한 자원이다. 이것을 관리하지 못하면 다른 것도 관리할 수 없다. - 피터 드러커",
  "중요한 것은 시급한 것의 노예가 되어서는 안 된다. - 스티븐 코비",
  "계획 없는 목표는 단순한 소망일 뿐이다. - 앙투안 드 생텍쥐페리",
  "효율성은 일을 올바르게 하는 것이고, 효과성은 올바른 일을 하는 것이다. - 피터 드러커",
  "시간을 잘 활용하려면, 먼저 무엇이 중요한지를 결정해야 한다. - 스티븐 코비",
  "하루를 계획하는 데 10분을 투자하면, 하루를 실행하는 데 2시간을 절약할 수 있다.",
  "내일을 계획하는 최선의 시간은 오늘이다.",
  "시간은 당신이 가진 유일한 자본이며, 당신이 낭비하지 않도록 하는 것만이 당신이 할 수 있는 일이다. - 헨리 데이비드 소로",
  "성공의 비결은 우선순위를 정하고 그것에 집중하는 것이다.",
  "당신의 미래는 지금 이 순간 당신이 무엇을 하는가에 달려있다.",
  "월간 계획은 큰 그림을 보게 하고, 주간 계획은 실행 가능하게 만들며, 일일 계획은 성공을 보장한다.",
  "하루 24시간은 모두에게 공평하다. 차이를 만드는 것은 그 시간을 어떻게 사용하느냐이다.",
  "계획을 세우는 것은 미래를 발명하는 것이다. - 앨런 레이킨",
  "시간 관리는 자신을 관리하는 것이다. - 브라이언 트레이시",
  "체계적인 계획은 목표 달성의 지름길이다."
];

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
  const [showGuide, setShowGuide] = useState(false);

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

  // 랜덤 명언 선택 (컴포넌트 마운트 시 한 번만)
  const randomQuote = useMemo(() => {
    const randomIndex = Math.floor(Math.random() * TIME_MANAGEMENT_QUOTES.length);
    return TIME_MANAGEMENT_QUOTES[randomIndex];
  }, []);

  // 타이핑 감지하여 AI 가이드 표시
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
            "① 월간, 주간, 일일 단위로 체계적인 학습 계획을 수립하여 시간을 효율적으로 관리할 수 있다.",
            "② 장기적 관점에서 학습 목표를 설정하고, 이를 실행 가능한 단위로 분해하여 실천할 수 있다."
          ]}
          method={randomQuote}
          requiredFields={[]}
          enhanced={true}
        />
      )}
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