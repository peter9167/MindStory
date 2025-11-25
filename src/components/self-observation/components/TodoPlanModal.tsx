'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Copy } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import type { MonthlyPlan } from '@/types/monthly-plan';
import { toast } from 'sonner';
import { MultiDateSelector } from '@/components/ui/multi-date-selector';
import type { FixedScheduleSettings } from '@/types/time-management';
import { getHighlightDates } from '@/lib/utils/highlight-dates';

interface TodoPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<MonthlyPlan>) => void;
  onDelete?: (id: string) => void;
  onCopyToDate?: (targetDate: string, todos: TodoItem[]) => void; // 다른 날짜로 복사
  selectedDate: string; // YYYY-MM-DD
  existingPlan?: MonthlyPlan;
  sessionData?: any; // 세션 데이터 (시작일/종료일 강조용)
  fixedScheduleData?: FixedScheduleSettings | null;
}

interface TodoItem {
  id: string;
  planContent: string;
  expectedPeriodStartDate?: Date | null;
  expectedPeriodEndDate?: Date | null;
  focusItems?: string;
  achievementStrategy?: string;
  thingsToGiveUp?: string;
  sourceRoadmapOtherPlanId?: string;
}

export default function TodoPlanModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  onCopyToDate,
  selectedDate,
  existingPlan,
  sessionData,
  fixedScheduleData,
}: TodoPlanModalProps) {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [copyTargetDates, setCopyTargetDates] = useState<string[]>([]); // 복사할 대상 날짜들

  // 기존 계획 로드 및 복사 날짜 초기화
  useEffect(() => {
    if (isOpen) {
      // 모달 열릴 때 복사 날짜 초기화
      setCopyTargetDates([]);

      if (existingPlan && existingPlan.subjectContents) {
        // displayColor가 'orange'이거나, subject가 비어있고 planContent가 있는 항목만 할일로 로드
        // Map을 사용하여 중복 ID 제거
        const todoMap = new Map<string, TodoItem>();

        existingPlan.subjectContents
          .filter((sc) =>
            sc.displayColor === 'orange' ||
            ((!sc.subject || sc.subject.trim() === '') && sc.planContent && sc.planContent.trim() !== '')
          )
          .forEach((sc) => {
            // 같은 ID가 있으면 덮어씀 (중복 제거)
            todoMap.set(sc.id, {
              id: sc.id,
              planContent: sc.planContent || '',
              expectedPeriodStartDate: sc.expectedPeriodStartDate,
              expectedPeriodEndDate: sc.expectedPeriodEndDate,
              focusItems: sc.focusItems,
              achievementStrategy: sc.achievementStrategy,
              thingsToGiveUp: sc.thingsToGiveUp,
              sourceRoadmapOtherPlanId: sc.sourceRoadmapOtherPlanId,
            });
          });

        const loadedTodos = Array.from(todoMap.values());

        if (loadedTodos.length > 0) {
          setTodos(loadedTodos);
        } else {
          // 할일이 없으면 빈 할일 1개로 시작
          setTodos([{ id: uuidv4(), planContent: '' }]);
        }
      } else {
        // 새 계획이면 빈 할일 1개로 시작
        setTodos([{ id: uuidv4(), planContent: '' }]);
      }
    }
  }, [existingPlan, isOpen]);

  // 할일 추가
  const handleAddTodo = () => {
    setTodos([...todos, { id: uuidv4(), planContent: '' }]);
  };

  // 할일 삭제
  const handleRemoveTodo = (id: string) => {
    const newTodos = todos.filter((t) => t.id !== id);

    // 마지막 할일 삭제 시 안내 메시지
    if (todos.length === 1) {
      toast.info('모든 할일이 삭제되어 계획이 제거됩니다.');
    }

    setTodos(newTodos);
  };

  // 할일 수정
  const handleUpdateTodo = (id: string, value: string) => {
    setTodos(todos.map((t) =>
      t.id === id ? { ...t, planContent: value } : t
    ));
  };

  // 저장
  const handleSave = () => {
    const filteredTodos = todos.filter((t) => t.planContent.trim() !== '');

    // 할일이 0개면 계획 전체 삭제
    if (filteredTodos.length === 0) {
      if (existingPlan && onDelete) {
        toast.success('모든 할일이 삭제되어 계획이 제거되었습니다.');
        onDelete(existingPlan.id);
      }
      onClose();
      return;
    }

    const planId = existingPlan?.id || uuidv4();

    // 기존 과목 항목 유지 (displayColor가 'orange'가 아닌 항목)
    const existingSubjects = existingPlan?.subjectContents?.filter(
      (sc) => sc.displayColor !== 'orange'
    ) || [];

    onSave({
      id: planId,
      date: selectedDate,
      subjectContents: [
        ...existingSubjects,
        ...filteredTodos.map((t) => ({
          id: t.id,
          monthlyPlanId: planId,
          date: selectedDate,
          subject: '', // 할일은 subject를 빈 문자열로 저장
          planContent: t.planContent,
          expectedPeriodStartDate: t.expectedPeriodStartDate,
          expectedPeriodEndDate: t.expectedPeriodEndDate,
          focusItems: t.focusItems || '',
          achievementStrategy: t.achievementStrategy || '',
          thingsToGiveUp: t.thingsToGiveUp || '',
          sourceRoadmapOtherPlanId: t.sourceRoadmapOtherPlanId,
          displayColor: 'orange' as const,
        })),
      ],
    });

    // 복사할 날짜가 있으면 저장과 함께 복사 실행
    if (copyTargetDates.length > 0 && onCopyToDate && filteredTodos.length > 0) {
      // 현재 날짜 제외
      const validTargetDates = copyTargetDates.filter(d => d !== selectedDate);
      if (validTargetDates.length > 0) {
        // 복사할 데이터에 displayColor 추가 (할일은 orange)
        const todosWithColor = filteredTodos.map(t => ({
          ...t,
          subject: '',
          displayColor: 'orange' as const,
        }));
        validTargetDates.forEach(targetDate => {
          onCopyToDate(targetDate, todosWithColor);
        });
        toast.success(`${validTargetDates.length}개 날짜로 ${filteredTodos.length}개 할일이 복사되었습니다.`);
      }
    }

    onClose();
  };

  // 다른 날짜로 복사 (버튼 클릭 시)
  const handleCopyToDate = () => {
    if (copyTargetDates.length === 0) {
      toast.error('복사할 날짜를 선택해주세요.');
      return;
    }

    // 현재 날짜가 포함되어 있는지 확인
    if (copyTargetDates.includes(selectedDate)) {
      toast.error('현재 날짜는 제외하고 선택해주세요.');
      return;
    }

    const filteredTodos = todos.filter((t) => t.planContent.trim() !== '');

    if (filteredTodos.length === 0) {
      toast.error('복사할 할일이 없습니다.');
      return;
    }

    if (onCopyToDate) {
      // 복사할 데이터에 displayColor 추가 (할일은 orange)
      const todosWithColor = filteredTodos.map(t => ({
        ...t,
        subject: '',
        displayColor: 'orange' as const,
      }));
      // 여러 날짜에 대해 복사 실행
      copyTargetDates.forEach(targetDate => {
        onCopyToDate(targetDate, todosWithColor);
      });

      toast.success(`${copyTargetDates.length}개 날짜로 ${filteredTodos.length}개 할일이 복사되었습니다.`);
      setCopyTargetDates([]); // 복사 후 날짜 초기화
    }
  };

  // 날짜 포맷 (YYYY-MM-DD → YYYY년 MM월 DD일)
  const formatDateToFull = (dateStr: string) => {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${year}년 ${month}월 ${day}일`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md p-2 sm:p-3" showCloseButton={false}>
        <DialogHeader className="text-center">
          <DialogTitle className="text-base sm:text-lg font-semibold">
            📋 {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 py-2">
          {/* 다른 날짜로 복사 */}
          {onCopyToDate && todos.length > 0 && (
            <MultiDateSelector
              selectedDates={copyTargetDates}
              onDatesChange={setCopyTargetDates}
              placeholder="복사할 날짜 선택"
              {...getHighlightDates(sessionData, fixedScheduleData)}
              className="h-9 text-sm"
              columns={3}
              actionButton={
                <Button
                  onClick={handleCopyToDate}
                  disabled={copyTargetDates.length === 0}
                  variant="outline"
                  size="sm"
                  className="h-9 w-9 p-0 text-primary-600 hover:text-primary-700 hover:bg-primary-50 shrink-0"
                  title="복사"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              }
            />
          )}

          {/* 할일 목록 */}
          <div className="pt-1 sm:pt-1.5">
            <div className="flex items-center justify-between mb-2 sm:mb-2.5">
              <Label className="text-xs sm:text-sm font-semibold text-gray-600">
                할일 목록
              </Label>
              {/* 할일 추가 버튼 */}
              <Button
                onClick={handleAddTodo}
                size="sm"
                className="whitespace-nowrap h-9 text-sm px-3"
              >
                <Plus className="h-4 w-4 mr-1" />
                추가
              </Button>
            </div>

            <div className="space-y-2 sm:space-y-2.5 max-h-[350px] sm:max-h-[500px] overflow-y-auto">
              {todos.map((item, index) => (
                <div key={item.id} className="rounded px-2 py-2 bg-white shadow-sm border border-gray-200">
                  <div className="flex gap-2 items-center">
                    <div className="flex-1 min-w-0">
                      <Input
                        value={item.planContent}
                        onChange={(e) => handleUpdateTodo(item.id, e.target.value)}
                        placeholder={`할일 ${index + 1}`}
                        className="h-9 text-sm text-center border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
                        handleRemoveTodo(item.id);
                      }}
                      className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0 shrink-0"
                      title="삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onClose} className="w-full h-9 text-sm">
            취소
          </Button>
          <Button onClick={handleSave} className="w-full h-9 text-sm">
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
