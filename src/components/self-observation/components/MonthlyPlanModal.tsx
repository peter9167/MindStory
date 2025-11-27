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
import { Label } from '@/components/ui/label';
import { SubjectSelect } from '@/components/ui/subject-select';
import { TextbookSelect } from '@/components/ui/textbook-select';
import { PublisherSelect } from '@/components/ui/publisher-select';
import { Plus, Trash2, Copy } from 'lucide-react';
import { getMiraenTextbooksBySubject } from '@/lib/data/miraen-textbooks';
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
  const [localSubjects, setLocalSubjects] = useState<Record<string, string>>({}); // 과목 즉시 반영용

  // 기존 계획 로드 및 복사 날짜 초기화
  useEffect(() => {
    if (isOpen) {
      // 모달 열릴 때 복사 날짜 및 로컬 과목 초기화
      setCopyTargetDates([]);
      setLocalSubjects({});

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
    }
  }, [existingPlan, isOpen, availableSubjectStudies]);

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
          textbook: s.textbook || undefined,
          publisher: s.publisher || undefined,
          sourceSubjectStudyId: s.sourceSubjectStudyId || undefined,
          displayColor: 'primary' as const,
        })),
        ...existingTodos, // 기존 할일 유지
      ],
    });

    // 복사할 날짜가 있으면 저장과 함께 복사 실행
    if (copyTargetDates.length > 0 && onCopyToDate && filteredSubjects.length > 0) {
      // 현재 날짜 제외
      const validTargetDates = copyTargetDates.filter(d => d !== selectedDate);
      if (validTargetDates.length > 0) {
        validTargetDates.forEach(targetDate => {
          onCopyToDate(targetDate, filteredSubjects);
        });
        toast.success(`${validTargetDates.length}개 날짜로 ${filteredSubjects.length}개 과목이 복사되었습니다.`);
      }
    }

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
    <Dialog open={isOpen} onOpenChange={onClose} modal={true}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md p-2 sm:p-3" showCloseButton={false}>
        <DialogHeader className="text-center">
          <DialogTitle className="text-base sm:text-lg font-semibold">
            📅 {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 py-2">
          {/* 다른 날짜로 복사 */}
          {onCopyToDate && subjects.length > 0 && (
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
                className="whitespace-nowrap h-9 text-sm px-3"
              >
                <Plus className="h-4 w-4 mr-1" />
                추가
              </Button>
            </div>

            <div className="space-y-2 sm:space-y-2.5 max-h-[350px] sm:max-h-[500px] overflow-y-auto">
              {subjects.map((item) => {
                // 과목별 미래엔 교재 데이터 가져오기 (localSubjects 우선 사용)
                const effectiveSubject = localSubjects[item.id] ?? item.subject;
                const miraenTextbooks = getMiraenTextbooksBySubject(effectiveSubject);
                const textbookOptions = miraenTextbooks.map(book => book.name);
                const publisherOptions = Array.from(
                  new Set(miraenTextbooks.map(book => book.publisher))
                );

                return (
                  <div key={item.id} className="rounded px-2 py-2 bg-white shadow-sm border border-gray-200">
                    <div className="flex gap-2 items-center">
                      {/* 과목 Select */}
                      <div className="flex-1 min-w-0">
                        <SubjectSelect
                          value={item.subject || ''}
                          onChange={(value) => {
                            setLocalSubjects(prev => ({ ...prev, [item.id]: value }));
                            handleCustomSubjectChange(item.id, value);
                          }}
                          placeholder="과목"
                          className="h-9 text-sm text-center"
                        />
                      </div>

                      {/* 교재명 */}
                      <div className="flex-1 min-w-0">
                        <TextbookSelect
                          value={item.textbook || ''}
                          onChange={(value) => {
                            const matchedBook = miraenTextbooks.find(book => book.name === value);
                            if (matchedBook) {
                              // 교재 선택 시 출판사 자동 설정
                              handleTextbookChange(item.id, value);
                              handlePublisherChange(item.id, matchedBook.publisher);
                            } else {
                              // 직접 입력
                              handleTextbookChange(item.id, value);
                            }
                          }}
                          placeholder={textbookOptions.length > 0 ? '교재 선택' : '교재명'}
                          className="h-9 text-sm text-center"
                          options={textbookOptions}
                          disabled={!effectiveSubject}
                        />
                      </div>

                      {/* 출판사 */}
                      <div className="flex-1 min-w-0">
                        <PublisherSelect
                          value={item.publisher || ''}
                          onChange={(value) => handlePublisherChange(item.id, value)}
                          placeholder={publisherOptions.length > 0 ? '출판사 선택' : '출판사'}
                          className="h-9 text-sm text-center"
                          options={publisherOptions}
                        />
                      </div>

                      {/* 삭제 버튼 */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                          handleRemoveSubject(item.id);
                        }}
                        className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0 shrink-0"
                        title="삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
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
