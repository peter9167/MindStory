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
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { SubjectSelect } from '@/components/ui/subject-select';
import { Plus, Trash2, Copy } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import type { MonthlyPlan } from '@/types/monthly-plan';
import type { DailySubjectStudy } from '@/lib/api/learning-roadmap';
import { toast } from 'sonner';
import { MultiDateSelector } from '@/components/ui/multi-date-selector';
import type { FixedScheduleSettings } from '@/types/time-management';
import { getHighlightDates } from '@/lib/utils/highlight-dates';

interface SubjectItem {
  id: string;
  subject: string;
  textbook?: string;
  publisher?: string;
  learningContent?: string;
  chapter?: string;
  pages?: string;
  startTime?: number | null;
  endTime?: number | null;
  sourceSubjectStudyId?: string;
}

interface MonthlyPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<MonthlyPlan>) => void;
  onDelete?: (id: string) => void;
  onCopyToDate?: (targetDate: string, subjects: SubjectItem[]) => void; // 다른 날짜로 복사
  selectedDate: string; // YYYY-MM-DD
  existingPlan?: MonthlyPlan;
  availableSubjectStudies?: DailySubjectStudy[]; // 학습 로드맵 전체 데이터
  sessionData?: any; // 세션 데이터 (시작일/종료일 강조용)
  fixedScheduleData?: FixedScheduleSettings | null;
}

