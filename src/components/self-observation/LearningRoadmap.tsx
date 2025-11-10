'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Edit,
  Plus,
  Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  dailySubjectStudyApi,
  roadmapOtherPlanApi,
  createDefaultSubjectStudy,
  createDefaultRoadmapOtherPlan,
  type DailySubjectStudy,
  type RoadmapOtherPlan
} from '@/lib/api/learning-roadmap';
import { DurationInput } from '@/components/ui/duration-input';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { useSubjectStudySync } from '@/contexts/SubjectStudySyncContext';
import { MultiDateSelector } from '@/components/ui/multi-date-selector';
import { TimePicker } from '@/components/ui/time-picker';
import { parseMinutesToDate, formatMinutesToDuration } from '@/lib/time-utils';

interface LearningRoadmapProps {
  sessionId: string;
}

export default function LearningRoadmap({ sessionId }: LearningRoadmapProps) {
  const router = useRouter();
  const { emitSubjectStudyEvent, emitRoadmapOtherPlanEvent } = useSubjectStudySync();

  // 과목별 학습 Auto-save
  const subjectHandler = useAutoSave<DailySubjectStudy>({
    sessionId,
    defaultItem: createDefaultSubjectStudy,
    loadData: dailySubjectStudyApi.getAll,
    saveData: async (sessionId, data) => {
      await dailySubjectStudyApi.saveAll(sessionId, data);
    },
  });

  // 구체적 공부 내용 계획 Auto-save
  const planHandler = useAutoSave<RoadmapOtherPlan>({
    sessionId,
    defaultItem: createDefaultRoadmapOtherPlan,
    loadData: roadmapOtherPlanApi.getAll,
    saveData: async (sessionId, data) => {
      await roadmapOtherPlanApi.saveAll(sessionId, data);
    },
  });

  // 과목 추가
  const handleAddSubject = () => {
    const newSubject = subjectHandler.addItem();
    // 순방향 연동: 추가 즉시 이벤트 발행
    emitSubjectStudyEvent({ type: 'ADD', subjectStudy: newSubject });
  };

  // 과목 삭제
  const handleDeleteSubject = (id: string) => {
    if (confirm('이 과목을 삭제하시겠습니까?')) {
      subjectHandler.deleteItem(id);
      // 순방향 연동 제거: 삭제는 독립적으로 동작
    }
  };

  // 과목 업데이트
  const handleUpdateSubject = (id: string, field: keyof DailySubjectStudy, value: any) => {
    subjectHandler.updateItem(id, { [field]: value });
    // 순방향 연동: 수정 즉시 이벤트 발행
    emitSubjectStudyEvent({ type: 'UPDATE', id, subjectStudy: { [field]: value } });
  };

  // 계획 추가
  const handleAddPlan = () => {
    const newPlan = planHandler.addItem();
    // 순방향 연동: 추가 즉시 이벤트 발행
    emitRoadmapOtherPlanEvent({ type: 'ADD', otherPlan: newPlan });
  };

  // 계획 삭제
  const handleDeletePlan = (id: string) => {
    if (confirm('이 계획을 삭제하시겠습니까?')) {
      planHandler.deleteItem(id);
      // 순방향 연동 제거: 삭제는 독립적으로 동작
    }
  };

  // 계획 업데이트
  const handleUpdatePlan = (id: string, field: keyof RoadmapOtherPlan, value: any) => {
    planHandler.updateItem(id, { [field]: value });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 */}
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-4">
          학습 로드맵
        </Badge>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          학습 로드맵
        </h1>
        <p className="text-sm text-gray-600">
          과목별로 여러 날짜를 선택하여 학습 계획을 관리하세요
        </p>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4 pt-6">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-blue-50 p-4 rounded-lg border border-border">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 특정 기간 활용 가능한 공부 시간을 파악할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 특정 기간 동안 학습할 분량의 과제와 목표를 정한다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-green-50 p-4 rounded-lg border border-border">
              <p className="text-sm text-gray-700">
                ① 고정 시간 조사 자료를 통해 공부 가능 시간을 조사한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ② 과목별 교재에서 학습해야 할 학습량을 스단원(중단원) 중심으로 기록한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ③ 활용 시간과 하루 목표를 정한 후 학습 날짜와 요일을 지정한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ④ 활동 후 소감을 적고 의견을 나눈다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 과목별 학습 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">과목별 학습</CardTitle>
                <p className="text-sm text-gray-500 font-normal">
                  {selectedDate} - 과목별 학습 내용과 목표를 설정하세요
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <AutoSaveIndicator isSaving={subjectHandler.isSaving} />
              <Button onClick={handleAddSubject}>
                <Plus className="h-4 w-4 mr-2" />
                과목 추가
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {subjectHandler.isLoading ? (
            <div className="text-center py-8 text-gray-500">
              데이터를 불러오는 중...
            </div>
          ) : subjectHandler.data.length === 0 ? (
            <div className="text-center py-8 text-gray-500 border rounded-md">
              등록된 과목이 없습니다. "과목 추가" 버튼을 눌러 과목을 추가하세요.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
                    <TableHead className="text-center font-semibold min-w-[150px]">교재명(출판사)</TableHead>
                    <TableHead className="text-center font-semibold min-w-[150px]">학습 내용</TableHead>
                    <TableHead className="text-center font-semibold min-w-[100px]">학습량</TableHead>
                    <TableHead className="text-center font-semibold min-w-[200px]">할당 시간</TableHead>
                    <TableHead className="text-center font-semibold min-w-[100px]">하루 목표</TableHead>
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjectHandler.data.map((subject) => (
                    <TableRow key={subject.id}>
                      {/* 과목 */}
                      <TableCell className="text-center">
                        <Input
                          value={subject.subject}
                          onChange={(e) =>
                            handleUpdateSubject(subject.id, 'subject', e.target.value)
                          }
                          placeholder="예: 수학"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 교재명(출판사) */}
                      <TableCell className="text-center">
                        <Input
                          value={subject.textbook}
                          onChange={(e) =>
                            handleUpdateSubject(subject.id, 'textbook', e.target.value)
                          }
                          placeholder="예: 수학의 정석(천재교육)"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 학습 내용 */}
                      <TableCell className="text-center">
                        <Input
                          value={subject.learningContent}
                          onChange={(e) =>
                            handleUpdateSubject(subject.id, 'learningContent', e.target.value)
                          }
                          placeholder="예: 1단원 미분"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 학습량 */}
                      <TableCell className="text-center">
                        <Input
                          value={subject.studyAmount}
                          onChange={(e) =>
                            handleUpdateSubject(subject.id, 'studyAmount', e.target.value)
                          }
                          placeholder="예: 50쪽"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 할당 시간 */}
                      <TableCell className="text-center">
                        <DurationInput
                          value={subject.allocatedDuration}
                          onChange={(minutes) =>
                            handleUpdateSubject(subject.id, 'allocatedDuration', minutes)
                          }
                          className="justify-center"
                        />
                      </TableCell>
                      {/* 하루 목표 */}
                      <TableCell className="text-center">
                        <div className="flex justify-center">
                          <TimePicker
                            value={subject.dailyGoal}
                            onChange={(value) => handleUpdateSubject(subject.id, 'dailyGoal', value)}
                            minuteStep={5}
                            placeholder="시간 선택"
                          />
                        </div>
                      </TableCell>
                      {/* 삭제 버튼 */}
                      <TableCell className="text-center">
                        <Button
                          onClick={() => handleDeleteSubject(subject.id)}
                          size="sm"
                          className="bg-secondary-600 hover:bg-secondary-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 구체적 공부 내용 계획 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-orange-500 text-white">
                <Edit className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">구체적 공부 내용 계획</CardTitle>
                <p className="text-sm text-gray-500 font-normal">
                  세부적인 학습 계획을 수립하세요
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <AutoSaveIndicator isSaving={planHandler.isSaving} />
              <Button onClick={handleAddPlan}>
                <Plus className="h-4 w-4 mr-2" />
                계획 추가
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {planHandler.isLoading ? (
            <div className="text-center py-8 text-gray-500">
              데이터를 불러오는 중...
            </div>
          ) : planHandler.data.length === 0 ? (
            <div className="text-center py-8 text-gray-500 border rounded-md">
              등록된 계획이 없습니다. "계획 추가" 버튼을 눌러 계획을 추가하세요.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-center font-semibold min-w-[150px]">계획</TableHead>
                    <TableHead className="text-center font-semibold min-w-[120px]">예상 시기</TableHead>
                    <TableHead className="text-center font-semibold min-w-[150px]">중점 사항</TableHead>
                    <TableHead className="text-center font-semibold min-w-[150px]">달성 전략</TableHead>
                    <TableHead className="text-center font-semibold min-w-[150px]">버려야 할 것들</TableHead>
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {planHandler.data.map((plan) => (
                    <TableRow key={plan.id}>
                      {/* 계획 */}
                      <TableCell className="text-center">
                        <Input
                          value={plan.plan}
                          onChange={(e) =>
                            handleUpdatePlan(plan.id, 'plan', e.target.value)
                          }
                          placeholder="계획 내용"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 예상 시기 */}
                      <TableCell className="text-center">
                        <Input
                          value={plan.expectedTime}
                          onChange={(e) =>
                            handleUpdatePlan(plan.id, 'expectedTime', e.target.value)
                          }
                          placeholder="예상 시기"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 중점 사항 */}
                      <TableCell className="text-center">
                        <Input
                          value={plan.focusItems}
                          onChange={(e) =>
                            handleUpdatePlan(plan.id, 'focusItems', e.target.value)
                          }
                          placeholder="중점 사항"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 달성 전략 */}
                      <TableCell className="text-center">
                        <Input
                          value={plan.achievementStrategy}
                          onChange={(e) =>
                            handleUpdatePlan(plan.id, 'achievementStrategy', e.target.value)
                          }
                          placeholder="달성 전략"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 버려야 할 것들 */}
                      <TableCell className="text-center">
                        <Input
                          value={plan.thingsToGiveUp}
                          onChange={(e) =>
                            handleUpdatePlan(plan.id, 'thingsToGiveUp', e.target.value)
                          }
                          placeholder="버려야 할 것들"
                          className="text-center"
                        />
                      </TableCell>
                      {/* 삭제 버튼 */}
                      <TableCell className="text-center">
                        <Button
                          onClick={() => handleDeletePlan(plan.id)}
                          size="sm"
                          className="bg-secondary-600 hover:bg-secondary-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 페이지 하단 네비게이션 버튼들 */}
      <div className="flex justify-between items-center mt-8">
        {/* 이전 버튼 */}
        <Button
          onClick={() => router.push('/strategic-subject-selection')}
          variant="outline"
          className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>전략과목 선정</span>
        </Button>

        {/* 다음 버튼 */}
        <Button
          onClick={() => router.push('/monthly-planning')}
          className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
        >
          <span>월간 계획 세우기</span>
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
