'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Save } from 'lucide-react';
import { toast } from 'sonner';
import MonthlyCalendar from './components/MonthlyCalendar';
import DailyStudyDetailModal from './components/DailyStudyDetailModal';
import type { MonthlyPlan, MonthlyPlanCalendarEvent } from '@/types/monthly-plan';

// Mock 데이터 사용 여부 (UI 테스트용)
const USE_MOCK_DATA = true;

// Mock 데이터
const MOCK_MONTHLY_PLANS: MonthlyPlan[] = [
  {
    id: 'mock-1',
    userId: 'user-1',
    sessionId: 'session-1',
    date: '2025-10-10',
    studyAmount: '수학 10쪽, 영어 5쪽',
    previewScore: 4,
    noteScore: 5,
    reviewScore: 3,
    understandScore: 4,
    rememberScore: 4,
    mediaScore: 3,
    reflection: '오늘은 수학 개념이 잘 이해되었다. 내일도 열심히 해야겠다!',
    subjectContents: [
      {
        id: 'subject-1',
        monthlyPlanId: 'mock-1',
        subject: '수학',
        studyAmount: '10쪽',
        executionOrder: 1,
        startTime: '09:00',
        endTime: '10:30',
      },
      {
        id: 'subject-2',
        monthlyPlanId: 'mock-1',
        subject: '영어',
        studyAmount: '5쪽',
        executionOrder: 2,
        startTime: '10:30',
        endTime: '11:30',
      },
    ],
  },
  {
    id: 'mock-2',
    userId: 'user-1',
    sessionId: 'session-1',
    date: '2025-10-12',
    studyAmount: '과학 20쪽',
    previewScore: 3,
    noteScore: 4,
    reviewScore: 4,
    understandScore: 5,
    rememberScore: 3,
    mediaScore: 4,
    reflection: '과학 실험 부분이 재미있었다.',
    subjectContents: [
      {
        id: 'subject-3',
        monthlyPlanId: 'mock-2',
        subject: '과학',
        studyAmount: '20쪽',
        executionOrder: 1,
        startTime: '14:00',
        endTime: '16:00',
      },
    ],
  },
];

