'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Target,
  BookOpen,
  Plus,
  Trash2,
  Save
} from 'lucide-react';
import { toast } from 'sonner';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import {
  strategicSubjectApi,
  createDefaultStrategicSubject,
  validateStrategicSubjects,
  type StrategicSubject
} from '@/lib/api/strategic-subjects';
import {
  strategicSubjectPlanApi,
  createDefaultStrategicSubjectPlan,
  validateStrategicSubjectPlans,
  type StrategicSubjectPlan
} from '@/lib/api/strategic-subject-plans';
import {
  otherSubjectApi,
  createDefaultOtherSubject,
  validateOtherSubjects,
  type OtherSubject
} from '@/lib/api/other-subjects';
import {
  examScopeApi,
  createDefaultExamScope,
  validateExamScopes,
  type ExamScope
} from '@/lib/api/exam-scopes';
import {
  strategicSubjectSelectionApi,
  type StrategicSubjectSelection
} from '@/lib/api/strategic-subject-selections';

// 교육 단계별 등급 옵션
const GRADE_OPTIONS = {
  'middle-high': ['1', '2', '3', '4', '5', '6', '7', '8', '9'], // 중/고등학생 (9등급제)
  'university': ['A', 'B', 'C', 'D', 'F'] // 대학생 (학점제)
};

// 교육 단계 옵션
const EDUCATION_LEVELS = [
  { value: 'middle-high', label: '중/고등학생' },
  { value: 'university', label: '대학생' }
] as const;

type EducationLevel = 'middle-high' | 'university';

// 순위 옵션
const RANK_OPTIONS = [
  { value: 1, label: '1순위' },
  { value: 2, label: '2순위' }
] as const;

// 전략 과목 유형 옵션
const SUBJECT_TYPE_OPTIONS = [
  { value: '전략과목1', label: '전략과목 1', color: 'bg-primary-100 text-primary-700' },
  { value: '전략과목2', label: '전략과목 2', color: 'bg-primary-100 text-primary-700' },
  { value: '취약과목1', label: '취약과목 1', color: 'bg-red-100 text-red-700' },
  { value: '취약과목2', label: '취약과목 2', color: 'bg-red-100 text-red-700' },
  { value: '주요과목1', label: '주요과목 1', color: 'bg-green-100 text-green-700' },
  { value: '주요과목2', label: '주요과목 2', color: 'bg-green-100 text-green-700' }
] as const;

