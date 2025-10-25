'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import DailyPlanCard from './DailyPlanCard';
import DailyPlanDetailModal from './DailyPlanDetailModal';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { useAutoSave } from '@/hooks/useAutoSave';
import { toast } from 'sonner';
import type { DailyPlan } from '@/types/monthly-plan';
import {
  dailyPlanApi,
  createDefaultDailyPlan,
  validateDailyPlans,
} from '@/lib/api/daily-plans';

interface DailyPlanViewProps {
  selectedDate: string; // YYYY-MM-DD
  sessionId: string;
  onDateChange: (date: string) => void;
  isEditMode?: boolean;
}

export default function DailyPlanView({
  selectedDate,
  sessionId,
  onDateChange,
  isEditMode = true,
}: DailyPlanViewProps) {
  // 자동 복사 상태
  const [isCopyingFromWeekly, setIsCopyingFromWeekly] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedCount, setCopiedCount] = useState(0);

  // 상세보기 모달 상태
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedPlanForDetail, setSelectedPlanForDetail] = useState<DailyPlan | null>(null);

  // DailyPlan 핸들러
  const dailyPlanHandler = useAutoSave<DailyPlan>({
    sessionId,
    defaultItem: () => createDefaultDailyPlan(selectedDate),
    validate: validateDailyPlans,
    loadData: async (sid) => {
      const data = await dailyPlanApi.getAll(sid, selectedDate);
      return data;
    },
    saveData: async (sid, data) => {
      await dailyPlanApi.saveAll(sid, selectedDate, data);
    },
  });

  // reload 함수를 ref로 저장 (무한 루프 방지)
  const reloadRef = useRef(dailyPlanHandler.reload);
  useEffect(() => {
    reloadRef.current = dailyPlanHandler.reload;
  }, [dailyPlanHandler.reload]);

  // 날짜 포맷 (YYYY년 MM월 DD일 (요일))
  const formatDateWithDay = useCallback((dateStr: string) => {
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const dayOfWeek = dayNames[d.getDay()];
    return `${year}년 ${month}월 ${day}일 (${dayOfWeek})`;
  }, []);

  // 요일만 가져오기
  const getDayOfWeek = useCallback((dateStr: string) => {
    const d = new Date(dateStr);
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    return dayNames[d.getDay()];
  }, []);

  // 이전 날짜
  const handlePrevDay = useCallback(() => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    onDateChange(d.toISOString().split('T')[0]);
  }, [selectedDate, onDateChange]);

  // 다음 날짜
  const handleNextDay = useCallback(() => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    onDateChange(d.toISOString().split('T')[0]);
  }, [selectedDate, onDateChange]);

  // 주간 계획에서 일일 계획으로 자동 복사 (세션당 최초 1회)
  useEffect(() => {
    const copyFromWeekly = async () => {
      if (!sessionId || dailyPlanHandler.isLoading) {
        return;
      }

      const storageKey = `dailyCopied_${sessionId}_${selectedDate}`;

      // 이미 복사 시도했으면 스킵
      if (sessionStorage.getItem(storageKey)) {
        return;
      }

      setIsCopyingFromWeekly(true);

      try {
        const copied = await dailyPlanApi.copyFromWeekly(sessionId, selectedDate);

        // 복사 시도 완료 플래그 저장 (copied가 0이어도 저장하여 반복 방지)
        sessionStorage.setItem(storageKey, 'true');

        if (copied > 0) {
          // 복사 완료 모달 표시
          setCopiedCount(copied);
          setShowCopyModal(true);

          // 데이터 reload
          await dailyPlanHandler.reload();
        }
      } catch (error) {
        console.error('주간 계획 복사 실패:', error);
        toast.error('주간 계획 복사에 실패했습니다.');
      } finally {
        setIsCopyingFromWeekly(false);
      }
    };

    copyFromWeekly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, selectedDate]);

  // selectedDate 변경 시 데이터 reload
  useEffect(() => {
    reloadRef.current();
  }, [selectedDate]);

  // 과목 추가
  const handleAddPlan = useCallback(() => {
    dailyPlanHandler.addItem();
  }, [dailyPlanHandler]);

  // 과목 삭제
  const handleRemovePlan = useCallback(
    (planId: string) => {
      dailyPlanHandler.deleteItem(planId);
    },
    [dailyPlanHandler]
  );

  // 과목 업데이트
  const handleUpdatePlan = useCallback(
    (planId: string, field: string, value: any) => {
      dailyPlanHandler.updateItem(planId, { [field]: value });
    },
    [dailyPlanHandler]
  );

  // 과목 순서 변경
  const handleReorderPlans = useCallback(
    (reorderedPlans: DailyPlan[]) => {
      dailyPlanHandler.reorderItems(reorderedPlans);
    },
    [dailyPlanHandler]
  );

  // 상세보기 모달 열기
  const handleOpenDetail = useCallback((plan: DailyPlan) => {
    setSelectedPlanForDetail(plan);
    setDetailModalOpen(true);
  }, []);

  // 상세보기 모달 닫기
  const handleCloseDetail = useCallback(() => {
    setDetailModalOpen(false);
    setSelectedPlanForDetail(null);
  }, []);

  // 상세 필드 업데이트
  const handleUpdateDetailField = useCallback(
    (field: string, value: string) => {
      if (!selectedPlanForDetail) return;
      handleUpdatePlan(selectedPlanForDetail.id, field, value);
      // 모달 내부 상태도 업데이트
      setSelectedPlanForDetail((prev) =>
        prev ? { ...prev, [field]: value } : null
      );
    },
    [selectedPlanForDetail, handleUpdatePlan]
  );

  // 학습태도 업데이트 (모든 과목에 동일하게 적용)
  const handleUpdateAttitude = useCallback(
    (field: string, value: number | null) => {
      dailyPlanHandler.data.forEach((plan) => {
        dailyPlanHandler.updateItem(plan.id, { [field]: value });
      });
    },
    [dailyPlanHandler]
  );

  // 현재 날짜의 학습태도 점수 가져오기 (첫 번째 항목 기준)
  const getAttitudeScore = useCallback(
    (field: string): number | null => {
      if (dailyPlanHandler.data.length === 0) return null;
      return (dailyPlanHandler.data[0] as any)[field] || null;
    },
    [dailyPlanHandler.data]
  );

  return (
    <>
      <div className="space-y-4">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrevDay}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleNextDay}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <h2 className="text-lg sm:text-xl font-semibold">
              {formatDateWithDay(selectedDate)}
            </h2>
            <AutoSaveIndicator isSaving={dailyPlanHandler.isSaving} />
          </div>

          <div className="w-[100px]">{/* 공간 균형을 위한 빈 div */}</div>
        </div>

        {/* 학습태도 선택 */}
        {isEditMode && (
          <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">학습태도</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {/* 예습 */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600">예습</label>
                <Select
                  value={getAttitudeScore('previewScore')?.toString() || ''}
                  onValueChange={(value) =>
                    handleUpdateAttitude('previewScore', value ? parseInt(value) : null)
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 필기 */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600">필기</label>
                <Select
                  value={getAttitudeScore('noteScore')?.toString() || ''}
                  onValueChange={(value) =>
                    handleUpdateAttitude('noteScore', value ? parseInt(value) : null)
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 복습 */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600">복습</label>
                <Select
                  value={getAttitudeScore('reviewScore')?.toString() || ''}
                  onValueChange={(value) =>
                    handleUpdateAttitude('reviewScore', value ? parseInt(value) : null)
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 이해 */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600">이해</label>
                <Select
                  value={getAttitudeScore('understandingScore')?.toString() || ''}
                  onValueChange={(value) =>
                    handleUpdateAttitude('understandingScore', value ? parseInt(value) : null)
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 기억 */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600">기억</label>
                <Select
                  value={getAttitudeScore('memoryScore')?.toString() || ''}
                  onValueChange={(value) =>
                    handleUpdateAttitude('memoryScore', value ? parseInt(value) : null)
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 미디어 */}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600">미디어</label>
                <Select
                  value={getAttitudeScore('mediaScore')?.toString() || ''}
                  onValueChange={(value) =>
                    handleUpdateAttitude('mediaScore', value ? parseInt(value) : null)
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* 일일 계획 카드 */}
        <DailyPlanCard
          date={selectedDate}
          dayOfWeek={getDayOfWeek(selectedDate)}
          dailyPlans={dailyPlanHandler.data}
          onAddPlan={handleAddPlan}
          onRemovePlan={handleRemovePlan}
          onUpdatePlan={handleUpdatePlan}
          onOpenDetail={handleOpenDetail}
          onReorder={handleReorderPlans}
          isEditMode={isEditMode}
        />
      </div>

      {/* 주간 계획 복사 중 로딩 오버레이 */}
      {isCopyingFromWeekly && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            <p className="text-sm font-medium">주간 계획에서 데이터를 가져오는 중...</p>
          </div>
        </div>
      )}

      {/* 복사 완료 모달 */}
      <AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              주간 계획에서 {copiedCount}개 과목을 가져왔습니다
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              • 해당 날짜의 주간 계획을 일일 계획으로 복사했습니다.
              <br />
              • 이후 수정은 각자 독립적으로 관리됩니다.
              <br />
              • 진행도, 상세 내용을 추가로 입력할 수 있습니다.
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

      {/* 상세보기 모달 */}
      {selectedPlanForDetail && (
        <DailyPlanDetailModal
          isOpen={detailModalOpen}
          onClose={handleCloseDetail}
          plan={selectedPlanForDetail}
          onUpdate={handleUpdateDetailField}
        />
      )}
    </>
  );
}
