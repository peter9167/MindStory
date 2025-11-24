'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Edit,
  Eye,
  Plus,
  RotateCcw,
  Target
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAutoSave } from '@/hooks/useAutoSave';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import {
  strategicSubjectPlanApi,
  createDefaultStrategicSubjectPlan,
  validateStrategicSubjectPlans,
  type StrategicSubjectPlan
} from '@/lib/api/strategic-subject-plans';
import {
  examScopeApi,
  createDefaultExamScope as createDefaultExamScopeAPI,
  validateExamScopes,
  type ExamScope as ExamScopeAPI
} from '@/lib/api/exam-scopes';
import {
  strategicSubjectApi,
  createDefaultStrategicSubject,
  type StrategicSubject
} from '@/lib/api/strategic-subjects';
import {
  strategicSubjectSelectionApi,
  type StrategicSubjectSelection
} from '@/lib/api/strategic-subject-selections';
import { v4 as uuidv4 } from 'uuid';

// 테이블 컴포넌트 Import
import CurrentGradesTable, {
  type GradeRow,
  type SubjectScore,
  type EducationLevel
} from './tables/CurrentGradesTable';
import StrategicSubjectsTable, {
  type StrategicSubjectRow
} from './tables/StrategicSubjectsTable';
import ExamScopesTable, {
  type ExamScope
} from './tables/ExamScopesTable';

// 기본 과목 점수 생성 함수
const createDefaultSubjectScore = (): SubjectScore => ({
  id: uuidv4(),
  subject: '',
  score: '',
  grade: ''
});

// 기본 성적 행 생성 함수
const createDefaultGradeRow = (): GradeRow => ({
  id: uuidv4(),
  grade: '',
  semester: '',
  exam: '',
  subjectScores: [
    createDefaultSubjectScore(),
    createDefaultSubjectScore(),
    createDefaultSubjectScore()
  ]
});

// 기본 전략과목 행 생성 함수
const createDefaultStrategicSubjectRow = (): StrategicSubjectRow => ({
  id: uuidv4(),
  rank: '1순위',
  subjectType: '전략과목1',
  subjectName: '',
  targetScore: '',
  grade: '',
  resources: '',
  support: ''
});

// 기본 예상 시험 범위 생성 함수
const createDefaultExamScope = (): ExamScope => ({
  id: uuidv4(),
  subject: '',
  scope: '',
  count: '',
  resources: ''
});

// ===== 타입 매핑 함수 (UI ↔ API) =====

/** StrategicSubjectRow → StrategicSubjectPlan */
const rowToStrategicPlan = (row: StrategicSubjectRow, strategicSelectionId: string): StrategicSubjectPlan => {
  const rankToNumber: Record<string, number> = { '1순위': 1, '2순위': 2 };
  const targetScoreNum = row.targetScore.trim() ? parseFloat(row.targetScore) : null;

  return {
    id: row.id,
    strategicSelectionId,
    rankOrder: rankToNumber[row.rank] || 1,
    strategicSubject: row.subjectType || '',
    subjectName: row.subjectName || '',
    targetScore: isNaN(targetScoreNum!) ? null : targetScoreNum,
    gradeTarget: row.grade || '',
    studyMaterials: row.resources || null,
    supportResources: row.support || null,
    createdAt: new Date(),
    updatedAt: new Date()
  };
};

/** StrategicSubjectPlan → StrategicSubjectRow */
const planToRow = (plan: StrategicSubjectPlan): StrategicSubjectRow => {
  const numberToRank: Record<number, '1순위' | '2순위'> = { 1: '1순위', 2: '2순위' };
  const subjectTypeMap: Record<string, StrategicSubjectRow['subjectType']> = {
    '전략과목1': '전략과목1',
    '전략과목2': '전략과목2',
    '취약과목1': '취약과목1',
    '취약과목2': '취약과목2',
    '주요과목1': '주요과목1',
    '주요과목2': '주요과목2'
  };

  return {
    id: plan.id,
    rank: numberToRank[plan.rankOrder] || '1순위',
    subjectType: subjectTypeMap[plan.strategicSubject] || '전략과목1',
    subjectName: plan.subjectName || '',
    targetScore: plan.targetScore !== null ? String(plan.targetScore) : '',
    grade: plan.gradeTarget || '',
    resources: plan.studyMaterials || '',
    support: plan.supportResources || ''
  };
};

