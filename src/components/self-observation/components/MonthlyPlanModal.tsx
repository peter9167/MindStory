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

interface MonthlyPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<MonthlyPlan>) => void;
  onDelete?: (id: string) => void;
  selectedDate: string; // YYYY-MM-DD
  existingPlan?: MonthlyPlan;
  availableSubjects?: string[]; // 학습 로드맵에서 가져온 과목 목록
}

interface SubjectItem {
  id: string;
  subject: string;
  textbook?: string;
  learningContent?: string;
  startTime?: number | null;
  endTime?: number | null;
  sourceSubjectStudyId?: string;
}

export default function MonthlyPlanModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  selectedDate,
  existingPlan,
  availableSubjects = [],
}: MonthlyPlanModalProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);

  // 기존 계획 또는 학습 로드맵 과목 로드
  useEffect(() => {
    if (existingPlan && existingPlan.subjectContents) {
      // 기존 계획이 있으면 과목만 로드 (할일 제외: displayColor가 'orange'가 아닌 항목만)
      const loadedSubjects = existingPlan.subjectContents
        .filter((sc) => sc.displayColor !== 'orange' && sc.subject && sc.subject.trim() !== '')
        .map((sc) => ({
          id: sc.id,
          subject: sc.subject,
          textbook: sc.textbook,
          learningContent: sc.learningContent,
          startTime: sc.startTime,
          endTime: sc.endTime,
          sourceSubjectStudyId: sc.sourceSubjectStudyId,
        }));

      // 과목이 없으면 빈 과목 1개로 시작
      if (loadedSubjects.length === 0) {
        setSubjects([{ id: uuidv4(), subject: '' }]);
      } else {
        setSubjects(loadedSubjects);
      }
    } else if (availableSubjects.length > 0) {
      // 새 계획이면 학습 로드맵의 과목들을 자동 로드
      const autoLoadedSubjects = availableSubjects.map((subject) => ({
        id: uuidv4(),
        subject: subject,
      }));
      setSubjects(autoLoadedSubjects);
    } else {
      // 학습 로드맵에도 과목이 없으면 빈 과목 1개로 시작
      setSubjects([{ id: uuidv4(), subject: '' }]);
    }
  }, [existingPlan, availableSubjects, isOpen]);

  // 과목 추가
  const handleAddSubject = () => {
    setSubjects([...subjects, { id: uuidv4(), subject: '', date: selectedDate }]);
  };

  // 과목 삭제
  const handleRemoveSubject = (id: string) => {
    // 제한 제거 - 모든 과목을 삭제할 수 있음
    const newSubjects = subjects.filter((s) => s.id !== id);

    // 마지막 과목 삭제 시 안내 메시지
    if (subjects.length === 1) {
      toast.info('모든 과목이 삭제되어 계획이 제거됩니다.');
    }

    setSubjects(newSubjects);
  };

  // 과목 수정 (다른 필드는 유지하고 subject만 변경)
  const handleUpdateSubject = (id: string, value: string) => {
    setSubjects(subjects.map((s) =>
      s.id === id ? { ...s, subject: value } : s
    ));
  };

  // 저장 (모든 필드 유지)
  const handleSave = () => {
    const filteredSubjects = subjects.filter((s) => s.subject.trim() !== '');

    const planId = existingPlan?.id || uuidv4();

    // 기존 할일 항목 유지 (displayColor가 'orange'인 항목)
    const existingTodos = existingPlan?.subjectContents?.filter(
      (sc) => sc.displayColor === 'orange'
    ) || [];

    // 과목이 0개이고 할일도 0개면 계획 전체 삭제
    if (filteredSubjects.length === 0 && existingTodos.length === 0) {
      if (existingPlan && onDelete) {
        toast.success('모든 항목이 삭제되어 계획이 제거되었습니다.');
        onDelete(existingPlan.id);
      }
      onClose();
      return;
    }

    onSave({
      id: planId,
      date: selectedDate,
      subjectContents: [
        ...filteredSubjects.map((s) => ({
          id: s.id,
          monthlyPlanId: planId,
          date: selectedDate,
          subject: s.subject,
          textbook: s.textbook || null,
          learningContent: s.learningContent || null,
          startTime: s.startTime ?? null,
          endTime: s.endTime ?? null,
          sourceSubjectStudyId: s.sourceSubjectStudyId || null,
          displayColor: 'primary' as const,
        })),
        ...existingTodos, // 기존 할일 유지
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            📅 월간 계획 - {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 과목 목록 */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">
              과목 목록
            </Label>
            <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
              {subjects.map((item, index) => (
                <div key={item.id} className="flex items-center gap-2">
                  <Input
                    value={item.subject}
                    onChange={(e) => handleUpdateSubject(item.id, e.target.value)}
                    placeholder={`과목 ${index + 1}`}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => handleRemoveSubject(item.id)}
                    variant="outline"
                    size="sm"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            {/* 과목 추가 버튼 */}
            <Button
              onClick={handleAddSubject}
              variant="outline"
              className="w-full mt-2"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              과목 추가
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button
            onClick={handleSave}
            className="bg-secondary-600 hover:bg-secondary-700"
          >
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
