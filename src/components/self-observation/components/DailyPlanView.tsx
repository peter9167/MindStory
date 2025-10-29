'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight, Loader2, Download } from 'lucide-react';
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
  // 수동 복사 상태
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
  const [isManualCopying, setIsManualCopying] = useState(false);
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

  // 주간에서 가져오기 확정 핸들러
  const handleCopyFromWeeklyConfirm = useCallback(async () => {
    setShowOverwriteConfirm(false);
    setIsManualCopying(true);

    try {
      const result = await dailyPlanApi.copyFromWeeklyOverwrite(
        sessionId,
        selectedDate
      );

      if (result.success) {
        // 데이터 reload 먼저
        await dailyPlanHandler.reload();

        // UI 업데이트 완료 후 모달 표시
        setCopiedCount(result.copied);
        setShowCopyModal(true);

        toast.success(result.message || '주간 계획에서 데이터를 가져왔습니다.');
      }
    } catch (error: any) {
      console.error('주간 계획 복사 실패:', error);
      toast.error(error.message || '주간 계획 복사에 실패했습니다.');
    } finally {
      setIsManualCopying(false);
    }
  }, [sessionId, selectedDate, dailyPlanHandler]);

  // 주간에서 가져오기 버튼 클릭 핸들러
  const handleCopyFromWeeklyClick = useCallback(() => {
    // 기존 데이터가 있으면 확인 다이얼로그 표시
    if (dailyPlanHandler.data.length > 0) {
      setShowOverwriteConfirm(true);
    } else {
      // 데이터가 없으면 바로 복사
      handleCopyFromWeeklyConfirm();
    }
  }, [dailyPlanHandler.data.length, handleCopyFromWeeklyConfirm]);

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
        {/* 가져오기 버튼 */}
        {isEditMode && (
          <div className="flex items-center justify-end">
            <Button
              onClick={handleCopyFromWeeklyClick}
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
                  <span className="hidden sm:inline">주간 계획에서 가져오기</span>
                  <span className="sm:hidden">가져오기</span>
                </>
              )}
            </Button>
          </div>
        )}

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

      {/* 덮어쓰기 확인 다이얼로그 */}
      <AlertDialog open={showOverwriteConfirm} onOpenChange={setShowOverwriteConfirm}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              기존 일일 계획을 덮어쓰시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription>
              현재 일일 계획에 {dailyPlanHandler.data.length}개의 과목이 있습니다.
              <br />
              주간 계획에서 가져오면 기존 데이터가 모두 삭제되고 새 데이터로 교체됩니다.
              <br />
              <br />
              <strong className="text-secondary-600">이 작업은 되돌릴 수 없습니다.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleCopyFromWeeklyConfirm}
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