/** ExamScope (UI) → ExamScope (API) */
const uiExamToAPI = (uiExam: ExamScope, strategicSelectionId: string): ExamScopeAPI => {
  const countNum = typeof uiExam.count === 'number' ? uiExam.count : (uiExam.count ? parseInt(String(uiExam.count)) : null);

  return {
    id: uiExam.id,
    strategicSelectionId,
    subjectName: uiExam.subject || '',
    expectedScope: uiExam.scope || '',
    pageCount: isNaN(countNum!) ? null : countNum,
    studyMaterials: uiExam.resources || null,
    createdAt: new Date(),
    updatedAt: new Date()
  };
};

/** ExamScope (API) → ExamScope (UI) */
const apiExamToUI = (apiExam: ExamScopeAPI): ExamScope => ({
  id: apiExam.id,
  subject: apiExam.subjectName || '',
  scope: apiExam.expectedScope || '',
  count: apiExam.pageCount !== null ? apiExam.pageCount : '',
  resources: apiExam.studyMaterials || ''
});

/** GradeRow[] → StrategicSubject[] (현재 내신 성적) */
const gradeRowsToStrategicSubjects = (gradeRows: GradeRow[], sessionId: string): StrategicSubject[] => {
  const subjects: StrategicSubject[] = [];

  gradeRows.forEach(row => {
    row.subjectScores.forEach(score => {
      subjects.push({
        id: score.id,
        strategicSelectionId: sessionId,
        subjectName: score.subject || '',
        score: score.score || null,
        gradeLevel: score.grade || '',
        grade: row.grade || null,
        semester: row.semester || null,
        examType: row.exam || null,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });
  });

  return subjects;
};

/** StrategicSubject[] → GradeRow[] (역변환) */
const strategicSubjectsToGradeRows = (subjects: StrategicSubject[]): GradeRow[] => {
  // 학년-학기-시험별로 그룹화
  const groupMap = new Map<string, { grade: string; semester: string; exam: string; subjects: StrategicSubject[] }>();

  subjects.forEach(subject => {
    const key = `${subject.grade || ''}-${subject.semester || ''}-${subject.examType || ''}`;

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        grade: subject.grade || '',
        semester: subject.semester || '',
        exam: subject.examType || '',
        subjects: []
      });
    }

    groupMap.get(key)!.subjects.push(subject);
  });

  // GradeRow로 변환
  const gradeRows: GradeRow[] = [];
  groupMap.forEach((group, key) => {
    gradeRows.push({
      id: key === '--' ? uuidv4() : `grade-${key}`,
      grade: group.grade,
      semester: group.semester,
      exam: group.exam,
      subjectScores: group.subjects.map(s => ({
        id: s.id,
        subject: s.subjectName,
        score: s.score || '',
        grade: s.gradeLevel
      }))
    });
  });

  return gradeRows.length > 0 ? gradeRows : [createDefaultGradeRow()];
};

interface StrategicSubjectSelectionProps {
  sessionId?: string;
  hideHeader?: boolean;
  hideNavigation?: boolean;
  isEmbedded?: boolean;
}

