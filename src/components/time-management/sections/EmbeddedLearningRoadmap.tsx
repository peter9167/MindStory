'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BookOpen,
  Clock,
  Calendar,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Loader2,
  Save
} from 'lucide-react';
import { toast } from 'sonner';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import { parseMinutesToDate, formatMinutesToTimeString } from '@/lib/time-utils';
import {
  studyGoalApi,
  subjectStudyApi,
  createDefaultSubjectStudy,
  validateSubjectStudies,
  roadmapOtherPlanApi,
  createDefaultRoadmapOtherPlan,
  validateRoadmapOtherPlans,
  learningRoadmapApi,
  type StudyGoal,
  type SubjectStudy,
  type RoadmapOtherPlan
} from '@/lib/api/learning-roadmap';
import { strategicSubjectPlanApi } from '@/lib/api/strategic-subject-plans';
import SimpleTimeSelector from '@/components/ui/simple-time-selector';
import DatePicker from '../../ui/date-picker';

interface EmbeddedLearningRoadmapProps {
  isEditMode: boolean;
  onDataChange: (data: any) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function EmbeddedLearningRoadmap({
  isEditMode,
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: EmbeddedLearningRoadmapProps) {

  // Study Goals 상태 (단일 객체)
  const [studyGoals, setStudyGoals] = useState<StudyGoal | null>(null);
  const [isLoadingStudyGoals, setIsLoadingStudyGoals] = useState(true);

  // 전략과목 목록 상태
  const [strategicSubjects, setStrategicSubjects] = useState<string[]>([]);

  // AI 생성 상태
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // 2개의 배치 핸들러
  const subjectStudiesHandler = useBatchDataHandler<SubjectStudy>({
    apiEndpoint: '/api/time-management/learning-roadmap/daily-subject-studies/batch',
    sessionId,
    defaultItem: createDefaultSubjectStudy,
    modelName: 'DailySubjectStudy',
    validate: validateSubjectStudies,
    loadData: subjectStudyApi.getAll
  });

  const studyPlansHandler = useBatchDataHandler<RoadmapOtherPlan>({
    apiEndpoint: '/api/time-management/learning-roadmap/study-plans/batch',
    sessionId,
    defaultItem: createDefaultRoadmapOtherPlan,
    modelName: 'RoadmapOtherPlan',
    validate: validateRoadmapOtherPlans,
    loadData: roadmapOtherPlanApi.getAll
  });

  // 통합 handler 생성 (2개의 sub-handler + studyGoals를 통합)
  const unifiedHandler = useMemo(() => ({
    checkSaveStatus: async () => {
      const subjectValidation = await subjectStudiesHandler.checkSaveStatus();
      const plansValidation = await studyPlansHandler.checkSaveStatus();

      const missingItems: string[] = [];

      // studyGoals 필수 확인
      if (!studyGoals?.periodStartDate) missingItems.push('기간 시작일을 설정해주세요');
      if (!studyGoals?.periodEndDate) missingItems.push('기간 종료일을 설정해주세요');

      // 과목별 학습 내용은 필수
      if (!subjectValidation.hasData) missingItems.push('과목별 학습 내용을 추가해주세요');
      // 기타 학습 계획은 선택사항

      missingItems.push(...subjectValidation.missingItems);
      missingItems.push(...plansValidation.missingItems);

      const hasData = subjectValidation.hasData || plansValidation.hasData;
      const isValid = subjectValidation.isValid && plansValidation.isValid && !!(studyGoals?.periodStartDate && studyGoals?.periodEndDate);

      return {
        hasData,
        isValid,
        missingItems
      };
    },
    hasUnsavedChanges:
      subjectStudiesHandler.hasUnsavedChanges ||
      studyPlansHandler.hasUnsavedChanges,
    saveAll: async () => {
      try {
        // studyGoals는 saveStudyGoals 함수를 사용 (별도 선언되어 있음)
        // 먼저 이 함수가 선언된 후에 사용되도록 saveAll은 나중에 정의

        // 2개의 배치 저장 병렬 실행
        const results = await Promise.all([
          subjectStudiesHandler.saveAll(),
          studyPlansHandler.saveAll()
        ]);

        const serverErrors: string[] = [];
        results.forEach((result) => {
          if (!result.success && result.serverErrors) {
            serverErrors.push(...result.serverErrors);
          }
        });

        return {
          success: results.every(r => r.success),
          serverErrors: serverErrors.length > 0 ? serverErrors : undefined
        };
      } catch (error) {
        console.error('저장 실패:', error);
        return {
          success: false,
          serverErrors: ['일부 데이터 저장에 실패했습니다.']
        };
      }
    }
  }), [subjectStudiesHandler, studyPlansHandler, studyGoals]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  // Study Goals 로드
  useEffect(() => {
    const loadStudyGoals = async () => {
      try {
        setIsLoadingStudyGoals(true);
        const goals = await studyGoalApi.get(sessionId);
        setStudyGoals(goals);
      } catch (error) {
        console.error('Study Goals 로드 실패:', error);
      } finally {
        setIsLoadingStudyGoals(false);
      }
    };

    loadStudyGoals();
  }, [sessionId]);

  // 전략과목 목록 로드
  useEffect(() => {
    const loadStrategicSubjects = async () => {
      try {
        const plans = await strategicSubjectPlanApi.getAll(sessionId);
        const subjectNames = plans
          .map(plan => plan.subjectName)
          .filter(name => name && name.trim() !== '');
        // 중복 제거
        const uniqueSubjectNames = Array.from(new Set(subjectNames));
        setStrategicSubjects(uniqueSubjectNames);
      } catch (error) {
        console.error('전략과목 목록 로드 실패:', error);
      }
    };

    loadStrategicSubjects();
  }, [sessionId]);

  // Study Goals 업데이트
  const handleStudyGoalsUpdate = useCallback((field: keyof StudyGoal, value: string) => {
    setStudyGoals(prev => {
      if (!prev) {
        return {
          id: '',
          sessionId,
          userId: '',
          targetRank: field === 'targetRank' ? value : '',
          totalSubjectScore: field === 'totalSubjectScore' ? value : '',
          strategicSubjectScore: field === 'strategicSubjectScore' ? value : '',
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }
      return {
        ...prev,
        [field]: value
      };
    });
  }, [sessionId]);

  // Study Goals 저장
  const saveStudyGoals = useCallback(async () => {
    try {
      const data = {
        sessionId,
        targetRank: studyGoals?.targetRank || '',
        totalSubjectScore: studyGoals?.totalSubjectScore || '',
        strategicSubjectScore: studyGoals?.strategicSubjectScore || ''
      };

      const saved = await studyGoalApi.createOrUpdate(data);
      setStudyGoals(saved);
      toast.success('학습 목표가 저장되었습니다.');
    } catch (error) {
      console.error('학습 목표 저장 실패:', error);
      toast.error('학습 목표 저장에 실패했습니다.');
    }
  }, [sessionId, studyGoals]);

  // 모든 데이터 저장
  const handleSaveAll = useCallback(async () => {
    try {
      // 학습 목표 먼저 저장
      await saveStudyGoals();

      // 2개의 배치 저장 병렬 실행
      await Promise.all([
        subjectStudiesHandler.saveAll(),
        studyPlansHandler.saveAll()
      ]);

      toast.success('모든 데이터가 저장되었습니다.');
    } catch (error) {
      console.error('저장 실패:', error);
      toast.error('일부 데이터 저장에 실패했습니다.');
    }
  }, [saveStudyGoals, subjectStudiesHandler, studyPlansHandler]);

  // 개별 섹션 저장 함수들
  const handleSaveStudyGoals = useCallback(async () => {
    await saveStudyGoals();
  }, [saveStudyGoals]);

  const handleSaveSubjectStudies = useCallback(async () => {
    try {
      await subjectStudiesHandler.saveAll();
      toast.success('과목별 학습이 저장되었습니다.');
    } catch (error) {
      console.error('과목별 학습 저장 실패:', error);
      toast.error('과목별 학습 저장에 실패했습니다.');
    }
  }, [subjectStudiesHandler]);

  const handleSaveStudyPlans = useCallback(async () => {
    try {
      await studyPlansHandler.saveAll();
      toast.success('그밖에 공부 외의 계획과 메타인지가 저장되었습니다.');
    } catch (error) {
      console.error('그밖에 공부 외의 계획과 메타인지 저장 실패:', error);
      toast.error('그밖에 공부 외의 계획과 메타인지 저장에 실패했습니다.');
    }
  }, [studyPlansHandler]);

  /**
   * 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('모든 학습 로드맵 데이터를 삭제하시겠습니까?')) {
      return;
    }

    try {
      // DB에서 삭제
      await learningRoadmapApi.delete(sessionId);

      // 로컬 상태 초기화
      setStudyGoals(null);
      // 배치 핸들러는 자동으로 reload됨

      toast.success('학습 로드맵 데이터가 초기화되었습니다.');

      // 데이터 다시 로드
      await Promise.all([
        subjectStudiesHandler.reload(),
        studyPlansHandler.reload()
      ]);
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, [sessionId, subjectStudiesHandler, studyPlansHandler]);

  /**
   * AI를 사용한 학습 로드맵 자동 생성
   */
  const handleAIGenerate = useCallback(async () => {
    if (!isEditMode) return;

    setIsGeneratingAI(true);

    try {
      const response = await fetch('/api/ai/generate-learning-roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('AI 생성 요청 실패');
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'AI 생성 실패');
      }

      // AI 생성 결과를 현재 데이터 구조에 맞게 변환
      const aiData = result.data;

      // Study Goals 업데이트
      if (aiData.studyGoals) {
        setStudyGoals({
          id: '',
          sessionId,
          userId: '',
          targetRank: aiData.studyGoals.targetRank || '',
          totalSubjectScore: aiData.studyGoals.totalSubjectScore || '',
          strategicSubjectScore: aiData.studyGoals.strategicSubjectScore || '',
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }

      toast.success('AI가 학습 로드맵을 생성했습니다! 필요에 따라 수정해주세요.');

    } catch (error) {
      console.error('AI 학습 로드맵 생성 실패:', error);
      toast.error('AI 생성에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setIsGeneratingAI(false);
    }
  }, [isEditMode, sessionId]);

  const isSaving = subjectStudiesHandler.isSaving || studyPlansHandler.isSaving;

  if (isLoadingStudyGoals || subjectStudiesHandler.isLoading || studyPlansHandler.isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        <span className="ml-3 text-gray-600">데이터를 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 학습 목표 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-1.5 md:p-2 rounded-lg bg-primary-600 text-white">
                <Clock className="h-4 w-4 md:h-5 md:w-5" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold">학습 목표</h3>
                <p className="text-xs md:text-sm text-gray-500 font-normal">학습 목표를 설정해주세요</p>
              </div>
            </CardTitle>
            {isEditMode && (
              <Button
                onClick={handleSaveStudyGoals}
                variant="default"
                size="sm"
                className="hidden md:flex items-center space-x-2"
              >
                <Save className="h-4 w-4" />
                <span>저장</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 모바일 전용 버튼 */}
          {isEditMode && (
            <div className="flex md:hidden justify-start mb-4">
              <Button
                onClick={handleSaveStudyGoals}
                variant="default"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Save className="h-4 w-4" />
                <span>저장</span>
              </Button>
            </div>
          )}

          <div className="space-y-4">
            {/* 목표 등수 */}
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <label className="sm:w-40 text-sm font-medium text-gray-700">목표 등수</label>
              {isEditMode ? (
                <Input
                  value={studyGoals?.targetRank || ''}
                  onChange={(e) => handleStudyGoalsUpdate('targetRank', e.target.value)}
                  placeholder="예: 10등"
                  className="flex-1"
                />
              ) : (
                <div className="flex-1 text-sm text-gray-900">
                  {studyGoals?.targetRank || '-'}
                </div>
              )}
            </div>

            {/* 전체 과목 목표 점수 */}
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <label className="sm:w-40 text-sm font-medium text-gray-700">전체 과목 목표 점수</label>
              {isEditMode ? (
                <Input
                  value={studyGoals?.totalSubjectScore || ''}
                  onChange={(e) => handleStudyGoalsUpdate('totalSubjectScore', e.target.value)}
                  placeholder="예: 450점"
                  className="flex-1"
                />
              ) : (
                <div className="flex-1 text-sm text-gray-900">
                  {studyGoals?.totalSubjectScore || '-'}
                </div>
              )}
            </div>

            {/* 전략 과목 목표 점수 */}
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <label className="sm:w-40 text-sm font-medium text-gray-700">전략 과목 목표 점수</label>
              {isEditMode ? (
                <Input
                  value={studyGoals?.strategicSubjectScore || ''}
                  onChange={(e) => handleStudyGoalsUpdate('strategicSubjectScore', e.target.value)}
                  placeholder="예: 95점"
                  className="flex-1"
                />
              ) : (
                <div className="flex-1 text-sm text-gray-900">
                  {studyGoals?.strategicSubjectScore || '-'}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 과목별 학습 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-1.5 md:p-2 rounded-lg bg-green-500 text-white">
                <BookOpen className="h-4 w-4 md:h-5 md:w-5" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold">과목별 학습</h3>
                <p className="text-xs md:text-sm text-gray-500 font-normal">과목별 학습 내용과 목표를 설정해주세요</p>
              </div>
            </CardTitle>
            {isEditMode && (
              <div className="hidden md:flex items-center space-x-2">
                <Button
                  onClick={() => subjectStudiesHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
                <Button
                  onClick={handleSaveSubjectStudies}
                  disabled={subjectStudiesHandler.isSaving}
                  variant="default"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {subjectStudiesHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{subjectStudiesHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 모바일 전용 버튼 */}
          {isEditMode && (
            <div className="flex md:hidden justify-start gap-2 mb-4">
              <Button
                onClick={() => subjectStudiesHandler.addItem()}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
              <Button
                onClick={handleSaveSubjectStudies}
                disabled={subjectStudiesHandler.isSaving}
                variant="default"
                size="sm"
                className="flex items-center space-x-2"
              >
                {subjectStudiesHandler.isSaving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{subjectStudiesHandler.isSaving ? '저장 중...' : '저장'}</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">학습내용(교재명)</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">학습량(쪽/시/회)</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">학습시간</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">하루목표</TableHead>
                  <TableHead className="text-center font-semibold min-w-[130px]">학습 날짜</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjectStudiesHandler.data
                  .sort((a, b) => {
                    // 날짜가 없는 경우 맨 뒤로
                    if (!a.studyDate && !b.studyDate) return 0;
                    if (!a.studyDate) return 1;
                    if (!b.studyDate) return -1;

                    // 날짜 비교 (낮은 날짜부터 높은 순서로)
                    return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                  })
                  .map((row) => (
                  <TableRow key={row.id} className="hover:bg-gray-50">
                    {/* 과목 */}
                    <TableCell>
                      {isEditMode ? (
                        <div className="space-y-2">
                          <Select
                            value={row.isCustomSubject ? '기타' : row.subject}
                            onValueChange={(value) => {
                              if (value === '기타') {
                                subjectStudiesHandler.updateItem(row.id, { isCustomSubject: true, subject: '' });
                              } else {
                                subjectStudiesHandler.updateItem(row.id, { isCustomSubject: false, subject: value });
                              }
                            }}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="과목 선택" />
                            </SelectTrigger>
                            <SelectContent>
                              {strategicSubjects.map((subjectName) => (
                                <SelectItem key={subjectName} value={subjectName}>
                                  {subjectName}
                                </SelectItem>
                              ))}
                              <SelectItem value="기타">기타 (직접 입력)</SelectItem>
                            </SelectContent>
                          </Select>
                          {row.isCustomSubject && (
                            <Input
                              value={row.subject}
                              onChange={(e) => subjectStudiesHandler.updateItem(row.id, { subject: e.target.value })}
                              placeholder="과목명 입력"
                              className="h-9"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="text-center text-sm font-medium">
                          {row.subject || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 학습내용(교재명) */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.studyContent}
                          onChange={(e) => subjectStudiesHandler.updateItem(row.id, { studyContent: e.target.value })}
                          placeholder="교재명"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.studyContent || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 학습량(쪽/시/회) */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.studyAmount}
                          onChange={(e) => subjectStudiesHandler.updateItem(row.id, { studyAmount: e.target.value })}
                          placeholder="예: 50쪽"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.studyAmount || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 학습시간 */}
                    <TableCell>
                      {isEditMode ? (
                        <SimpleTimeSelector
                          startTime={row.studyStartTime ?? null}
                          endTime={row.studyEndTime ?? null}
                          onStartTimeChange={(time) => {
                            subjectStudiesHandler.updateItem(row.id, { studyStartTime: time });
                          }}
                          onEndTimeChange={(time) => {
                            subjectStudiesHandler.updateItem(row.id, { studyEndTime: time });
                          }}
                          className="justify-center"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.studyStartTime !== null && row.studyEndTime !== null
                            ? `${formatMinutesToTimeString(row.studyStartTime)} - ${formatMinutesToTimeString(row.studyEndTime)}`
                            : '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 하루목표 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.dailyGoal}
                          onChange={(e) => subjectStudiesHandler.updateItem(row.id, { dailyGoal: e.target.value })}
                          placeholder="목표"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.dailyGoal || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 학습 날짜 */}
                    <TableCell>
                      {isEditMode ? (
                        <DatePicker
                          value={row.studyDate}
                          onChange={(value) => subjectStudiesHandler.updateItem(row.id, { studyDate: value })}
                          placeholder="날짜 선택"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.studyDate || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => subjectStudiesHandler.deleteItem(row.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={subjectStudiesHandler.data.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block md:hidden space-y-3 sm:space-y-4">
            {subjectStudiesHandler.data.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {isEditMode ? '과목 추가 버튼을 클릭하여 과목을 추가하세요.' : '등록된 과목이 없습니다.'}
              </div>
            ) : (
              subjectStudiesHandler.data
                .sort((a, b) => {
                  if (!a.studyDate && !b.studyDate) return 0;
                  if (!a.studyDate) return 1;
                  if (!b.studyDate) return -1;
                  return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                })
                .map((row) => (
                  <div key={row.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
                    {/* 과목 */}
                    <div>
                      <Label className="text-xs text-gray-600 mb-1">과목</Label>
                      {isEditMode ? (
                        <div className="space-y-2">
                          <Select
                            value={row.isCustomSubject ? '기타' : row.subject}
                            onValueChange={(value) => {
                              if (value === '기타') {
                                subjectStudiesHandler.updateItem(row.id, { isCustomSubject: true, subject: '' });
                              } else {
                                subjectStudiesHandler.updateItem(row.id, { isCustomSubject: false, subject: value });
                              }
                            }}
                          >
                            <SelectTrigger className="text-sm">
                              <SelectValue placeholder="과목 선택" />
                            </SelectTrigger>
                            <SelectContent>
                              {strategicSubjects.map((subjectName) => (
                                <SelectItem key={subjectName} value={subjectName}>
                                  {subjectName}
                                </SelectItem>
                              ))}
                              <SelectItem value="기타">기타 (직접 입력)</SelectItem>
                            </SelectContent>
                          </Select>
                          {row.isCustomSubject && (
                            <Input
                              value={row.subject}
                              onChange={(e) => subjectStudiesHandler.updateItem(row.id, { subject: e.target.value })}
                              placeholder="과목명 입력"
                              className="text-sm"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-900">{row.subject || '-'}</div>
                      )}
                    </div>

                    {/* 학습내용(교재명) */}
                    <div>
                      <Label className="text-xs text-gray-600 mb-1">학습내용(교재명)</Label>
                      {isEditMode ? (
                        <Input
                          value={row.studyContent}
                          onChange={(e) => subjectStudiesHandler.updateItem(row.id, { studyContent: e.target.value })}
                          placeholder="교재명"
                          className="text-sm"
                        />
                      ) : (
                        <div className="text-sm text-gray-900">{row.studyContent || '-'}</div>
                      )}
                    </div>

                    {/* 학습량(쪽/시/회) */}
                    <div>
                      <Label className="text-xs text-gray-600 mb-1">학습량(쪽/시/회)</Label>
                      {isEditMode ? (
                        <Input
                          value={row.studyAmount}
                          onChange={(e) => subjectStudiesHandler.updateItem(row.id, { studyAmount: e.target.value })}
                          placeholder="예: 50쪽"
                          className="text-sm"
                        />
                      ) : (
                        <div className="text-sm text-gray-900">{row.studyAmount || '-'}</div>
                      )}
                    </div>

                    {/* 학습시간 */}
                    <div>
                      <Label className="text-xs text-gray-600 mb-1">학습시간</Label>
                      {isEditMode ? (
                        <SimpleTimeSelector
                          startTime={row.studyStartTime ?? null}
                          endTime={row.studyEndTime ?? null}
                          onStartTimeChange={(time) => {
                            subjectStudiesHandler.updateItem(row.id, { studyStartTime: time });
                          }}
                          onEndTimeChange={(time) => {
                            subjectStudiesHandler.updateItem(row.id, { studyEndTime: time });
                          }}
                        />
                      ) : (
                        <div className="text-sm text-gray-900">
                          {row.studyStartTime !== null && row.studyEndTime !== null
                            ? `${formatMinutesToTimeString(row.studyStartTime)} - ${formatMinutesToTimeString(row.studyEndTime)}`
                            : '-'}
                        </div>
                      )}
                    </div>

                    {/* 하루목표 */}
                    <div>
                      <Label className="text-xs text-gray-600 mb-1">하루목표</Label>
                      {isEditMode ? (
                        <Input
                          value={row.dailyGoal}
                          onChange={(e) => subjectStudiesHandler.updateItem(row.id, { dailyGoal: e.target.value })}
                          placeholder="목표"
                          className="text-sm"
                        />
                      ) : (
                        <div className="text-sm text-gray-900">{row.dailyGoal || '-'}</div>
                      )}
                    </div>

                    {/* 학습 날짜 */}
                    <div>
                      <Label className="text-xs text-gray-600 mb-1">학습 날짜</Label>
                      {isEditMode ? (
                        <DatePicker
                          value={row.studyDate}
                          onChange={(value) => subjectStudiesHandler.updateItem(row.id, { studyDate: value })}
                          placeholder="날짜 선택"
                        />
                      ) : (
                        <div className="text-sm text-gray-900">{row.studyDate || '-'}</div>
                      )}
                    </div>

                    {/* 삭제 버튼 (편집 모드에서만 표시) */}
                    {isEditMode && (
                      <div className="pt-1.5 sm:pt-2 border-t border-border">
                        <Button
                          onClick={() => subjectStudiesHandler.deleteItem(row.id)}
                          variant="secondary"
                          size="sm"
                          className="w-full"
                          disabled={subjectStudiesHandler.data.length <= 1}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          삭제
                        </Button>
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* 그밖에 공부 외의 계획과 메타인지 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-1.5 md:p-2 rounded-lg bg-orange-500 text-white">
                <Calendar className="h-4 w-4 md:h-5 md:w-5" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold">그밖에 공부 외의 계획과 메타인지</h3>
                <p className="text-xs md:text-sm text-gray-500 font-normal">학습 외 계획과 메타인지 전략을 수립해주세요</p>
              </div>
            </CardTitle>
            {isEditMode && (
              <div className="hidden md:flex items-center space-x-2">
                <Button
                  onClick={() => studyPlansHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>계획 추가</span>
                </Button>
                <Button
                  onClick={handleSaveStudyPlans}
                  disabled={studyPlansHandler.isSaving}
                  variant="default"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {studyPlansHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{studyPlansHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 모바일 전용 버튼 */}
          {isEditMode && (
            <div className="flex md:hidden justify-start gap-2 mb-4">
              <Button
                onClick={() => studyPlansHandler.addItem()}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>계획 추가</span>
              </Button>
              <Button
                onClick={handleSaveStudyPlans}
                disabled={studyPlansHandler.isSaving}
                variant="default"
                size="sm"
                className="flex items-center space-x-2"
              >
                {studyPlansHandler.isSaving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{studyPlansHandler.isSaving ? '저장 중...' : '저장'}</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">계획</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">예상시기</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">중점 사항</TableHead>
                  <TableHead className="text-center font-semibold min-w-[130px]">달성 전략</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">내가 버려야 할 것들</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {studyPlansHandler.data.map((row) => (
                  <TableRow key={row.id} className="hover:bg-gray-50">
                    {/* 계획 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.plan}
                          onChange={(e) => studyPlansHandler.updateItem(row.id, { plan: e.target.value })}
                          placeholder="계획"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.plan || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 예상시기 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.expectedTime}
                          onChange={(e) => studyPlansHandler.updateItem(row.id, { expectedTime: e.target.value })}
                          placeholder="예상시기"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.expectedTime || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 중점 사항 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.focusItems}
                          onChange={(e) => studyPlansHandler.updateItem(row.id, { focusItems: e.target.value })}
                          placeholder="중점 사항"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.focusItems || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 달성 전략 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.achievementStrategy}
                          onChange={(e) => studyPlansHandler.updateItem(row.id, { achievementStrategy: e.target.value })}
                          placeholder="달성 전략"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.achievementStrategy || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 내가 버려야 할 것들 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.thingsToGiveUp}
                          onChange={(e) => studyPlansHandler.updateItem(row.id, { thingsToGiveUp: e.target.value })}
                          placeholder="버려야 할 것들"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.thingsToGiveUp || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => studyPlansHandler.deleteItem(row.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={studyPlansHandler.data.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block md:hidden space-y-3 sm:space-y-4">
            {studyPlansHandler.data.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {isEditMode ? '계획 추가 버튼을 클릭하여 계획을 추가하세요.' : '등록된 계획이 없습니다.'}
              </div>
            ) : (
              studyPlansHandler.data.map((row) => (
                <div key={row.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
                  {/* 계획 */}
                  <div>
                    <Label className="text-xs text-gray-600 mb-1">계획</Label>
                    {isEditMode ? (
                      <Input
                        value={row.plan}
                        onChange={(e) => studyPlansHandler.updateItem(row.id, { plan: e.target.value })}
                        placeholder="계획"
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-gray-900">{row.plan || '-'}</div>
                    )}
                  </div>

                  {/* 예상시기 */}
                  <div>
                    <Label className="text-xs text-gray-600 mb-1">예상시기</Label>
                    {isEditMode ? (
                      <Input
                        value={row.expectedTime}
                        onChange={(e) => studyPlansHandler.updateItem(row.id, { expectedTime: e.target.value })}
                        placeholder="예상시기"
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-gray-900">{row.expectedTime || '-'}</div>
                    )}
                  </div>

                  {/* 중점 사항 */}
                  <div>
                    <Label className="text-xs text-gray-600 mb-1">중점 사항</Label>
                    {isEditMode ? (
                      <Input
                        value={row.focusItems}
                        onChange={(e) => studyPlansHandler.updateItem(row.id, { focusItems: e.target.value })}
                        placeholder="중점 사항"
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-gray-900">{row.focusItems || '-'}</div>
                    )}
                  </div>

                  {/* 달성 전략 */}
                  <div>
                    <Label className="text-xs text-gray-600 mb-1">달성 전략</Label>
                    {isEditMode ? (
                      <Input
                        value={row.achievementStrategy}
                        onChange={(e) => studyPlansHandler.updateItem(row.id, { achievementStrategy: e.target.value })}
                        placeholder="달성 전략"
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-gray-900">{row.achievementStrategy || '-'}</div>
                    )}
                  </div>

                  {/* 내가 버려야 할 것들 */}
                  <div>
                    <Label className="text-xs text-gray-600 mb-1">내가 버려야 할 것들</Label>
                    {isEditMode ? (
                      <Input
                        value={row.thingsToGiveUp}
                        onChange={(e) => studyPlansHandler.updateItem(row.id, { thingsToGiveUp: e.target.value })}
                        placeholder="버려야 할 것들"
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-gray-900">{row.thingsToGiveUp || '-'}</div>
                    )}
                  </div>

                  {/* 삭제 버튼 (편집 모드에서만 표시) */}
                  {isEditMode && (
                    <div className="pt-1.5 sm:pt-2 border-t border-border">
                      <Button
                        onClick={() => studyPlansHandler.deleteItem(row.id)}
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        disabled={studyPlansHandler.data.length <= 1}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        삭제
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
