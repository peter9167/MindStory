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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  isCustomSubject?: boolean;
  isCustomTextbook?: boolean;
  isCustomPublisher?: boolean;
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
}: MonthlyPlanModalProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [copyTargetDates, setCopyTargetDates] = useState<string[]>([]); // 복사할 대상 날짜들

  // 기존 계획 로드
  useEffect(() => {
    if (existingPlan && existingPlan.subjectContents) {
      // 기존 계획이 있으면 과목만 로드 (할일 제외: displayColor가 'orange'가 아닌 항목만)
      const loadedSubjects = existingPlan.subjectContents
        .filter((sc) => sc.displayColor !== 'orange' && sc.subject && sc.subject.trim() !== '')
        .map((sc) => {
          // 학습로드맵 데이터와 매칭 여부 확인
          const matchingStudy = availableSubjectStudies.find(
            study => study.subject === sc.subject && study.textbook === sc.textbook && study.publisher === sc.publisher
          );

          // 매칭되는 항목이 있으면 Select 모드, 없으면 직접입력 모드
          const isFromRoadmap = !!matchingStudy;

          return {
            id: sc.id,
            subject: sc.subject || '',
            textbook: sc.textbook || '',
            publisher: sc.publisher || '',
            learningContent: sc.learningContent,
            chapter: sc.chapter || '',
            pages: sc.pages || '',
            startTime: sc.startTime,
            endTime: sc.endTime,
            sourceSubjectStudyId: sc.sourceSubjectStudyId,
            isCustomSubject: !isFromRoadmap,
            isCustomTextbook: !isFromRoadmap,
            isCustomPublisher: !isFromRoadmap,
          };
        });

      // 과목이 없으면 빈 과목 1개로 시작 (Select 모드로 시작)
      if (loadedSubjects.length === 0) {
        setSubjects([{ id: uuidv4(), subject: '', isCustomSubject: false, isCustomTextbook: false, isCustomPublisher: false }]);
      } else {
        setSubjects(loadedSubjects);
      }
    } else {
      // 빈 과목 1개로 시작 (Select 모드로 시작)
      setSubjects([{ id: uuidv4(), subject: '', isCustomSubject: false, isCustomTextbook: false, isCustomPublisher: false }]);
    }
  }, [existingPlan, isOpen, availableSubjectStudies]);

  // 필터링 로직: 중복 제거
  const uniqueSubjects = [...new Set(availableSubjectStudies.map(s => s.subject))].filter(s => s.trim());

  const getTextbooksForSubject = (subject: string) => {
    const filtered = availableSubjectStudies.filter(s => s.subject === subject);
    return [...new Set(filtered.map(s => s.textbook))].filter(t => t && t.trim());
  };

  const getPublishersForTextbook = (subject: string, textbook: string) => {
    const filtered = availableSubjectStudies.filter(
      s => s.subject === subject && s.textbook === textbook
    );
    return [...new Set(filtered.map(s => s.publisher))].filter(p => p && p.trim());
  };

  // 과목 추가 (Select 모드로 시작)
  const handleAddSubject = () => {
    setSubjects([...subjects, { id: uuidv4(), subject: '', isCustomSubject: false, isCustomTextbook: false, isCustomPublisher: false }]);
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
      isCustomSubject: targetSubject.isCustomSubject,
      isCustomTextbook: targetSubject.isCustomTextbook,
      isCustomPublisher: targetSubject.isCustomPublisher,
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
      // 과목만 직접입력 모드로 변경 (교재/출판사는 독립적으로 유지)
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, subject: '', isCustomSubject: true } : s
      ));
    } else {
      // 과목 선택 시 교재/출판사 리셋 (캐스케이딩)
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, subject: value, isCustomSubject: false, textbook: '', publisher: '' } : s
      ));
    }
  };

  // 교재 선택/변경
  const handleTextbookChange = (id: string, value: string) => {
    if (value === '__custom__') {
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, textbook: '', isCustomTextbook: true } : s
      ));
    } else {
      // 교재 선택 시 출판사 리셋 (캐스케이딩)
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, textbook: value, isCustomTextbook: false, publisher: '' } : s
      ));
    }
  };

  // 출판사 선택/변경
  const handlePublisherChange = (id: string, value: string) => {
    if (value === '__custom__') {
      setSubjects(subjects.map((s) =>
        s.id === id ? { ...s, publisher: '', isCustomPublisher: true } : s
      ));
    } else {
      // 선택한 조합에 맞는 sourceSubjectStudyId 찾기
      const item = subjects.find(s => s.id === id);
      if (item) {
        const matchingStudy = availableSubjectStudies.find(
          study => study.subject === item.subject && study.textbook === item.textbook && study.publisher === value
        );
        setSubjects(subjects.map((s) =>
          s.id === id ? {
            ...s,
            publisher: value,
            isCustomPublisher: false,
            sourceSubjectStudyId: matchingStudy?.id
          } : s
        ));
      }
    }
  };

  // 직접 입력 핸들러
  const handleCustomSubjectChange = (id: string, value: string) => {
    setSubjects(subjects.map((s) =>
      s.id === id ? { ...s, subject: value } : s
    ));
  };

  const handleCustomTextbookChange = (id: string, value: string) => {
    setSubjects(subjects.map((s) =>
      s.id === id ? { ...s, textbook: value } : s
    ));
  };

  const handleCustomPublisherChange = (id: string, value: string) => {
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
          learningContent: s.learningContent || null,
          chapter: s.chapter || null,
          pages: s.pages || null,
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            📅 월간 계획 - {formatDateToFull(selectedDate)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 다른 날짜로 복사 */}
          {onCopyToDate && subjects.length > 0 && (
            <div className="bg-primary-50 border border-primary-200 rounded-md p-3">
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                📋 다른 날짜로 복사
              </Label>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label className="text-xs text-gray-600 mb-1 block">복사할 날짜 선택</Label>
                  <MultiDateSelector
                    selectedDates={copyTargetDates}
                    onDatesChange={setCopyTargetDates}
                    placeholder="날짜 선택 (여러 개 가능)"
                  />
                </div>
                <Button
                  onClick={handleCopyToDate}
                  disabled={copyTargetDates.length === 0}
                  size="sm"
                  className="bg-primary-600 hover:bg-primary-700"
                >
                  <Copy className="h-4 w-4 mr-1" />
                  복사
                </Button>
              </div>
            </div>
          )}

          {/* 과목 목록 */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">
              과목 목록
            </Label>
            <div className="space-y-3 max-h-96 overflow-y-auto border rounded-md p-3">
              {subjects.map((item, index) => (
                <div key={item.id} className="flex flex-col gap-3 p-3 border rounded-md bg-gray-50 items-center">
                  {/* 가로 정렬: 과목, 교재명, 출판사 */}
                  <div className="flex gap-2 items-center w-full">
                    {/* 과목 Select */}
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600 mb-1 block text-center">과목</Label>
                      <SubjectSelect
                        value={item.subject || ''}
                        onChange={(value) => handleCustomSubjectChange(item.id, value)}
                        placeholder="과목 선택"
                        className="text-center"
                      />
                    </div>

                    {/* 교재명 Select */}
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600 mb-1 block text-center">교재명</Label>
                      {!item.isCustomTextbook ? (
                        <Select
                          value={item.textbook || ''}
                          onValueChange={(value) => handleTextbookChange(item.id, value)}
                          disabled={!item.subject}
                        >
                          <SelectTrigger className="text-center">
                            <SelectValue placeholder="교재 선택" />
                          </SelectTrigger>
                          <SelectContent>
                            {getTextbooksForSubject(item.subject).map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                            <SelectItem value="__custom__">📝 직접 입력</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          value={item.textbook || ''}
                          onChange={(e) => handleCustomTextbookChange(item.id, e.target.value)}
                          placeholder="교재명 입력"
                          className="text-center"
                        />
                      )}
                    </div>

                    {/* 출판사 Select */}
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600 mb-1 block text-center">출판사</Label>
                      {!item.isCustomPublisher ? (
                        <Select
                          value={item.publisher || ''}
                          onValueChange={(value) => handlePublisherChange(item.id, value)}
                          disabled={!item.textbook}
                        >
                          <SelectTrigger className="text-center">
                            <SelectValue placeholder="출판사 선택" />
                          </SelectTrigger>
                          <SelectContent>
                            {getPublishersForTextbook(item.subject, item.textbook || '').map(p => (
                              <SelectItem key={p} value={p}>{p}</SelectItem>
                            ))}
                            <SelectItem value="__custom__">📝 직접 입력</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          value={item.publisher || ''}
                          onChange={(e) => handleCustomPublisherChange(item.id, e.target.value)}
                          placeholder="출판사 입력"
                          className="text-center"
                        />
                      )}
                    </div>

                    {/* 복제/삭제 버튼 */}
                    <div className="flex gap-1 items-center pt-5">
                      <Button
                        onClick={() => handleDuplicateSubject(item.id)}
                        variant="outline"
                        size="sm"
                        className="text-primary-600 hover:text-primary-700 hover:bg-primary-50"
                        title="복제"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => handleRemoveSubject(item.id)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        title="삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* 두 번째 행: 학습내용, 단원, 쪽 */}
                  <div className="flex gap-2 items-start w-full">
                    {/* 학습내용 Input */}
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600 mb-1 block text-center">학습내용</Label>
                      <Input
                        value={item.learningContent || ''}
                        onChange={(e) => setSubjects(subjects.map((s) =>
                          s.id === item.id ? { ...s, learningContent: e.target.value } : s
                        ))}
                        placeholder="학습내용 입력"
                        className="text-center"
                      />
                    </div>

                    {/* 단원 Input */}
                    <div className="w-20">
                      <Label className="text-xs text-gray-600 mb-1 block text-center">단원</Label>
                      <Input
                        type="number"
                        value={item.chapter || ''}
                        onChange={(e) => setSubjects(subjects.map((s) =>
                          s.id === item.id ? { ...s, chapter: e.target.value } : s
                        ))}
                        placeholder="단원"
                        className="text-center"
                        min="0"
                        max="99"
                      />
                    </div>

                    {/* 쪽 Input */}
                    <div className="w-20">
                      <Label className="text-xs text-gray-600 mb-1 block text-center">쪽</Label>
                      <Input
                        type="number"
                        value={item.pages || ''}
                        onChange={(e) => setSubjects(subjects.map((s) =>
                          s.id === item.id ? { ...s, pages: e.target.value } : s
                        ))}
                        placeholder="쪽"
                        className="text-center"
                        min="0"
                        max="9999"
                      />
                    </div>
                  </div>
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