export default function StrategicSubjectSelection({
  sessionId = 'default',
  hideHeader = false,
  hideNavigation = false,
  isEmbedded = false
}: StrategicSubjectSelectionProps) {
  const router = useRouter();

  // Edit/View 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 교육 단계 상태 (별도 관리)
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('middle-high');

  // StrategicSubjectSelection ID (Pre-creation to prevent race conditions)
  const [strategicSelectionId, setStrategicSelectionId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Pre-create StrategicSubjectSelection to avoid race conditions
  useEffect(() => {
    const ensureStrategicSelection = async () => {
      try {
        setIsInitializing(true);

        // 1. Try to load existing StrategicSubjectSelection
        const existing = await strategicSubjectSelectionApi.get(sessionId);

        if (existing && existing.id) {
          setStrategicSelectionId(existing.id);
          setOtherSubjects(existing.otherSubjectsText || '');
          setTotalScore(existing.totalScore || '');
        } else {
          // 2. Create new StrategicSubjectSelection with UUID
          const newId = uuidv4();
          await strategicSubjectSelectionApi.saveAll(sessionId, {
            gradeLevel: 1,
            semester: 1,
            examType: '',
            educationStage: '',
            ratingSystem: '',
            otherSubjectsText: null,
            totalScore: null
          });

          // Verify creation and get actual ID
          const created = await strategicSubjectSelectionApi.get(sessionId);
          if (created && created.id) {
            setStrategicSelectionId(created.id);
          }
        }
      } catch (error) {
        console.error('StrategicSubjectSelection 초기화 실패:', error);
        toast.error('전략과목 선정 초기화에 실패했습니다.');
      } finally {
        setIsInitializing(false);
      }
    };

    ensureStrategicSelection();
  }, [sessionId]);

  // 현재 내신 성적 Auto-save
  const gradeHandler = useAutoSave<StrategicSubject>({
    sessionId,
    parentId: strategicSelectionId,
    defaultItem: createDefaultStrategicSubject,
    validate: (items) => {
      const hasData = items.length > 0;
      const missingItems: string[] = [];

      items.forEach((item, index) => {
        if (!item.subjectName?.trim()) {
          missingItems.push(`${index + 1}번째 과목: 과목명이 필요합니다.`);
        }
      });

      return { hasData, isValid: missingItems.length === 0, missingItems };
    },
    loadData: useCallback(async (sid: string) => {
      if (!strategicSelectionId) return [];  // Wait until ID is ready
      return await strategicSubjectApi.getAll(sid, strategicSelectionId);
    }, [strategicSelectionId]),
    saveData: useCallback(async (sid: string, subjects: StrategicSubject[]) => {
      if (!strategicSelectionId) return;  // Wait until ID is ready
      await strategicSubjectApi.saveAll(sid, subjects, strategicSelectionId);
    }, [strategicSelectionId])
  });

  // StrategicSubject[] → GradeRow[] 변환 (UI 표시용)
  const currentGrades = useMemo(
    () => strategicSubjectsToGradeRows(gradeHandler.data),
    [gradeHandler.data]
  );

  // 전략과목 선정 Auto-save
  const strategicHandler = useAutoSave<StrategicSubjectRow>({
    sessionId,
    parentId: strategicSelectionId,
    defaultItem: createDefaultStrategicSubjectRow,
    validate: (items) => {
      const missingItems: string[] = [];
      items.forEach((item, index) => {
        if (!item.subjectName?.trim()) {
          missingItems.push(`${index + 1}번째 행: 과목이 필요합니다.`);
        }
      });
      return {
        hasData: items.length > 0,
        isValid: missingItems.length === 0,
        missingItems
      };
    },
    loadData: useCallback(async (sid: string) => {
      if (!strategicSelectionId) return [];  // Wait until ID is ready
      const plans = await strategicSubjectPlanApi.getAll(sid, strategicSelectionId);
      return plans.map(planToRow);
    }, [strategicSelectionId]),
    saveData: useCallback(async (sid: string, rows: StrategicSubjectRow[]) => {
      if (!strategicSelectionId) return;  // Wait until ID is ready
      const plans = rows.map(row => rowToStrategicPlan(row, sid));
      await strategicSubjectPlanApi.saveAll(sid, plans, strategicSelectionId);
    }, [strategicSelectionId])
  });

  // 예상 시험 범위 Auto-save
  const examHandler = useAutoSave<ExamScope>({
    sessionId,
    parentId: strategicSelectionId,
    defaultItem: createDefaultExamScope,
    validate: (items) => {
      const missingItems: string[] = [];
      items.forEach((item, index) => {
        if (!item.subject?.trim()) {
          missingItems.push(`${index + 1}번째 행: 과목이 필요합니다.`);
        }
      });
      return {
        hasData: items.length > 0,
        isValid: missingItems.length === 0,
        missingItems
      };
    },
    loadData: useCallback(async (sid: string) => {
      if (!strategicSelectionId) return [];  // Wait until ID is ready
      const exams = await examScopeApi.getAll(sid, strategicSelectionId);
      return exams.map(apiExamToUI);
    }, [strategicSelectionId]),
    saveData: useCallback(async (sid: string, uiExams: ExamScope[]) => {
      if (!strategicSelectionId) return;  // Wait until ID is ready
      const apiExams = uiExams.map(e => uiExamToAPI(e, sid));
      await examScopeApi.saveAll(sid, apiExams, strategicSelectionId);
    }, [strategicSelectionId])
  });

  // 기타 과목 및 점수 상태
  const [otherSubjects, setOtherSubjects] = useState('');
  const [totalScore, setTotalScore] = useState('');

  // Debounce timers for auto-save
  const otherSubjectsTimerRef = useRef<NodeJS.Timeout | null>(null);
  const totalScoreTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isSavingOtherFields, setIsSavingOtherFields] = useState(false);

  // Reload all handlers when strategicSelectionId is set
  useEffect(() => {
    if (strategicSelectionId) {
      gradeHandler.reload();
      strategicHandler.reload();
      examHandler.reload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strategicSelectionId]);

  // Debounced auto-save for otherSubjectsText and totalScore
  const saveOtherFields = useCallback(async (otherSubjectsText: string, totalScoreText: string) => {
    try {
      setIsSavingOtherFields(true);
      await strategicSubjectSelectionApi.saveAll(sessionId, {
        otherSubjectsText,
        totalScore: totalScoreText
      });
    } catch (error) {
      console.error('기타 과목/점수 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSavingOtherFields(false);
    }
  }, [sessionId]);

  /**
   * 기타 과목 변경 핸들러 (debounced auto-save)
   */
  const handleOtherSubjectsChange = useCallback((value: string) => {
    setOtherSubjects(value);

    // Clear existing timer
    if (otherSubjectsTimerRef.current) {
      clearTimeout(otherSubjectsTimerRef.current);
    }

    // Set new timer
    otherSubjectsTimerRef.current = setTimeout(() => {
      saveOtherFields(value, totalScore);
    }, 1000);
  }, [totalScore, saveOtherFields]);

  /**
   * 점수 변경 핸들러 (debounced auto-save)
   */
  const handleTotalScoreChange = useCallback((value: string) => {
    setTotalScore(value);

    // Clear existing timer
    if (totalScoreTimerRef.current) {
      clearTimeout(totalScoreTimerRef.current);
    }

    // Set new timer
    totalScoreTimerRef.current = setTimeout(() => {
      saveOtherFields(otherSubjects, value);
    }, 1000);
  }, [otherSubjects, saveOtherFields]);

  /**
   * 현재 내신 성적 행 업데이트 (GradeRow의 메타데이터)
   */
  const handleGradeRowUpdate = useCallback((rowId: string, field: keyof GradeRow, value: string) => {
    // 해당 row의 모든 과목에 메타데이터 업데이트
    const row = currentGrades.find(r => r.id === rowId);
    if (!row) return;

    const fieldMap: Record<string, keyof StrategicSubject> = {
      grade: 'grade',
      semester: 'semester',
      exam: 'examType'
    };

    const subjectField = fieldMap[field];
    if (subjectField) {
      row.subjectScores.forEach(score => {
        gradeHandler.updateItem(score.id, { [subjectField]: value });
      });
    }
  }, [currentGrades, gradeHandler]);

  /**
   * 과목 점수 업데이트
   */
  const handleSubjectScoreUpdate = useCallback((rowId: string, subjectId: string, field: keyof SubjectScore, value: string) => {
    const fieldMap: Record<string, keyof StrategicSubject> = {
      subject: 'subjectName',
      score: 'score',
      grade: 'gradeLevel'
    };

    const subjectField = fieldMap[field];
    if (subjectField) {
      gradeHandler.updateItem(subjectId, { [subjectField]: value });
    }
  }, [gradeHandler]);

  /**
   * 내신 성적 행 추가
   */
  const handleAddGradeRow = useCallback(() => {
    const newRow = createDefaultGradeRow();
    // 새 row의 모든 SubjectScore를 StrategicSubject로 추가
    newRow.subjectScores.forEach(score => {
      gradeHandler.addItem({
        ...createDefaultStrategicSubject(),
        id: score.id,
        grade: newRow.grade,
        semester: newRow.semester,
        examType: newRow.exam
      });
    });
  }, [gradeHandler]);

  /**
   * 내신 성적 행 삭제
   */
  const handleDeleteGradeRow = useCallback((rowId: string) => {
    const row = currentGrades.find(r => r.id === rowId);
    if (!row) return;

    // 해당 row의 모든 SubjectScore를 삭제
    row.subjectScores.forEach(score => {
      gradeHandler.deleteItem(score.id);
    });
  }, [currentGrades, gradeHandler]);

  /**
   * 과목 추가
   */
  const handleAddSubject = useCallback((rowId: string) => {
    const row = currentGrades.find(r => r.id === rowId);
    if (!row) return;

    gradeHandler.addItem({
      ...createDefaultStrategicSubject(),
      grade: row.grade,
      semester: row.semester,
      examType: row.exam
    });
  }, [currentGrades, gradeHandler]);

  /**
   * 과목 삭제
   */
  const handleDeleteSubject = useCallback((rowId: string, subjectId: string) => {
    gradeHandler.deleteItem(subjectId);
  }, [gradeHandler]);

  /**
   * GradeRow 순서 변경 (드래그 앤 드롭)
   */
  const handleGradeRowReorder = useCallback((reorderedGradeRows: GradeRow[]) => {
    // GradeRow → StrategicSubject 변환하여 저장
    const strategicSubjects = gradeRowsToStrategicSubjects(reorderedGradeRows, sessionId);
    gradeHandler.reorderItems(strategicSubjects);
  }, [sessionId, gradeHandler]);

  /**
   * 교육 단계 변경
   */
  const handleEducationLevelChange = useCallback((level: EducationLevel) => {
    setEducationLevel(level);

    // 현재 내신 성적의 등급 초기화
    gradeHandler.data.forEach((subject) => {
      if (subject.gradeLevel) {
        gradeHandler.updateItem(subject.id, { gradeLevel: '' });
      }
    });

    // 전략과목 등급 초기화
    strategicHandler.data.forEach((row) => {
      if (row.grade) {
        strategicHandler.updateItem(row.id, { grade: '' });
      }
    });
  }, [gradeHandler, strategicHandler]);

  /**
   * 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('정말로 모든 전략과목 데이터를 초기화하시겠습니까?')) {
      return;
    }

    try {
      // Auto-save 데이터 초기화 (빈 배열로 저장)
      await gradeHandler.deleteAll();
      await strategicHandler.deleteAll();
      await examHandler.deleteAll();
      await strategicSubjectApi.saveAll(sessionId, [], strategicSelectionId);
      await strategicSubjectPlanApi.saveAll(sessionId, [], strategicSelectionId);
      await examScopeApi.saveAll(sessionId, [], strategicSelectionId);
      await strategicSubjectSelectionApi.saveAll(sessionId, {
        otherSubjectsText: null,
        totalScore: null
      });

      // 로컬 상태 초기화
      setEducationLevel('middle-high');
      setOtherSubjects('');
      setTotalScore('');

      // Auto-save 데이터 다시 로드
      await gradeHandler.reload();
      await strategicHandler.reload();
      await examHandler.reload();

      toast.success('전략과목 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, [sessionId, strategicSelectionId, gradeHandler, strategicHandler, examHandler]);

  return (
    <div className={isEmbedded ? "" : "container mx-auto px-4 py-8"}>
      {/* 페이지 헤더 섹션 */}
      {!hideHeader && (
        <div className="text-center mb-8">
          <Badge variant="outline" className="mb-4">
            전략과목 선정
          </Badge>
          <div className="flex items-center justify-center mb-4 space-x-4">
            <h1 className="text-3xl font-bold text-gray-900">
              전략과목 선정
            </h1>
            <div className="flex items-center space-x-2">
              {/* View/Edit 토글 버튼 */}
              <Button
                onClick={() => setIsEditMode(!isEditMode)}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                {isEditMode ? (
                  <>
                    <Eye className="h-4 w-4" />
                    <span>View</span>
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4" />
                    <span>Edit</span>
                  </>
                )}
              </Button>
              {/* 초기화 버튼 */}
              {isEditMode && (
                <Button
                  onClick={handleReset}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>초기화</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 현재 내신 성적 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">현재 내신 성적</h3>
                <p className="text-sm text-gray-500 font-normal">학기별 성적을 입력해주세요</p>
                <AutoSaveIndicator isSaving={gradeHandler.isSaving} />
              </div>
            </CardTitle>
            {isEditMode && (
              <Button
                onClick={handleAddGradeRow}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>시험 추가</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <CurrentGradesTable
            data={currentGrades}
            educationLevel={educationLevel}
            isEditMode={isEditMode}
            onGradeRowUpdate={handleGradeRowUpdate}
            onSubjectScoreUpdate={handleSubjectScoreUpdate}
            onAddGradeRow={handleAddGradeRow}
            onDeleteGradeRow={handleDeleteGradeRow}
            onAddSubject={handleAddSubject}
            onDeleteSubject={handleDeleteSubject}
            onReorder={handleGradeRowReorder}
            onEducationLevelChange={handleEducationLevelChange}
          />
        </CardContent>
      </Card>

      {/* 전략과목 선정하기 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-500 text-white">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">전략과목 선정하기</h3>
                <p className="text-sm text-gray-500 font-normal">우선순위별로 전략과목을 선정해주세요</p>
                <AutoSaveIndicator isSaving={strategicHandler.isSaving} />
              </div>
            </CardTitle>
            {isEditMode && (
              <Button
                onClick={() => strategicHandler.addItem()}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <StrategicSubjectsTable
            data={strategicHandler.data}
            educationLevel={educationLevel}
            isEditMode={isEditMode}
            onUpdate={strategicHandler.updateItem}
            onDelete={strategicHandler.deleteItem}
            onReorder={strategicHandler.reorderItems}
            minRows={1}
          />

          {/* 기타 과목 및 점수 */}
          <div className="mt-6 border rounded-lg p-4 bg-gray-50">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">기타 과목 및 점수</span>
              <AutoSaveIndicator isSaving={isSavingOtherFields} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">기타 과목</label>
                {isEditMode ? (
                  <Input
                    value={otherSubjects}
                    onChange={(e) => handleOtherSubjectsChange(e.target.value)}
                    placeholder="기타 과목을 입력하세요"
                    className="h-9"
                  />
                ) : (
                  <div className="p-2 bg-white rounded border text-sm">
                    {otherSubjects || '-'}
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">점수</label>
                {isEditMode ? (
                  <Input
                    value={totalScore}
                    onChange={(e) => handleTotalScoreChange(e.target.value)}
                    placeholder="점수를 입력하세요"
                    className="h-9"
                  />
                ) : (
                  <div className="p-2 bg-white rounded border text-sm">
                    {totalScore || '-'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 예상 시험 범위 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-orange-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">예상 시험 범위</h3>
                <p className="text-sm text-gray-500 font-normal">과목별 예상 시험 범위를 입력해주세요</p>
                <AutoSaveIndicator isSaving={examHandler.isSaving} />
              </div>
            </CardTitle>
            {isEditMode && (
              <Button
                onClick={() => examHandler.addItem()}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <ExamScopesTable
            data={examHandler.data}
            isEditMode={isEditMode}
            onUpdate={examHandler.updateItem}
            onDelete={examHandler.deleteItem}
            onReorder={examHandler.reorderItems}
          />
        </CardContent>
      </Card>

      {/* 페이지 하단 네비게이션 버튼들 */}
      {!hideNavigation && (
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mt-8">
          {/* 이전 버튼 */}
          <Button
            onClick={() => router.push('/self-observation')}
            variant="outline"
            className="flex items-center justify-center space-x-2 px-6 py-3 text-base font-medium"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>자기 관찰 분석</span>
          </Button>

        </div>
      )}
    </div>
  );
}
