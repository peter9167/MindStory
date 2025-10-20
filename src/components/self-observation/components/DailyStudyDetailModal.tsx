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
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import type { MonthlyPlan, SubjectContent } from '@/types/monthly-plan';
import type { SubjectStudy } from '@/lib/api/learning-roadmap';
import SimpleTimeSelector from '@/components/ui/simple-time-selector';
import { formatMinutesToTimeString } from '@/lib/time-utils';

interface DailyStudyDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<MonthlyPlan>) => void;
  onDelete?: () => void;
  selectedDate: string; // YYYY-MM-DD
  existingPlan?: MonthlyPlan;
  subjectStudies: SubjectStudy[]; // 학습 로드맵의 과목별 학습 데이터
}

interface SubjectContentForm {
  tempId: string;
  subject: string;
  studyAmount: string;
  executionOrder: number;
  startTime: number | null;
  endTime: number | null;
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

  // 기존 계획이 있으면 데이터 로드
  useEffect(() => {
    if (existingPlan) {
      setPreviewScore(existingPlan.previewScore || null);
      setNoteScore(existingPlan.noteScore || null);
      setReviewScore(existingPlan.reviewScore || null);
      setUnderstandScore(existingPlan.understandScore || null);
      setRememberScore(existingPlan.rememberScore || null);
      setMediaScore(existingPlan.mediaScore || null);
      setReflection(existingPlan.reflection || '');

      if (existingPlan.subjectContents) {
        setSubjectContents(
          existingPlan.subjectContents.map((sc) => ({
            tempId: sc.id,
            subject: sc.subject,
            studyAmount: sc.studyAmount || '',
            executionOrder: sc.executionOrder || 0,
            startTime: sc.startTime ?? null,
            endTime: sc.endTime ?? null,
          }))
        );
      }
    } else {
      // 초기화
      resetForm();
    }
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
          studyAmount: study.studyAmount || '',
          executionOrder: index + 1,
          startTime: null,
          endTime: null,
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
    };
    setSubjectContents([...subjectContents, newSubject]);
  };

  // 과목 삭제
  const handleRemoveSubject = (tempId: string) => {
    setSubjectContents(subjectContents.filter((sc) => sc.tempId !== tempId));
  };

  // 과목 업데이트
  const handleUpdateSubject = (tempId: string, field: string, value: any) => {
    setSubjectContents(
      subjectContents.map((sc) =>
        sc.tempId === tempId ? { ...sc, [field]: value } : sc
      )
    );
  };

  // 저장
  const handleSave = () => {
    const planData: Partial<MonthlyPlan> = {
      date: selectedDate,
      previewScore,
      noteScore,
      reviewScore,
      understandScore,
      rememberScore,
      mediaScore,
      reflection: reflection.trim() || null,
      subjectContents: subjectContents.map((sc, index) => ({
        id: sc.tempId,  // 클라이언트 UUID 그대로 사용
        monthlyPlanId: existingPlan?.id || '',
        subject: sc.subject,
        studyAmount: sc.studyAmount || '',
        executionOrder: index + 1,
        startTime: sc.startTime,
        endTime: sc.endTime,
      })),
    };

    onSave(planData);
  };

  // 모달 닫기 시 자동 저장
  const handleClose = () => {
    handleSave();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-2xl md:max-w-3xl lg:max-w-4xl p-3 sm:p-4 md:p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">
            {selectedDate} 일일 학습 계획
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6">
          {/* 학습태도 점수 (1-5점) */}
          <div>
            <Label className="text-base font-semibold mb-3 block">
              학습태도 점수 (1-5점)
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {[
                { label: '예습', value: previewScore, setter: setPreviewScore },
                { label: '필기', value: noteScore, setter: setNoteScore },
                { label: '복습', value: reviewScore, setter: setReviewScore },
                { label: '이해', value: understandScore, setter: setUnderstandScore },
                { label: '기억', value: rememberScore, setter: setRememberScore },
                { label: '미디어', value: mediaScore, setter: setMediaScore },
              ].map((attitude) => (
                <div key={attitude.label}>
                  <Label className="text-sm text-gray-600 block mb-1.5">{attitude.label}</Label>
                  <Select
                    value={attitude.value?.toString() || 'none'}
                    onValueChange={(val) => attitude.setter(val === 'none' ? null : parseInt(val))}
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
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <Label className="text-base font-semibold">과목별 학습 내용</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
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
                          <TableCell colSpan={2}>
                            <SimpleTimeSelector
                              startTime={subject.startTime}
                              endTime={subject.endTime}
                              onStartTimeChange={(time) =>
                                handleUpdateSubject(subject.tempId, 'startTime', time)
                              }
                              onEndTimeChange={(time) =>
                                handleUpdateSubject(subject.tempId, 'endTime', time)
                              }
                              className="justify-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              size="sm"
                              className="bg-secondary-600 hover:bg-secondary-700"
                              onClick={() => handleRemoveSubject(subject.tempId)}
                            >
                              <Trash2 className="w-4 h-4 text-white" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* 모바일 카드 뷰 */}
                <div className="md:hidden space-y-3">
                  {subjectContents.map((subject, index) => (
                    <div key={subject.tempId} className="border rounded-lg p-3 space-y-2.5 bg-white shadow-sm">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-sm font-semibold">
                            {index + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-600">과목 {index + 1}</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="bg-secondary-600 hover:bg-secondary-700 h-8 w-8 p-0 -mr-2"
                          onClick={() => handleRemoveSubject(subject.tempId)}
                        >
                          <Trash2 className="w-4 h-4 text-white" />
                        </Button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <Label htmlFor={`subject-${subject.tempId}`} className="text-xs text-gray-600 block mb-1.5">
                            과목명
                          </Label>
                          <Input
                            id={`subject-${subject.tempId}`}
                            value={subject.subject}
                            onChange={(e) =>
                              handleUpdateSubject(subject.tempId, 'subject', e.target.value)
                            }
                            placeholder="예: 수학"
                          />
                        </div>

                        <div>
                          <Label htmlFor={`amount-${subject.tempId}`} className="text-xs text-gray-600 block mb-1.5">
                            학습분량
                          </Label>
                          <Input
                            id={`amount-${subject.tempId}`}
                            value={subject.studyAmount || ''}
                            onChange={(e) =>
                              handleUpdateSubject(subject.tempId, 'studyAmount', e.target.value)
                            }
                            placeholder="예: 10쪽"
                          />
                        </div>

                        <div>
                          <Label className="text-xs text-gray-600 block mb-1.5">
                            학습 시간
                          </Label>
                          <SimpleTimeSelector
                            startTime={subject.startTime}
                            endTime={subject.endTime}
                            onStartTimeChange={(time) =>
                              handleUpdateSubject(subject.tempId, 'startTime', time)
                            }
                            onEndTimeChange={(time) =>
                              handleUpdateSubject(subject.tempId, 'endTime', time)
                            }
                            className="justify-center"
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
            <Label htmlFor="reflection" className="block mb-1.5">
              공부 후 느낌 / 다짐 / 각오 / 소감
            </Label>
            <Textarea
              id="reflection"
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="오늘 학습한 내용에 대한 느낌, 다짐, 각오, 소감을 자유롭게 작성하세요..."
              rows={5}
            />
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-4 justify-between">
          <div className="w-full sm:w-auto">
            {onDelete && (
              <Button
                type="button"
                className="bg-secondary-600 hover:bg-secondary-700 w-full sm:w-auto"
                onClick={onDelete}
              >
                삭제
              </Button>
            )}
          </div>
          <Button type="button" onClick={handleClose} className="w-full sm:w-auto">
            완료
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
