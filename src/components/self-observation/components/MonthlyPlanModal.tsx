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

  // 과목 복제
  const handleDuplicateSubject = (id: string) => {
    const targetSubject = subjects.find(s => s.id === id);
    if (!targetSubject) return;

    // 복제할 항목 생성 (새 UUID 사용)
    const duplicatedSubject: SubjectItem = {
      id: uuidv4(),
      subject: targetSubject.subject,
      textbook: targetSubject.textbook,
      publisher: targetSubject.publisher,
      sourceSubjectStudyId: targetSubject.sourceSubjectStudyId,
    };

    // 원본 항목 바로 다음에 복제본 삽입
    const targetIndex = subjects.findIndex(s => s.id === id);
    const newSubjects = [
      ...subjects.slice(0, targetIndex + 1),
      duplicatedSubject,
      ...subjects.slice(targetIndex + 1)
    ];

    setSubjects(newSubjects);
    toast.success('과목이 복제되었습니다.');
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
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            📅 월간 계획 - {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 다른 날짜로 복사 */}
          {onCopyToDate && subjects.length > 0 && (
            <div className="flex gap-2 items-center w-full">
              <div className="flex-1">
                <MultiDateSelector
                  selectedDates={copyTargetDates}
                  onDatesChange={setCopyTargetDates}
                  placeholder="복사할 날짜 선택 (여러 개 가능)"
                  highlightStartDate={sessionData?.startDate ? new Date(sessionData.startDate) : null}
                  highlightEndDate={sessionData?.endDate ? new Date(sessionData.endDate) : null}
                />
              </div>
              <Button
                onClick={handleCopyToDate}
                disabled={copyTargetDates.length === 0}
                variant="outline"
                size="sm"
                className="!w-9 !h-9 !min-h-9 !max-h-9 p-0 text-primary-600 hover:text-primary-700 hover:bg-primary-50"
                title="복사"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* 과목 목록 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium text-gray-700">
                과목 목록
              </Label>
              {/* 과목 추가 버튼 */}
              <Button
                onClick={handleAddSubject}
                size="sm"
              >
                <Plus className="h-4 w-4 mr-1" />
                과목 추가
              </Button>
            </div>

            <div className="space-y-3 sm:space-y-4 max-h-[400px] overflow-y-auto">
              {subjects.map((item, index) => (
                <div key={item.id} className="rounded-lg px-3 sm:px-4 pt-2 sm:pt-3 pb-3 sm:pb-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                  {/* 가로 정렬: 과목, 교재명, 출판사 */}
                  <div className="flex gap-2 items-end w-full">
                    {/* 과목 Select */}
                    <div className="flex-1">
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block text-center">과목</Label>
                      <SubjectSelect
                        value={item.subject || ''}
                        onChange={(value) => handleCustomSubjectChange(item.id, value)}
                        placeholder="과목 선택"
                        className="!h-9 !min-h-9 !max-h-9 text-sm text-center"
                      />
                    </div>

                    {/* 교재명 */}
                    <div className="flex-1">
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block text-center">교재명</Label>
                      <DebouncedInput
                        value={item.textbook || ''}
                        onChange={(value) => handleTextbookChange(item.id, value)}
                        placeholder="교재명 입력"
                        className="!h-9 !min-h-9 !max-h-9 text-sm text-center"
                        debounceMs={2000}
                      />
                    </div>

                    {/* 출판사 */}
                    <div className="flex-1">
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block text-center">출판사</Label>
                      <DebouncedInput
                        value={item.publisher || ''}
                        onChange={(value) => handlePublisherChange(item.id, value)}
                        placeholder="출판사 입력"
                        className="!h-9 !min-h-9 !max-h-9 text-sm text-center"
                        debounceMs={2000}
                      />
                    </div>

                    {/* 복제/삭제 버튼 */}
                    <div className="flex gap-1">
                      <Button
                        onClick={() => handleDuplicateSubject(item.id)}
                        variant="outline"
                        size="sm"
                        className="!w-9 !h-9 !min-h-9 !max-h-9 p-0 text-primary-600 hover:text-primary-700 hover:bg-primary-50"
                        title="복제"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => handleRemoveSubject(item.id)}
                        variant="outline"
                        size="sm"
                        className="!w-9 !h-9 !min-h-9 !max-h-9 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                        title="삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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