interface MonthlyPlanningProps {
  onDataChange?: (data: any) => void;
  sessionData?: any;
  sessionId?: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function MonthlyPlanning({
  onDataChange,
  sessionData,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
}: MonthlyPlanningProps = {}) {
  const isEditMode = true;

  // 월간 계획 데이터
  const [monthlyPlans, setMonthlyPlans] = useState<MonthlyPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 모달 상태
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<MonthlyPlan | undefined>(undefined);

  // 데이터 로드
  useEffect(() => {
    loadMonthlyPlans();
  }, [sessionId]);

  // 데이터 변경 시 부모에게 알림
  useEffect(() => {
    if (onDataChange && !isLoading) {
      onDataChange({
        selectedMonth: '',
        events: monthlyPlans,
        dailyPlans: [],
      });
    }
  }, [monthlyPlans, onDataChange, isLoading]);

  /**
   * 월간 계획 목록 로드
   */
  const loadMonthlyPlans = async () => {
    try {
      setIsLoading(true);

      // Mock 데이터 사용 시
      if (USE_MOCK_DATA) {
        // 약간의 지연을 추가하여 로딩 상태 시뮬레이션
        await new Promise((resolve) => setTimeout(resolve, 500));
        setMonthlyPlans(MOCK_MONTHLY_PLANS);
        setIsLoading(false);
        return;
      }

      // 실제 API 호출 (현재는 비활성화)
      const response = await fetch(
        `/api/time-management/monthly-plans?${sessionId ? `sessionId=${sessionId}` : ''}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('월간 계획 로드 실패');
      }

      const data = await response.json();
      if (data.success && data.data) {
        setMonthlyPlans(data.data);
      }
    } catch (error) {
      console.error('월간 계획 로드 오류:', error);
      toast.error('월간 계획을 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * MonthlyPlan 배열을 FullCalendar 이벤트로 변환
   */
  const convertToCalendarEvents = useCallback(
    (plans: MonthlyPlan[]): MonthlyPlanCalendarEvent[] => {
      return plans.map((plan) => {
        const subjectCount = plan.subjectContents?.length || 0;

        // 학습태도 평균 점수 계산
        const scores = [
          plan.previewScore,
          plan.noteScore,
          plan.reviewScore,
          plan.understandScore,
          plan.rememberScore,
          plan.mediaScore,
        ].filter((score): score is number => score !== null && score !== undefined);

        const averageScore =
          scores.length > 0
            ? scores.reduce((sum, score) => sum + score, 0) / scores.length
            : undefined;

        return {
          id: plan.id,
          title: plan.studyAmount || '학습 계획',
          date: typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date,
          backgroundColor: '#3b82f6',
          borderColor: '#2563eb',
          extendedProps: {
            monthlyPlanId: plan.id,
            studyAmount: plan.studyAmount || '',
            hasReflection: !!plan.reflection,
            subjectCount,
            averageAttitudeScore: averageScore,
          },
        };
      });
    },
    []
  );

  /**
   * 날짜 클릭 핸들러 - 새 계획 추가
   */
  const handleDateClick = (date: string) => {
    if (!isEditMode) return;

    // 해당 날짜에 이미 계획이 있는지 확인
    const existingPlan = monthlyPlans.find((plan) => {
      const planDate =
        typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
      return planDate === date;
    });

    setSelectedDate(date);
    setSelectedPlan(existingPlan);
    setIsModalOpen(true);
  };

  /**
   * 이벤트 클릭 핸들러 - 기존 계획 수정
   */
  const handleEventClick = (monthlyPlanId: string, date: string) => {
    const plan = monthlyPlans.find((p) => p.id === monthlyPlanId);

    setSelectedDate(date);
    setSelectedPlan(plan);
    setIsModalOpen(true);
  };

  /**
   * 모달에서 저장 버튼 클릭 시
   */
  const handleSave = async (planData: Partial<MonthlyPlan>) => {
    try {
      if (USE_MOCK_DATA) {
        // Mock 모드: 로컬 상태만 업데이트
        if (selectedPlan) {
          // 기존 계획 수정
          setMonthlyPlans((prev) =>
            prev.map((plan) =>
              plan.id === selectedPlan.id
                ? { ...plan, ...planData }
                : plan
            )
          );
        } else {
          // 새 계획 생성
          const newPlan: MonthlyPlan = {
            id: `mock-${Date.now()}`,
            userId: 'user-1',
            sessionId: sessionId || 'session-1',
            date: planData.date || selectedDate,
            studyAmount: planData.studyAmount,
            previewScore: planData.previewScore,
            noteScore: planData.noteScore,
            reviewScore: planData.reviewScore,
            understandScore: planData.understandScore,
            rememberScore: planData.rememberScore,
            mediaScore: planData.mediaScore,
            reflection: planData.reflection,
            subjectContents: planData.subjectContents || [],
          };
          setMonthlyPlans((prev) => [...prev, newPlan]);
        }
        setIsModalOpen(false);
        toast.success('저장되었습니다. (Mock 모드)');
        return;
      }

      // 실제 API 호출
      if (selectedPlan) {
        // 기존 계획 수정
        await updateMonthlyPlan(selectedPlan.id, planData);
      } else {
        // 새 계획 생성
        await createMonthlyPlan(planData);
      }

      setIsModalOpen(false);
      await loadMonthlyPlans(); // 다시 로드
      toast.success('저장되었습니다.');
    } catch (error) {
      console.error('저장 오류:', error);
      toast.error('저장에 실패했습니다.');
    }
  };

  /**
   * 새 월간 계획 생성
   */
  const createMonthlyPlan = async (planData: Partial<MonthlyPlan>) => {
    const response = await fetch('/api/time-management/monthly-plans', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionId,
        ...planData,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '생성 실패');
    }

    return response.json();
  };

  /**
   * 기존 월간 계획 수정
   */
  const updateMonthlyPlan = async (id: string, planData: Partial<MonthlyPlan>) => {
    const response = await fetch(`/api/time-management/monthly-plans/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(planData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '수정 실패');
    }

    return response.json();
  };

  /**
   * 수동 저장 버튼 클릭 (상위 컴포넌트와 연동)
   */
  const handleManualSave = async () => {
    if (onManualSave) {
      await onManualSave();
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            월간 계획 수립
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
            <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              월간 계획 수립
            </CardTitle>
            {onManualSave && (
              <Button
                onClick={handleManualSave}
                disabled={!hasPendingChanges || isAutoSaving}
                size="sm"
              >
                <Save className="w-4 h-4 mr-1" />
                {isAutoSaving ? '저장 중...' : '저장'}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              달력에서 날짜를 클릭하여 일일 학습 계획을 작성하세요.
            </p>

            <MonthlyCalendar
              events={convertToCalendarEvents(monthlyPlans)}
              onDateClick={handleDateClick}
              onEventClick={handleEventClick}
              isEditMode={isEditMode}
            />
          </div>
        </CardContent>
      </Card>

      {/* 일일 학습 상세 모달 */}
      <DailyStudyDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        selectedDate={selectedDate}
        existingPlan={selectedPlan}
      />
    </>
  );
}
