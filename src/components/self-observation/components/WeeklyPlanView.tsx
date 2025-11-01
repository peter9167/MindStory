'use client';

import React, { useMemo, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react';
import WeeklyPlanCard from './WeeklyPlanCard';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { useAutoSave } from '@/hooks/useAutoSave';
import { toast } from 'sonner';
import type { WeeklyPlan } from '@/types/monthly-plan';
import {
  weeklyPlanApi,
  createDefaultWeeklyPlan,
  validateWeeklyPlans,
} from '@/lib/api/weekly-plans';

interface WeeklyPlanViewProps {
  weekStartDate: string; // YYYY-MM-DD
  weekEndDate: string; // YYYY-MM-DD
  sessionId: string;
  plansHandler: any; // 사용 안 함 (호환성 유지용)
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onBackToSelector: () => void;
  onNavigateToDaily?: (date: string) => void;
  isEditMode?: boolean;
}

export default function WeeklyPlanView({
  weekStartDate,
  weekEndDate,
  sessionId,
  plansHandler,
  onPrevWeek,
  onNextWeek,
  onBackToSelector,
  onNavigateToDaily,
  isEditMode = true,
}: WeeklyPlanViewProps) {
  // 수동 복사 상태
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
  const [isManualCopying, setIsManualCopying] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedCount, setCopiedCount] = useState(0);

  // WeeklyPlan 핸들러
  const weeklyPlanHandler = useAutoSave<WeeklyPlan>({
    sessionId,
    defaultItem: () => createDefaultWeeklyPlan(weekStartDate, weekEndDate, weekStartDate),
    validate: validateWeeklyPlans,
    loadData: async (sid) => {
      const data = await weeklyPlanApi.getAll(sid, weekStartDate, weekEndDate);
      console.log('[WeeklyPlanView] loadData 완료:', data.length, '건');
      console.log('[WeeklyPlanView] 첫 번째 데이터:', data[0]);
      return data;
    },
    saveData: async (sid, data) => {
      console.log('[WeeklyPlanView] saveData 시작:', data.length, '건');
      if (data.length > 0) {
        console.log('[WeeklyPlanView] 첫 번째 데이터:', {
          subject: data[0].subject,
          startTime: data[0].startTime,
          endTime: data[0].endTime,
          date: data[0].date
        });
      }
      await weeklyPlanApi.saveAll(sid, weekStartDate, weekEndDate, data);
    },
  });

  // 주간 제목 생성
  const weekTitle = useMemo(() => {
    const start = new Date(weekStartDate);
    const end = new Date(weekEndDate);
    const month = start.getMonth() + 1;
    const startDay = start.getDate();
    const endDay = end.getDate();

    // 주차 계산
    const firstDay = new Date(start.getFullYear(), start.getMonth(), 1);
    const firstDayOfWeek = firstDay.getDay();
    const daysUntilSaturday = firstDayOfWeek === 0 ? 6 : 6 - firstDayOfWeek;
    const firstWeekEnd = 1 + daysUntilSaturday;

    let weekNumber;
    if (startDay <= firstWeekEnd) {
      weekNumber = 1;
    } else {
      const daysAfterFirstWeek = startDay - firstWeekEnd - 1;
      weekNumber = Math.floor(daysAfterFirstWeek / 7) + 2;
    }

    return `${month}월 ${weekNumber}주 (${month}/${startDay}-${endDay})`;
  }, [weekStartDate, weekEndDate]);

  // 주의 모든 날짜 생성
  const datesInWeek = useMemo(() => {
    const dates: { date: string; dayOfWeek: string }[] = [];
    const start = new Date(weekStartDate);
    const end = new Date(weekEndDate);
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

    let current = new Date(start);
    while (current <= end) {
      dates.push({
        date: current.toISOString().split('T')[0],
        dayOfWeek: dayNames[current.getDay()],
      });
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }, [weekStartDate, weekEndDate]);

  // 특정 날짜의 WeeklyPlan 목록 가져오기
  const getPlansForDate = useCallback(
    (date: string): WeeklyPlan[] => {
      // date 필드로 필터링 (YYYY-MM-DD 형식)
      return weeklyPlanHandler.data.filter((plan) => {
        const planDate = typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
        return planDate === date;
      });
    },
    [weeklyPlanHandler.data]
  );

  // 과목 추가 (특정 날짜에)
  const handleAddSubject = useCallback(
    (date: string) => {
      weeklyPlanHandler.addItem({
        weekStartDate,
        weekEndDate,
        date, // 선택된 날짜
      });
    },
    [weeklyPlanHandler, weekStartDate, weekEndDate]
  );

  // 과목 삭제
  const handleRemoveSubject = useCallback(
    (date: string, planId: string) => {
      weeklyPlanHandler.deleteItem(planId);
    },
    [weeklyPlanHandler]
  );

  // 과목 업데이트
  const handleUpdatePlan = useCallback(
    (date: string, planId: string, field: string, value: any) => {
      weeklyPlanHandler.updateItem(planId, { [field]: value });
    },
    [weeklyPlanHandler]
  );

  // 과목 순서 변경
  const handleReorderPlans = useCallback(
    (date: string, reorderedPlans: WeeklyPlan[]) => {
      weeklyPlanHandler.reorderItems(reorderedPlans);
    },
    [weeklyPlanHandler]
  );

  // 월간에서 가져오기 버튼 클릭 핸들러
  const handleCopyFromMonthlyClick = useCallback(() => {
    // 기존 데이터가 있으면 확인 다이얼로그 표시
    if (weeklyPlanHandler.data.length > 0) {
      setShowOverwriteConfirm(true);
    } else {
      // 데이터가 없으면 바로 복사
      handleCopyFromMonthlyConfirm();
    }
  }, [weeklyPlanHandler.data.length]);

  // 월간에서 가져오기 확정 핸들러
  const handleCopyFromMonthlyConfirm = useCallback(async () => {
    setShowOverwriteConfirm(false);
    setIsManualCopying(true);

    try {
      const result = await weeklyPlanApi.copyFromMonthlyOverwrite(
        sessionId,
        weekStartDate,
        weekEndDate
      );

      if (result.success) {
        // 데이터 reload 먼저
        await weeklyPlanHandler.reload();

        // UI 업데이트 완료 후 모달 표시
        setCopiedCount(result.copied);
        setShowCopyModal(true);

        toast.success(result.message || '월간 계획에서 데이터를 가져왔습니다.');
      }
    } catch (error: any) {
      console.error('월간 계획 복사 실패:', error);
      toast.error(error.message || '월간 계획 복사에 실패했습니다.');
    } finally {
      setIsManualCopying(false);
    }
  }, [sessionId, weekStartDate, weekEndDate, weeklyPlanHandler]);

  return (
    <>
      <div className="space-y-4">
        {/* 가져오기 버튼 */}
        {isEditMode && (
          <div className="flex items-center justify-end">
            <Button
              onClick={handleCopyFromMonthlyClick}
              disabled={isManualCopying}
              size="sm"
              className="flex items-center gap-2"
            >
              {isManualCopying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">가져오는 중...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">월간 계획에서 가져오기</span>
                  <span className="sm:hidden">가져오기</span>
                </>
              )}
            </Button>
          </div>
        )}

        {/* 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <Button variant="outline" size="sm" onClick={onBackToSelector}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            주 목록으로
          </Button>

          <div className="flex items-center gap-4">
            <h2 className="text-lg sm:text-xl font-semibold">{weekTitle}</h2>
            <AutoSaveIndicator isSaving={weeklyPlanHandler.isSaving} />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onPrevWeek}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={onNextWeek}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* 날짜별 카드 목록 */}
        {datesInWeek.map(({ date, dayOfWeek }) => (
          <WeeklyPlanCard
            key={date}
            date={date}
            dayOfWeek={dayOfWeek}
            weeklyPlans={getPlansForDate(date)}
            onAddSubject={() => handleAddSubject(date)}
            onRemoveSubject={(planId) => handleRemoveSubject(date, planId)}
            onUpdatePlan={(planId, field, value) => handleUpdatePlan(date, planId, field, value)}
            onReorder={(plans) => handleReorderPlans(date, plans)}
            onNavigateToDaily={onNavigateToDaily}
            isEditMode={isEditMode}
          />
        ))}
      </div>

      {/* 복사 완료 모달 */}
      <AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              월간 계획에서 {copiedCount}개 과목을 가져왔습니다
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              • 해당 주간 범위의 월간 계획을 주간 계획으로 복사했습니다.
              <br />
              • 이후 수정은 각자 독립적으로 관리됩니다.
              <br />
              • 만족도 점수를 추가로 입력할 수 있습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={() => setShowCopyModal(false)}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 덮어쓰기 확인 다이얼로그 */}
      <AlertDialog open={showOverwriteConfirm} onOpenChange={setShowOverwriteConfirm}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              기존 주간 계획을 덮어쓰시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription>
              현재 주간 계획에 {weeklyPlanHandler.data.length}개의 과목이 있습니다.
              <br />
              월간 계획에서 가져오면 기존 데이터가 모두 삭제되고 새 데이터로 교체됩니다.
              <br />
              <br />
              <strong className="text-secondary-600">이 작업은 되돌릴 수 없습니다.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleCopyFromMonthlyConfirm}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