interface EmbeddedStrategicSubjectSelectionProps {
  isEditMode: boolean;
  onDataChange: (data: any) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function EmbeddedStrategicSubjectSelection({
  isEditMode,
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: EmbeddedStrategicSubjectSelectionProps) {

  // 기본 정보 상태
  const [basicInfo, setBasicInfo] = useState<StrategicSubjectSelection | null>(null);
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('middle-high');
  const [isLoadingBasicInfo, setIsLoadingBasicInfo] = useState(true);

  // 4개의 배치 핸들러
  const strategicSubjectsHandler = useBatchDataHandler<StrategicSubject>({
    apiEndpoint: '/api/time-management/strategic-subjects/batch',
    sessionId,
    defaultItem: createDefaultStrategicSubject,
    modelName: 'StrategicSubject',
    validate: validateStrategicSubjects,
    loadData: strategicSubjectApi.getAll
  });

  const strategicPlansHandler = useBatchDataHandler<StrategicSubjectPlan>({
    apiEndpoint: '/api/time-management/strategic-subject-plans/batch',
    sessionId,
    defaultItem: createDefaultStrategicSubjectPlan,
    modelName: 'StrategicSubjectPlan',
    validate: validateStrategicSubjectPlans,
    loadData: strategicSubjectPlanApi.getAll
  });

  const otherSubjectsHandler = useBatchDataHandler<OtherSubject>({
    apiEndpoint: '/api/time-management/other-subjects/batch',
    sessionId,
    defaultItem: createDefaultOtherSubject,
    modelName: 'OtherSubject',
    validate: validateOtherSubjects,
    loadData: otherSubjectApi.getAll
  });

  const examScopesHandler = useBatchDataHandler<ExamScope>({
    apiEndpoint: '/api/time-management/exam-scopes/batch',
    sessionId,
    defaultItem: createDefaultExamScope,
    modelName: 'ExamScope',
    validate: validateExamScopes,
    loadData: examScopeApi.getAll
  });

  // 기본 정보 로드
  useEffect(() => {
    const loadBasicInfo = async () => {
      try {
        setIsLoadingBasicInfo(true);
        const info = await strategicSubjectSelectionApi.get(sessionId);
        if (info) {
          setBasicInfo(info);
          setEducationLevel(info.educationStage as EducationLevel);
        }
      } catch (error) {
        console.error('기본 정보 로드 실패:', error);
      } finally {
        setIsLoadingBasicInfo(false);
      }
    };

    loadBasicInfo();
  }, [sessionId]);

  // 기본 정보 저장
  const saveBasicInfo = useCallback(async () => {
    try {
      const data = {
        sessionId,
        gradeLevel: basicInfo?.gradeLevel || 1,
        semester: basicInfo?.semester || 1,
        examType: basicInfo?.examType || '중간고사',
        educationStage: educationLevel,
        ratingSystem: educationLevel === 'middle-high' ? '9등급제' : '학점제'
      };

      const saved = await strategicSubjectSelectionApi.createOrUpdate(data);
      setBasicInfo(saved);
      toast.success('기본 정보가 저장되었습니다.');
    } catch (error) {
      console.error('기본 정보 저장 실패:', error);
      toast.error('기본 정보 저장에 실패했습니다.');
    }
  }, [sessionId, basicInfo, educationLevel]);

  // 통합 handler 생성 (4개의 sub-handler + basicInfo를 통합)
  const unifiedHandler = useMemo(() => ({
    checkSaveStatus: async () => {
      const strategicValidation = await strategicSubjectsHandler.checkSaveStatus();
      const plansValidation = await strategicPlansHandler.checkSaveStatus();
      const otherValidation = await otherSubjectsHandler.checkSaveStatus();
      const examValidation = await examScopesHandler.checkSaveStatus();

      const missingItems: string[] = [];

      // 전략과목은 필수
      if (!strategicValidation.hasData) missingItems.push('전략과목을 추가해주세요');
      if (!plansValidation.hasData) missingItems.push('전략과목 계획을 추가해주세요');
      // 기타과목과 시험범위는 선택사항

      missingItems.push(...strategicValidation.missingItems);
      missingItems.push(...plansValidation.missingItems);
      missingItems.push(...otherValidation.missingItems);
      missingItems.push(...examValidation.missingItems);

      const hasData = strategicValidation.hasData || plansValidation.hasData || otherValidation.hasData || examValidation.hasData;
      const isValid = strategicValidation.isValid && plansValidation.isValid && otherValidation.isValid && examValidation.isValid;

      return {
        hasData,
        isValid,
        missingItems
      };
    },
    hasUnsavedChanges:
      strategicSubjectsHandler.hasUnsavedChanges ||
      strategicPlansHandler.hasUnsavedChanges ||
      otherSubjectsHandler.hasUnsavedChanges ||
      examScopesHandler.hasUnsavedChanges,
    saveAll: async () => {
      try {
        // 기본 정보 먼저 저장
        await saveBasicInfo();

        // 4개의 배치 저장 병렬 실행
        const results = await Promise.all([
          strategicSubjectsHandler.saveAll(),
          strategicPlansHandler.saveAll(),
          otherSubjectsHandler.saveAll(),
          examScopesHandler.saveAll()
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
  }), [saveBasicInfo, strategicSubjectsHandler, strategicPlansHandler, otherSubjectsHandler, examScopesHandler]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  // 개별 섹션 저장 함수들
  const handleSaveCurrentGrades = useCallback(async () => {
    try {
      await saveBasicInfo();
      await strategicSubjectsHandler.saveAll();
      toast.success('현재 내신 성적이 저장되었습니다.');
    } catch (error) {
      console.error('현재 내신 성적 저장 실패:', error);
      toast.error('현재 내신 성적 저장에 실패했습니다.');
    }
  }, [saveBasicInfo, strategicSubjectsHandler]);

  const handleSaveStrategicPlans = useCallback(async () => {
    try {
      await strategicPlansHandler.saveAll();
      toast.success('전략과목이 저장되었습니다.');
    } catch (error) {
      console.error('전략과목 저장 실패:', error);
      toast.error('전략과목 저장에 실패했습니다.');
    }
  }, [strategicPlansHandler]);

  const handleSaveOtherSubjects = useCallback(async () => {
    try {
      await otherSubjectsHandler.saveAll();
      toast.success('기타 과목이 저장되었습니다.');
    } catch (error) {
      console.error('기타 과목 저장 실패:', error);
      toast.error('기타 과목 저장에 실패했습니다.');
    }
  }, [otherSubjectsHandler]);

  const handleSaveExamScopes = useCallback(async () => {
    try {
      await examScopesHandler.saveAll();
      toast.success('예상 시험 범위가 저장되었습니다.');
    } catch (error) {
      console.error('예상 시험 범위 저장 실패:', error);
      toast.error('예상 시험 범위 저장에 실패했습니다.');
    }
  }, [examScopesHandler]);

  // 교육 단계 변경 시 모든 등급 초기화
  const handleEducationLevelChange = useCallback((level: EducationLevel) => {
    if (level === educationLevel) return; // 같은 값이면 아무것도 하지 않음

    setEducationLevel(level);

    // 배치 업데이트: 각 핸들러에서 setTimeout을 사용하여 다음 렌더 사이클에 실행
    // 이렇게 하면 여러 업데이트가 한 번에 처리되어 무한 루프를 방지
    setTimeout(() => {
      // 현재 내신 성적의 모든 등급 초기화
      strategicSubjectsHandler.data.forEach(subject => {
        if (subject.gradeLevel) {
          strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: '' });
        }
      });

      // 전략과목의 모든 등급 초기화
      strategicPlansHandler.data.forEach(plan => {
        if (plan.gradeTarget) {
          strategicPlansHandler.updateItem(plan.id, { gradeTarget: '' });
        }
      });

      // 기타 과목의 모든 등급 초기화
      otherSubjectsHandler.data.forEach(subject => {
        if (subject.gradeLevel) {
          otherSubjectsHandler.updateItem(subject.id, { gradeLevel: '' });
        }
      });
    }, 0);
  }, [educationLevel, strategicSubjectsHandler, strategicPlansHandler, otherSubjectsHandler]);

  // 전체 저장 상태 - 현재 사용하지 않음 (개별 섹션별 저장 버튼만 사용)
  // const isSaving = strategicSubjectsHandler.isSaving || strategicPlansHandler.isSaving ||
  //                  otherSubjectsHandler.isSaving || examScopesHandler.isSaving;

  if (isLoadingBasicInfo || strategicSubjectsHandler.isLoading || strategicPlansHandler.isLoading ||
      otherSubjectsHandler.isLoading || examScopesHandler.isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        <span className="ml-3 text-gray-600">데이터를 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 현재 내신 성적 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary-600 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">현재 내신 성적</h3>
                <p className="text-sm text-gray-500 font-normal">과목별 성적을 입력해주세요</p>
              </div>
            </CardTitle>
            <div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}

              {isEditMode && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={() => strategicSubjectsHandler.addItem()}
                    variant="outline"
                    size="sm"
                    className="flex items-center justify-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>과목 추가</span>
                  </Button>
                  <Button
                    onClick={handleSaveCurrentGrades}
                    disabled={strategicSubjectsHandler.isSaving}
                    variant="default"
                    size="sm"
                    className="flex items-center justify-center space-x-2"
                  >
                    {strategicSubjectsHandler.isSaving ? (
                      <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{strategicSubjectsHandler.isSaving ? '저장 중...' : '저장'}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* 학년/학기/교육단계 */}
          {isEditMode && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
              <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:flex-wrap sm:gap-3">
                <div className="flex flex-col space-y-1">
                  <label className="text-xs font-medium text-gray-700">학년</label>
                  <Select
                    value={basicInfo?.gradeLevel?.toString() || '1'}
                    onValueChange={(value) => {
                      const gradeLevel = parseInt(value);
                      setBasicInfo(prev => prev ? { ...prev, gradeLevel } : {
                        id: '',
                        userId: '',
                        sessionId,
                        gradeLevel,
                        semester: 1,
                        examType: '중간고사',
                        educationStage: educationLevel,
                        ratingSystem: educationLevel === 'middle-high' ? '9등급제' : '학점제',
                        createdAt: new Date(),
                        updatedAt: new Date()
                      });
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-24 h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1학년</SelectItem>
                      <SelectItem value="2">2학년</SelectItem>
                      <SelectItem value="3">3학년</SelectItem>
                      {educationLevel === 'university' && (
                        <SelectItem value="4">4학년</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col space-y-1">
                  <label className="text-xs font-medium text-gray-700">학기</label>
                  <Select
                    value={basicInfo?.semester?.toString() || '1'}
                    onValueChange={(value) => {
                      const semester = parseInt(value);
                      setBasicInfo(prev => prev ? { ...prev, semester } : {
                        id: '',
                        userId: '',
                        sessionId,
                        gradeLevel: 1,
                        semester,
                        examType: '중간고사',
                        educationStage: educationLevel,
                        ratingSystem: educationLevel === 'middle-high' ? '9등급제' : '학점제',
                        createdAt: new Date(),
                        updatedAt: new Date()
                      });
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-24 h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1학기</SelectItem>
                      <SelectItem value="2">2학기</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col space-y-1">
                  <label className="text-xs font-medium text-gray-700">교육단계</label>
                  <Select
                    value={educationLevel}
                    onValueChange={(value: EducationLevel) => handleEducationLevelChange(value)}
                  >
                    <SelectTrigger className="w-full sm:w-40 h-9">
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {EDUCATION_LEVELS.map((level) => (
                        <SelectItem key={level.value} value={level.value}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          <div className="mb-4 p-3 bg-primary-50 rounded-lg border border-primary-200">
            <div className="text-sm text-primary-800">
              <strong>선택된 등급 체계:</strong>
              <div className="mt-1 flex flex-wrap gap-1">
                {GRADE_OPTIONS[educationLevel].map((grade, index) => (
                  <span key={grade} className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-xs font-medium">
                    {grade}
                    {educationLevel === 'middle-high' && index === 0 && ' (최상위)'}
                    {educationLevel === 'middle-high' && index === GRADE_OPTIONS[educationLevel].length - 1 && ' (최하위)'}
                    {educationLevel === 'university' && grade === 'A' && ' (최상)'}
                    {educationLevel === 'university' && grade === 'F' && ' (낙제)'}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow className="bg-white">
                  <TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">점수</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {strategicSubjectsHandler.data.map((subject) => (
                  <TableRow key={subject.id} className="hover:bg-gray-50">
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={subject.subjectName}
                          onChange={(e) => strategicSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
                          placeholder="과목명"
                          className="h-8 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{subject.subjectName || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          type="number"
                          value={subject.score ?? ''}
                          onChange={(e) => strategicSubjectsHandler.updateItem(subject.id, {
                            score: e.target.value ? parseInt(e.target.value) : null
                          })}
                          placeholder="점수"
                          className="text-center h-8"
                        />
                      ) : (
                        <div className="text-center text-sm">{subject.score ?? '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <div className="flex flex-wrap gap-1 justify-center">
                          {GRADE_OPTIONS[educationLevel].map((grade) => (
                            <Button
                              key={grade}
                              onClick={() => strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: grade })}
                              variant={subject.gradeLevel === grade ? "default" : "outline"}
                              size="sm"
                              className="w-8 h-8 p-0 text-xs"
                            >
                              {grade}
                            </Button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-sm font-medium">{subject.gradeLevel || '-'}</div>
                      )}
                    </TableCell>

                    {isEditMode && (
                      <TableCell>
                        <div className="flex justify-center">
                          <Button
                            onClick={() => strategicSubjectsHandler.deleteItem(subject.id)}
                            variant="secondary"
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block md:hidden space-y-3">
            {strategicSubjectsHandler.data.map((subject) => (
              <div key={subject.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
                {/* 과목명 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목</div>
                  {isEditMode ? (
                    <Input
                      value={subject.subjectName}
                      onChange={(e) => strategicSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
                      placeholder="과목명"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm font-medium">{subject.subjectName || '-'}</div>
                  )}
                </div>

                {/* 점수 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">점수</div>
                  {isEditMode ? (
                    <Input
                      type="number"
                      value={subject.score ?? ''}
                      onChange={(e) => strategicSubjectsHandler.updateItem(subject.id, {
                        score: e.target.value ? parseInt(e.target.value) : null
                      })}
                      placeholder="점수"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm">{subject.score ?? '-'}</div>
                  )}
                </div>

                {/* 등급 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">등급</div>
                  {isEditMode ? (
                    <div className="flex flex-wrap gap-1">
                      {GRADE_OPTIONS[educationLevel].map((grade) => (
                        <Button
                          key={grade}
                          onClick={() => strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: grade })}
                          variant={subject.gradeLevel === grade ? "default" : "outline"}
                          size="sm"
                          className="w-8 h-8 p-0 text-xs"
                        >
                          {grade}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm font-medium">{subject.gradeLevel || '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-2 border-t border-gray-200">
                    <Button
                      onClick={() => strategicSubjectsHandler.deleteItem(subject.id)}
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 전략과목 선정하기 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-500 text-white">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">전략과목 선정하기</h3>
                <p className="text-sm text-gray-500 font-normal">우선순위별로 전략과목을 선정해주세요</p>
              </div>
            </CardTitle>
            {isEditMode && (
              <div className="flex items-center space-x-2 w-full md:w-auto">
                <Button
                  onClick={() => strategicPlansHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
                <Button
                  onClick={handleSaveStrategicPlans}
                  disabled={strategicPlansHandler.isSaving}
                  variant="default"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {strategicPlansHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{strategicPlansHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">순위</TableHead>
                  <TableHead className="text-center font-semibold min-w-[130px]">전략 과목</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">과목명</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">목표점수</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">등급 목표</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">활용자료</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">활용지원</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {strategicPlansHandler.data.map((plan) => (
                  <TableRow key={plan.id} className="hover:bg-gray-50">
                    <TableCell>
                      {isEditMode ? (
                        <Select
                          value={plan.rankOrder.toString()}
                          onValueChange={(value) => strategicPlansHandler.updateItem(plan.id, { rankOrder: parseInt(value) })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {RANK_OPTIONS.map((rank) => (
                              <SelectItem key={rank.value} value={rank.value.toString()}>
                                {rank.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="text-center text-sm font-medium">{plan.rankOrder}순위</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Select
                          value={plan.strategicSubject}
                          onValueChange={(value) => strategicPlansHandler.updateItem(plan.id, { strategicSubject: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SUBJECT_TYPE_OPTIONS.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                <span className={`px-2 py-1 rounded text-xs ${type.color}`}>
                                  {type.label}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="text-center">
                          {(() => {
                            const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === plan.strategicSubject);
                            return (
                              <span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
                                {type?.label || plan.strategicSubject}
                              </span>
                            );
                          })()}
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={plan.subjectName}
                          onChange={(e) => strategicPlansHandler.updateItem(plan.id, { subjectName: e.target.value })}
                          placeholder="과목명"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{plan.subjectName || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          type="number"
                          value={plan.targetScore ?? ''}
                          onChange={(e) => strategicPlansHandler.updateItem(plan.id, {
                            targetScore: e.target.value ? parseInt(e.target.value) : null
                          })}
                          placeholder="목표점수"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">{plan.targetScore ?? '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={plan.gradeTarget}
                          onChange={(e) => strategicPlansHandler.updateItem(plan.id, { gradeTarget: e.target.value })}
                          placeholder="등급 목표"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm font-medium">{plan.gradeTarget || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={plan.studyMaterials ?? ''}
                          onChange={(e) => strategicPlansHandler.updateItem(plan.id, { studyMaterials: e.target.value })}
                          placeholder="활용자료"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{plan.studyMaterials || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={plan.supportResources ?? ''}
                          onChange={(e) => strategicPlansHandler.updateItem(plan.id, { supportResources: e.target.value })}
                          placeholder="활용지원"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{plan.supportResources || '-'}</div>
                      )}
                    </TableCell>

                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => strategicPlansHandler.deleteItem(plan.id)}
                          variant="secondary"
                          size="sm"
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
          <div className="block md:hidden space-y-3">
            {strategicPlansHandler.data.map((plan) => (
              <div key={plan.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
                {/* 순위 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">순위</div>
                  {isEditMode ? (
                    <Select
                      value={plan.rankOrder.toString()}
                      onValueChange={(value) => strategicPlansHandler.updateItem(plan.id, { rankOrder: parseInt(value) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RANK_OPTIONS.map((rank) => (
                          <SelectItem key={rank.value} value={rank.value.toString()}>
                            {rank.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm font-medium">{plan.rankOrder}순위</div>
                  )}
                </div>

                {/* 전략 과목 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">전략 과목</div>
                  {isEditMode ? (
                    <Select
                      value={plan.strategicSubject}
                      onValueChange={(value) => strategicPlansHandler.updateItem(plan.id, { strategicSubject: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUBJECT_TYPE_OPTIONS.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <span className={`px-2 py-1 rounded text-xs ${type.color}`}>
                              {type.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div>
                      {(() => {
                        const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === plan.strategicSubject);
                        return (
                          <span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
                            {type?.label || plan.strategicSubject}
                          </span>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* 과목명 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목명</div>
                  {isEditMode ? (
                    <Input
                      value={plan.subjectName}
                      onChange={(e) => strategicPlansHandler.updateItem(plan.id, { subjectName: e.target.value })}
                      placeholder="과목명"
                      className="h-9"
                    />
                  ) : (
                    <div className="text-sm">{plan.subjectName || '-'}</div>
                  )}
                </div>

                {/* 목표점수 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">목표점수</div>
                  {isEditMode ? (
                    <Input
                      type="number"
                      value={plan.targetScore ?? ''}
                      onChange={(e) => strategicPlansHandler.updateItem(plan.id, {
                        targetScore: e.target.value ? parseInt(e.target.value) : null
                      })}
                      placeholder="목표점수"
                      className="h-9"
                    />
                  ) : (
                    <div className="text-sm">{plan.targetScore ?? '-'}</div>
                  )}
                </div>

                {/* 등급 목표 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">등급 목표</div>
                  {isEditMode ? (
                    <Input
                      value={plan.gradeTarget}
                      onChange={(e) => strategicPlansHandler.updateItem(plan.id, { gradeTarget: e.target.value })}
                      placeholder="등급 목표"
                      className="h-9"
                    />
                  ) : (
                    <div className="text-sm font-medium">{plan.gradeTarget || '-'}</div>
                  )}
                </div>

                {/* 활용자료 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">활용자료</div>
                  {isEditMode ? (
                    <Input
                      value={plan.studyMaterials ?? ''}
                      onChange={(e) => strategicPlansHandler.updateItem(plan.id, { studyMaterials: e.target.value })}
                      placeholder="활용자료"
                      className="h-9"
                    />
                  ) : (
                    <div className="text-sm">{plan.studyMaterials || '-'}</div>
                  )}
                </div>

                {/* 활용지원 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">활용지원</div>
                  {isEditMode ? (
                    <Input
                      value={plan.supportResources ?? ''}
                      onChange={(e) => strategicPlansHandler.updateItem(plan.id, { supportResources: e.target.value })}
                      placeholder="활용지원"
                      className="h-9"
                    />
                  ) : (
                    <div className="text-sm">{plan.supportResources || '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-2 border-t border-border">
                    <Button
                      onClick={() => strategicPlansHandler.deleteItem(plan.id)}
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 기타 과목 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-purple-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">기타 과목</h3>
                <p className="text-sm text-gray-500 font-normal">전략과목 외의 다른 과목들을 입력해주세요</p>
              </div>
            </CardTitle>
            {isEditMode && (
              <div className="flex items-center space-x-2 w-full md:w-auto">
                <Button
                  onClick={() => otherSubjectsHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
                <Button
                  onClick={handleSaveOtherSubjects}
                  disabled={otherSubjectsHandler.isSaving}
                  variant="default"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {otherSubjectsHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{otherSubjectsHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[120px]">과목명</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">점수</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">비고</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {otherSubjectsHandler.data.map((subject) => (
                  <TableRow key={subject.id} className="hover:bg-gray-50">
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={subject.subjectName}
                          onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
                          placeholder="과목명"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm font-medium">{subject.subjectName || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          type="number"
                          value={subject.score ?? ''}
                          onChange={(e) => otherSubjectsHandler.updateItem(subject.id, {
                            score: e.target.value ? parseInt(e.target.value) : null
                          })}
                          placeholder="점수"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">{subject.score ?? '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <div className="flex flex-wrap gap-1">
                          {GRADE_OPTIONS[educationLevel].map((grade) => (
                            <Button
                              key={grade}
                              onClick={() => otherSubjectsHandler.updateItem(subject.id, { gradeLevel: grade })}
                              variant={subject.gradeLevel === grade ? "default" : "outline"}
                              size="sm"
                              className="w-8 h-8 p-0 text-xs"
                            >
                              {grade}
                            </Button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-sm font-medium">{subject.gradeLevel || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={subject.notes ?? ''}
                          onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { notes: e.target.value })}
                          placeholder="비고"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{subject.notes || '-'}</div>
                      )}
                    </TableCell>

                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => otherSubjectsHandler.deleteItem(subject.id)}
                          variant="secondary"
                          size="sm"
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
          <div className="block md:hidden space-y-3">
            {otherSubjectsHandler.data.map((subject) => (
              <div key={subject.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
                {/* 과목명 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목명</div>
                  {isEditMode ? (
                    <Input
                      value={subject.subjectName}
                      onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
                      placeholder="과목명"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm font-medium">{subject.subjectName || '-'}</div>
                  )}
                </div>

                {/* 점수 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">점수</div>
                  {isEditMode ? (
                    <Input
                      type="number"
                      value={subject.score ?? ''}
                      onChange={(e) => otherSubjectsHandler.updateItem(subject.id, {
                        score: e.target.value ? parseInt(e.target.value) : null
                      })}
                      placeholder="점수"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm">{subject.score ?? '-'}</div>
                  )}
                </div>

                {/* 등급 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">등급</div>
                  {isEditMode ? (
                    <div className="flex flex-wrap gap-1">
                      {GRADE_OPTIONS[educationLevel].map((grade) => (
                        <Button
                          key={grade}
                          onClick={() => otherSubjectsHandler.updateItem(subject.id, { gradeLevel: grade })}
                          variant={subject.gradeLevel === grade ? "default" : "outline"}
                          size="sm"
                          className="w-8 h-8 p-0 text-xs"
                        >
                          {grade}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm font-medium">{subject.gradeLevel || '-'}</div>
                  )}
                </div>

                {/* 비고 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">비고</div>
                  {isEditMode ? (
                    <Input
                      value={subject.notes ?? ''}
                      onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { notes: e.target.value })}
                      placeholder="비고"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm">{subject.notes || '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-2 border-t border-gray-200">
                    <Button
                      onClick={() => otherSubjectsHandler.deleteItem(subject.id)}
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 예상 시험 범위 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-orange-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">예상 시험 범위</h3>
                <p className="text-sm text-gray-500 font-normal">과목별 예상 시험 범위를 입력해주세요</p>
              </div>
            </CardTitle>
            {isEditMode && (
              <div className="flex items-center space-x-2 w-full md:w-auto">
                <Button
                  onClick={() => examScopesHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
                <Button
                  onClick={handleSaveExamScopes}
                  disabled={examScopesHandler.isSaving}
                  variant="default"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {examScopesHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{examScopesHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[120px]">과목</TableHead>
                  <TableHead className="text-center font-semibold min-w-[200px]">예상 범위</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">개수(쪽)</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">활용자료</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {examScopesHandler.data.map((scope) => (
                  <TableRow key={scope.id} className="hover:bg-gray-50">
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={scope.subjectName}
                          onChange={(e) => examScopesHandler.updateItem(scope.id, { subjectName: e.target.value })}
                          placeholder="과목명"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm font-medium">{scope.subjectName || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={scope.expectedScope}
                          onChange={(e) => examScopesHandler.updateItem(scope.id, { expectedScope: e.target.value })}
                          placeholder="예: 1단원~3단원"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{scope.expectedScope || '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          type="number"
                          value={scope.pageCount ?? ''}
                          onChange={(e) => examScopesHandler.updateItem(scope.id, {
                            pageCount: e.target.value ? parseInt(e.target.value) : null
                          })}
                          placeholder="쪽 수"
                          className="text-center h-9"
                          min="0"
                        />
                      ) : (
                        <div className="text-center text-sm">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
                      )}
                    </TableCell>

                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={scope.studyMaterials ?? ''}
                          onChange={(e) => examScopesHandler.updateItem(scope.id, { studyMaterials: e.target.value })}
                          placeholder="교과서, 문제집 등"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">{scope.studyMaterials || '-'}</div>
                      )}
                    </TableCell>

                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => examScopesHandler.deleteItem(scope.id)}
                          variant="secondary"
                          size="sm"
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
          <div className="block md:hidden space-y-3">
            {examScopesHandler.data.map((scope) => (
              <div key={scope.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
                {/* 과목 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목</div>
                  {isEditMode ? (
                    <Input
                      value={scope.subjectName}
                      onChange={(e) => examScopesHandler.updateItem(scope.id, { subjectName: e.target.value })}
                      placeholder="과목명"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm font-medium">{scope.subjectName || '-'}</div>
                  )}
                </div>

                {/* 예상 범위 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">예상 범위</div>
                  {isEditMode ? (
                    <Input
                      value={scope.expectedScope}
                      onChange={(e) => examScopesHandler.updateItem(scope.id, { expectedScope: e.target.value })}
                      placeholder="예: 1단원~3단원"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm">{scope.expectedScope || '-'}</div>
                  )}
                </div>

                {/* 개수(쪽) */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">개수(쪽)</div>
                  {isEditMode ? (
                    <Input
                      type="number"
                      value={scope.pageCount ?? ''}
                      onChange={(e) => examScopesHandler.updateItem(scope.id, {
                        pageCount: e.target.value ? parseInt(e.target.value) : null
                      })}
                      placeholder="쪽 수"
                      className="h-8"
                      min="0"
                    />
                  ) : (
                    <div className="text-sm">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
                  )}
                </div>

                {/* 활용자료 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">활용자료</div>
                  {isEditMode ? (
                    <Input
                      value={scope.studyMaterials ?? ''}
                      onChange={(e) => examScopesHandler.updateItem(scope.id, { studyMaterials: e.target.value })}
                      placeholder="교과서, 문제집 등"
                      className="h-8"
                    />
                  ) : (
                    <div className="text-sm">{scope.studyMaterials || '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-2 border-t border-gray-200">
                    <Button
                      onClick={() => examScopesHandler.deleteItem(scope.id)}
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
