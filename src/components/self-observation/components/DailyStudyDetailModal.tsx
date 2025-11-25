'use client';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TimePicker } from '@/components/ui/time-picker';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import type { SubjectStudy } from '@/lib/api/learning-roadmap';
import type { MonthlyPlan } from '@/types/monthly-plan';
import { Plus, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

interface DailyStudyDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<MonthlyPlan>) => void;
  onDelete?: () => void;
  selectedDate: string; // YYYY-MM-DD
  existingPlan?: MonthlyPlan;
  subjectStudies: SubjectStudy[]; // 학습 로드맵의 과목별 학습 데이터
}

// 역방향 연동 제거: 월간 계획 수정이 과목별 학습에 영향을 주지 않음

interface SubjectContentForm {
  tempId: string;
  subject: string;
  studyAmount: string;
  executionOrder: number;
  startTime: number | null;
  endTime: number | null;
  sourceSubjectStudyId?: string; // 학습 로드맵 과목별 학습과 연결
}

export default function DailyStudyDetailModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  selectedDate,
  existingPlan,
  subjectStudies,
}: DailyStudyDetailModalProps) {
  // 학습태도 점수 (1-5)
  const [previewScore, setPreviewScore] = useState<number | null>(null);
  const [noteScore, setNoteScore] = useState<number | null>(null);
  const [reviewScore, setReviewScore] = useState<number | null>(null);
  const [understandScore, setUnderstandScore] = useState<number | null>(null);
  const [rememberScore, setRememberScore] = useState<number | null>(null);
  const [mediaScore, setMediaScore] = useState<number | null>(null);

  // 과목별 학습 내용
  const [subjectContents, setSubjectContents] = useState<SubjectContentForm[]>([]);

  // 공부 후 성찰
  const [reflection, setReflection] = useState('');

  // Auto-save 상태
  const [isSaving, setIsSaving] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoadRef = useRef(true);

  // 저장 함수
  const handleSave = useCallback(() => {
    // 과목별 학습 내용만 저장
    const allContents = subjectContents.map((sc, index) => ({
      id: sc.tempId,
      monthlyPlanId: existingPlan?.id || '',
      subject: sc.subject,
      studyAmount: sc.studyAmount || '',
      executionOrder: index + 1,
      startTime: sc.startTime,
      endTime: sc.endTime,
      sourceSubjectStudyId: sc.sourceSubjectStudyId,
    }));

    const planData: Partial<MonthlyPlan> = {
      date: selectedDate,
      previewScore,
      noteScore,
      reviewScore,
      understandScore,
      rememberScore,
      mediaScore,
      reflection: reflection.trim() || null,
      subjectContents: allContents,
    };

    onSave(planData);
  }, [subjectContents, existingPlan, selectedDate, previewScore, noteScore, reviewScore, understandScore, rememberScore, mediaScore, reflection, onSave]);

  // Auto-save 함수 (debounced)
  const triggerAutoSave = useCallback(() => {
    // 초기 로드 중에는 저장하지 않음
    if (isInitialLoadRef.current) return;

    // 기존 타이머 취소
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    // 저장 중 표시
    setIsSaving(true);

    // 1초 후 저장
    saveTimerRef.current = setTimeout(() => {
      handleSave();
      // 저장 완료 후 2초간 "저장됨" 표시
      setTimeout(() => {
        setIsSaving(false);
      }, 2000);
    }, 1000);
  }, [handleSave]);

  // 기존 계획이 있으면 데이터 로드
  useEffect(() => {
    isInitialLoadRef.current = true;

    if (existingPlan) {
      setPreviewScore(existingPlan.previewScore || null);
      setNoteScore(existingPlan.noteScore || null);
      setReviewScore(existingPlan.reviewScore || null);
      setUnderstandScore(existingPlan.understandScore || null);
      setRememberScore(existingPlan.rememberScore || null);
      setMediaScore(existingPlan.mediaScore || null);
      setReflection(existingPlan.reflection || '');

      if (existingPlan.subjectContents) {
        // 모든 과목별 학습 내용 로드
        const subjects: SubjectContentForm[] = existingPlan.subjectContents.map((sc) => ({
          tempId: sc.id,
          subject: sc.subject,
          studyAmount: sc.studyAmount || '',
          executionOrder: sc.executionOrder || 0,
          startTime: sc.startTime ?? null,
          endTime: sc.endTime ?? null,
          sourceSubjectStudyId: sc.sourceSubjectStudyId,
        }));
        setSubjectContents(subjects);
      }
    } else {
      // 초기화
      resetForm();
    }

    // 초기 로드 완료
    setTimeout(() => {
      isInitialLoadRef.current = false;
    }, 100);
  }, [existingPlan, isOpen]);

  // 새 계획 작성 시 SubjectStudy를 자동으로 과목에 추가
  useEffect(() => {
    if (!existingPlan && subjectStudies.length > 0 && subjectContents.length === 0 && isOpen) {
      // 해당 날짜의 SubjectStudy만 필터링
      const studiesForDate = subjectStudies.filter((study) => study.studyDate === selectedDate);

      if (studiesForDate.length > 0) {
        const autoSubjects: SubjectContentForm[] = studiesForDate.map((study, index) => ({
          tempId: uuidv4(),
          subject: study.subject,
          studyAmount: study.learningContent || study.studyAmount || '', // learningContent 우선 (순방향과 일치)
          executionOrder: index + 1,
          startTime: null,
          endTime: null,
          sourceSubjectStudyId: study.id, // 연결 ID 추가 (역방향 연동을 위함)
        }));
        setSubjectContents(autoSubjects);
      }
    }
  }, [existingPlan, subjectStudies, subjectContents.length, isOpen, selectedDate]);

  const resetForm = () => {
    setPreviewScore(null);
    setNoteScore(null);
    setReviewScore(null);
    setUnderstandScore(null);
    setRememberScore(null);
    setMediaScore(null);
    setSubjectContents([]);
    setReflection('');
  };

  // 과목 추가
  const handleAddSubject = () => {
    const newSubject: SubjectContentForm = {
      tempId: uuidv4(),
      subject: '',
      studyAmount: '',
      executionOrder: subjectContents.length + 1,
      startTime: null,
      endTime: null,
      sourceSubjectStudyId: undefined, // 새 항목은 학습 로드맵과 연결 안 됨
    };
    setSubjectContents([...subjectContents, newSubject]);
    triggerAutoSave();
  };

  // 과목 삭제
  const handleRemoveSubject = (tempId: string) => {
    setSubjectContents(subjectContents.filter((sc) => sc.tempId !== tempId));
    triggerAutoSave();
  };

  // 점수 업데이트 (auto-save 포함)
  const handleScoreChange = (setter: React.Dispatch<React.SetStateAction<number | null>>, value: number | null) => {
    setter(value);
    triggerAutoSave();
  };

  // Reflection 업데이트 (auto-save 포함)
  const handleReflectionChange = (value: string) => {
    setReflection(value);
    triggerAutoSave();
  };

  // 과목 업데이트
  const handleUpdateSubject = (tempId: string, field: string, value: any) => {
    const updatedContents = subjectContents.map((sc) =>
      sc.tempId === tempId ? { ...sc, [field]: value } : sc
    );
    setSubjectContents(updatedContents);
    triggerAutoSave();
  };

  // 모달 닫기
  const handleClose = () => {
    // 대기 중인 auto-save 취소
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl md:max-w-3xl lg:max-w-4xl p-2 sm:p-3 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
            <DialogTitle className="text-sm sm:text-base">
              {selectedDate} 일일 학습 계획
            </DialogTitle>
            <AutoSaveIndicator isSaving={isSaving} />
          </div>
        </DialogHeader>

        <div className="space-y-2 sm:space-y-3">
          {/* 학습태도 점수 (1-5점) */}
          <div>
            <Label className="text-[10px] sm:text-xs font-semibold mb-1 sm:mb-1.5 block">
              학습태도 점수 (1-5점)
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 sm:gap-2">
              {[
                { label: '예습', value: previewScore, setter: setPreviewScore },
                { label: '필기', value: noteScore, setter: setNoteScore },
                { label: '복습', value: reviewScore, setter: setReviewScore },
                { label: '이해', value: understandScore, setter: setUnderstandScore },
                { label: '기억', value: rememberScore, setter: setRememberScore },
                { label: '미디어', value: mediaScore, setter: setMediaScore },
              ].map((attitude) => (
                <div key={attitude.label}>
                  <Label className="text-[10px] sm:text-xs text-gray-600 block mb-0.5 sm:mb-1">{attitude.label}</Label>
                  <Select
                    value={attitude.value?.toString() || 'none'}
                    onValueChange={(val) => handleScoreChange(attitude.setter, val === 'none' ? null : parseInt(val))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="점수 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">선택 안 함</SelectItem>
                      {[1, 2, 3, 4, 5].map((score) => (
                        <SelectItem key={score} value={score.toString()}>
                          {score}점
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>

          {/* 과목별 학습 내용 */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-1.5 mb-1 sm:mb-1.5">
              <Label className="text-[10px] sm:text-xs font-semibold">과목별 학습 내용</Label>
              <Button
                type="button"
                size="sm"
                onClick={handleAddSubject}
                className="w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 mr-1" />
                과목 추가
              </Button>
            </div>

            {subjectContents.length > 0 ? (
              <>
                {/* 데스크탑 테이블 뷰 */}
                <div className="hidden md:block border rounded-md overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px] min-w-[50px]">순서</TableHead>
                        <TableHead className="min-w-[100px]">과목</TableHead>
                        <TableHead className="min-w-[100px]">학습분량</TableHead>
                        <TableHead className="min-w-[200px]" colSpan={2}>시간</TableHead>
                        <TableHead className="w-[50px] min-w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subjectContents.map((subject, index) => (
                        <TableRow key={subject.tempId}>
                          <TableCell className="text-center">
                            {index + 1}
                          </TableCell>
                          <TableCell>
                            <Input
                              value={subject.subject}
                              onChange={(e) =>
                                handleUpdateSubject(subject.tempId, 'subject', e.target.value)
                              }
                              placeholder="예: 수학"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={subject.studyAmount || ''}
                              onChange={(e) =>
                                handleUpdateSubject(subject.tempId, 'studyAmount', e.target.value)
                              }
                              placeholder="예: 10쪽"
                            />
                          </TableCell>
                          <TableCell>
                            <TimePicker
                              value={subject.startTime ?? null}
                              onChange={(value) =>
                                handleUpdateSubject(subject.tempId, 'startTime', value)
                              }
                              minuteStep={5}
                              placeholder="시작 시간"
                            />
                          </TableCell>
                          <TableCell>
                            <TimePicker
                              value={subject.endTime ?? null}
                              onChange={(value) =>
                                handleUpdateSubject(subject.tempId, 'endTime', value)
                              }
                              minuteStep={5}
                              placeholder="끝 시간"
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              type="button"
                              size="sm"
                              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                              title="삭제"
                              onClick={() => {
                                if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                                handleRemoveSubject(subject.tempId);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* 모바일 카드 뷰 */}
                <div className="md:hidden space-y-1.5 sm:space-y-2">
                  {subjectContents.map((subject, index) => (
                    <div key={subject.tempId} className="border rounded-lg p-1.5 sm:p-2 space-y-1.5 sm:space-y-2 bg-white shadow-sm">
                      <div className="flex items-center justify-between mb-0.5 sm:mb-1">
                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <span className="flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-indigo-100 text-indigo-700 text-[10px] sm:text-xs font-semibold">
                            {index + 1}
                          </span>
                          <span className="text-[10px] sm:text-xs font-medium text-gray-600">과목 {index + 1}</span>
                        </div>
                        <Button
                          variant="ghost"
                          type="button"
                          size="sm"
                          className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-7 w-7 p-0 -mr-1"
                          title="삭제"
                          onClick={() => {
                            if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                            handleRemoveSubject(subject.tempId);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      <div className="space-y-1.5 sm:space-y-2">
                        <div>
                          <Label htmlFor={`subject-${subject.tempId}`} className="text-[10px] sm:text-xs text-gray-600 block mb-0.5 sm:mb-1">
                            과목
                          </Label>
                          <Input
                            id={`subject-${subject.tempId}`}
                            value={subject.subject}
                            onChange={(e) =>
                              handleUpdateSubject(subject.tempId, 'subject', e.target.value)
                            }
                            placeholder="예: 수학"
                            className="text-xs"
                          />
                        </div>

                        <div>
                          <Label htmlFor={`amount-${subject.tempId}`} className="text-[10px] sm:text-xs text-gray-600 block mb-0.5 sm:mb-1">
                            학습분량
                          </Label>
                          <Input
                            id={`amount-${subject.tempId}`}
                            value={subject.studyAmount || ''}
                            onChange={(e) =>
                              handleUpdateSubject(subject.tempId, 'studyAmount', e.target.value)
                            }
                            placeholder="예: 10쪽"
                            className="text-xs"
                          />
                        </div>

                        <div>
                          <Label className="text-[10px] sm:text-xs text-gray-600 block mb-0.5 sm:mb-1">
                            시작 시간
                          </Label>
                          <TimePicker
                            value={subject.startTime ?? null}
                            onChange={(value) =>
                              handleUpdateSubject(subject.tempId, 'startTime', value)
                            }
                            minuteStep={5}
                            placeholder="시작 시간"
                            className="w-full text-xs"
                          />
                        </div>
                        <div>
                          <Label className="text-[10px] sm:text-xs text-gray-600 block mb-0.5 sm:mb-1">
                            끝 시간
                          </Label>
                          <TimePicker
                            value={subject.endTime ?? null}
                            onChange={(value) =>
                              handleUpdateSubject(subject.tempId, 'endTime', value)
                            }
                            minuteStep={5}
                            placeholder="끝 시간"
                            className="w-full text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-500 border rounded-md">
                과목을 추가해주세요.
              </div>
            )}
          </div>

          {/* 공부 후 성찰 */}
          <div>
            <Label htmlFor="reflection" className="text-[10px] sm:text-xs font-semibold block mb-1 sm:mb-1.5">
              공부 후 느낌 / 다짐 / 각오 / 소감
            </Label>
            <Textarea
              id="reflection"
              value={reflection}
              onChange={(e) => handleReflectionChange(e.target.value)}
              placeholder="오늘 학습한 내용에 대한 느낌, 다짐, 각오, 소감을 자유롭게 작성하세요..."
              rows={3}
              className="text-xs"
            />
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-1 sm:gap-2">
          {onDelete && (
            <Button
              type="button"
              className="bg-secondary-600 hover:bg-secondary-700 w-full sm:w-auto"
              onClick={onDelete}
            >
              삭제
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto sm:ml-auto"
            onClick={handleClose}
          >
            닫기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
