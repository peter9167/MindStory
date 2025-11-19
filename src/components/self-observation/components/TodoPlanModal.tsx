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
import { Plus, Trash2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import type { MonthlyPlan } from '@/types/monthly-plan';
import { toast } from 'sonner';

interface TodoPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<MonthlyPlan>) => void;
  onDelete?: (id: string) => void;
  selectedDate: string; // YYYY-MM-DD
  existingPlan?: MonthlyPlan;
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
  selectedDate,
  existingPlan,
}: TodoPlanModalProps) {
  const [todos, setTodos] = useState<TodoItem[]>([]);

  // 기존 계획 로드 (displayColor가 'orange'이거나 할일 형식인 항목)
  useEffect(() => {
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

    onClose();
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
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            📋 할일 추가 - {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 할일 목록 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium text-gray-700">
                할일 목록
              </Label>
              {/* 할일 추가 버튼 */}
              <Button
                onClick={handleAddTodo}
                size="sm"
              >
                <Plus className="h-4 w-4 mr-1" />
                할일 추가
              </Button>
            </div>

            <div className="space-y-3 sm:space-y-4 max-h-[400px] overflow-y-auto">
              {todos.map((item, index) => (
                <div key={item.id} className="rounded-lg px-3 sm:px-4 py-2 sm:py-3 bg-white shadow-sm border border-gray-200">
                  <div className="flex items-center gap-2">
                    <Input
                      value={item.planContent}
                      onChange={(e) => handleUpdateTodo(item.id, e.target.value)}
                      placeholder={`할일 ${index + 1}`}
                      className="flex-1 !h-9 !min-h-9 !max-h-9 text-sm text-center border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
                    />
                    <Button
                      onClick={() => handleRemoveTodo(item.id)}
                      variant="outline"
                      size="sm"
                      className="!w-9 !h-9 !min-h-9 !max-h-9 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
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
          <Button variant="outline" onClick={onClose} className="w-full">
            취소
          </Button>
          <Button onClick={handleSave} className="w-full">
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