export default function MonthlyPlanModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  onCopyToDate,
  selectedDate,
  existingPlan,
  availableSubjectStudies = [],
  sessionData,
  fixedScheduleData,
}: MonthlyPlanModalProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [copyTargetDates, setCopyTargetDates] = useState<string[]>([]); // 복사할 대상 날짜들

  // 기존 계획 로드
  useEffect(() => {
    if (existingPlan && existingPlan.subjectContents) {
      // 기존 계획이 있으면 과목만 로드 (할일 제외: displayColor가 'orange'가 아닌 항목만)
      const loadedSubjects = existingPlan.subjectContents
        .filter((sc) => sc.displayColor !== 'orange' && sc.subject && sc.subject.trim() !== '')
        .map((sc) => ({
          id: sc.id,
          subject: sc.subject || '',
          textbook: sc.textbook || '',
          publisher: sc.publisher || '',
          sourceSubjectStudyId: sc.sourceSubjectStudyId,
        }));

      // 과목이 없으면 빈 과목 1개로 시작
      if (loadedSubjects.length === 0) {
        setSubjects([{ id: uuidv4(), subject: '' }]);
      } else {
        setSubjects(loadedSubjects);
      }
    } else {
      // 빈 과목 1개로 시작
      setSubjects([{ id: uuidv4(), subject: '' }]);
    }
  }, [existingPlan, isOpen, availableSubjectStudies]);

  // 필터링 로직: 중복 제거
  const uniqueSubjects = [...new Set(availableSubjectStudies.map(s => s.subject))].filter(s => s.trim());

  // 과목 추가
  const handleAddSubject = () => {
    setSubjects([...subjects, { id: uuidv4(), subject: '' }]);
  };

  // 과목 삭제
  const handleRemoveSubject = (id: string) => {
    const newSubjects = subjects.filter((s) => s.id !== id);
    if (subjects.length === 1) {
      toast.info('모든 과목이 삭제되어 계획이 제거됩니다.');
    }
    setSubjects(newSubjects);
  };

  // 과목 선택/변경
  const handleSubjectChange = (id: string, value: string) => {
    if (value === '__custom__') {
      // 직접입력 모드
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, subject: '' } : s
      ));
    } else {
      // 과목 선택
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, subject: value } : s
      ));
    }
  };

  // 직접 입력 핸들러
  const handleCustomSubjectChange = (id: string, value: string) => {
    setSubjects(subjects.map((s) =>
      s.id === id ? { ...s, subject: value } : s
    ));
  };

  const handleTextbookChange = (id: string, value: string) => {
    setSubjects(subjects.map((s) =>
      s.id === id ? { ...s, textbook: value } : s
    ));
  };

  const handlePublisherChange = (id: string, value: string) => {
    setSubjects(subjects.map((s) =>
      s.id === id ? { ...s, publisher: value } : s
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
          publisher: s.publisher || null,
          sourceSubjectStudyId: s.sourceSubjectStudyId || null,
          displayColor: 'primary' as const,
        })),
        ...existingTodos, // 기존 할일 유지
      ],
    });

    onClose();
  };

  // 다른 날짜로 복사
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

    const filteredSubjects = subjects.filter((s) => s.subject.trim() !== '');

    if (filteredSubjects.length === 0) {
      toast.error('복사할 과목이 없습니다.');
      return;
    }

    if (onCopyToDate) {
      // 여러 날짜에 대해 복사 실행
      copyTargetDates.forEach(targetDate => {
        onCopyToDate(targetDate, filteredSubjects);
      });

      toast.success(`${copyTargetDates.length}개 날짜로 ${filteredSubjects.length}개 과목이 복사되었습니다.`);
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
            📅 {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 py-2">
          {/* 다른 날짜로 복사 */}
          {onCopyToDate && subjects.length > 0 && (
            <div className="flex gap-2 sm:gap-3 items-center w-full">
              <div className="flex-1">
                <MultiDateSelector
                  selectedDates={copyTargetDates}
                  onDatesChange={setCopyTargetDates}
                  placeholder="복사할 날짜 선택"
                  {...getHighlightDates(sessionData, fixedScheduleData)}
                  className="!h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm"
                  columns={3}
                />
              </div>
              <Button
                onClick={handleCopyToDate}
                disabled={copyTargetDates.length === 0}
                variant="outline"
                size="sm"
                className="!w-7 !h-7 !min-h-7 !max-h-7 sm:!w-8 sm:!h-8 sm:!min-h-8 sm:!max-h-8 p-0 text-primary-600 hover:text-primary-700 hover:bg-primary-50 shrink-0"
                title="복사"
              >
                <Copy className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              </Button>
            </div>
          )}

          {/* 과목 목록 */}
          <div className="pt-1 sm:pt-1.5">
            <div className="flex items-center justify-between mb-2 sm:mb-2.5">
              <Label className="text-xs sm:text-sm font-semibold text-gray-600">
                과목 목록
              </Label>
              {/* 과목 추가 버튼 */}
              <Button
                onClick={handleAddSubject}
                size="sm"
                className="whitespace-nowrap !h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm px-1.5 sm:px-2"
              >
                <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" />
                <span className="hidden xs:inline">과목 </span>추가
              </Button>
            </div>

            <div className="space-y-2 sm:space-y-2.5 max-h-[350px] sm:max-h-[500px] overflow-y-auto">
              {subjects.map((item) => (
                <div key={item.id} className="rounded px-1 sm:px-2 pt-1 sm:pt-1.5 pb-1.5 sm:pb-2 bg-white shadow-sm border border-gray-200">
                  <div className="flex flex-col sm:flex-row gap-1 sm:gap-1.5 sm:items-start">
                    {/* 입력 필드들 */}
                    <div className="flex gap-0.5 sm:gap-1 items-end flex-1">
                      {/* 과목 Select */}
                      <div className="flex-1">
                        <Label className="text-xs sm:text-sm font-semibold text-gray-600 mb-0.5 block text-center">과목</Label>
                        <SubjectSelect
                          value={item.subject || ''}
                          onChange={(value) => handleCustomSubjectChange(item.id, value)}
                          placeholder="과목"
                          className="!h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm text-center"
                        />
                      </div>

                      {/* 교재명 */}
                      <div className="flex-1">
                        <Label className="text-xs sm:text-sm font-semibold text-gray-600 mb-0.5 block text-center">교재명</Label>
                        <DebouncedInput
                          value={item.textbook || ''}
                          onChange={(value) => handleTextbookChange(item.id, value)}
                          placeholder="교재명"
                          className="!h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm text-center"
                          debounceMs={2000}
                        />
                      </div>

                      {/* 출판사 */}
                      <div className="flex-1">
                        <Label className="text-xs sm:text-sm font-semibold text-gray-600 mb-0.5 block text-center">출판사</Label>
                        <DebouncedInput
                          value={item.publisher || ''}
                          onChange={(value) => handlePublisherChange(item.id, value)}
                          placeholder="출판사"
                          className="!h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm text-center"
                          debounceMs={2000}
                        />
                      </div>
                    </div>

                    {/* 삭제 버튼 */}
                    <Button
                      onClick={() => {
                    if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                    handleRemoveSubject(item.id);
                  }}
                      size="sm"
                      className="bg-secondary-600 hover:bg-secondary-700 w-full sm:w-auto sm:self-end !h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm px-1.5 sm:px-2"
                    >
                      <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" />
                      삭제
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-1 sm:gap-1.5">
          <Button variant="outline" onClick={onClose} className="w-full !h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm">
            취소
          </Button>
          <Button onClick={handleSave} className="w-full !h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm">
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
