'use client';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SectionLoading } from '@/components/ui/section-loading';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useSubjectStudySync } from '@/contexts/SubjectStudySyncContext';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  createDefaultExamScope,
  examScopeApi,
  validateExamScopes,
  type ExamScope
} from '@/lib/api/exam-scopes';
import {
  createDefaultOtherSubject,
  otherSubjectApi,
  validateOtherSubjects,
  type OtherSubject
} from '@/lib/api/other-subjects';
import {
  createDefaultStrategicSubjectPlan,
  strategicSubjectPlanApi,
  validateStrategicSubjectPlans,
  type StrategicSubjectPlan
} from '@/lib/api/strategic-subject-plans';
import {
  strategicSubjectSelectionApi,
  type StrategicSubjectSelection
} from '@/lib/api/strategic-subject-selections';
import {
  createDefaultStrategicSubject,
  loadAllStrategicSubjectData,
  strategicSubjectApi,
  validateStrategicSubjects,
  type StrategicSubject
} from '@/lib/api/strategic-subjects';
import {
  BookOpen,
  Plus,
  Target,
  Trash2
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

// 현재 내신 성적 / 수능 등급 테이블 컬럼 너비
const GRADE_TABLE_COLUMN_WIDTHS = {
  view: {
    subject: 'w-[100px]',
    score: 'w-[100px]',
    grade: 'w-[100px]',
  },
  edit: {
    subject: 'w-[100px]',
    score: 'w-[100px]',
    grade: 'w-[100px]',
    actions: 'w-[55px]',
  }
};

// 전략과목 선정 테이블 컬럼 너비
const STRATEGIC_SUBJECT_COLUMN_WIDTHS = {
  type: 'w-[100px]',
  rank: 'w-[100px]',
  subject: 'w-[100px]',
  targetScore: 'w-[100px]',
  targetGrade: 'w-[100px]',
  materials: 'w-[150px]',
  resources: 'w-[150px]',
  actions: 'w-[55px]',
};

// 시험 범위 테이블 컬럼 너비
const EXAM_SCOPE_COLUMN_WIDTHS = {
  subject: 'w-[100px]',
  expectedRange: 'w-[100px]',
  countOrPages: 'w-[100px]',
  materials: 'w-[100px]',
  actions: 'w-[55px]',
};

// 교육 단계별 등급 옵션 (모든 단계 고정 5등급)
const GRADE_OPTIONS = {
  'elementary': ['1', '2', '3', '4', '5'], // 초등학생 (5등급제)
  'middle': ['1', '2', '3', '4', '5'], // 중학생 (5등급제)
  'high': ['1', '2', '3', '4', '5'] // 고등학생 (5등급제)
};

// 교육 단계 옵션
const EDUCATION_LEVELS = [
  { value: 'elementary', label: '초등학생' },
  { value: 'middle', label: '중학생' },
  { value: 'high', label: '고등학생' }
] as const;

type EducationLevel = 'elementary' | 'middle' | 'high';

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
  { value: '주요과목1', label: '주요과목 1', color: 'bg-yellow-100 text-yellow-700' },
  { value: '주요과목2', label: '주요과목 2', color: 'bg-yellow-100 text-yellow-700' }
] as const;

// 현재 내신 성적 행 컴포넌트
function GradeRow({
  subject,
  isEditMode,
  currentGradeOptions,
  onUpdate,
  onDelete
}: {
  subject: StrategicSubject;
  isEditMode: boolean;
  currentGradeOptions: string[];
  onUpdate: (id: string, updates: Partial<StrategicSubject>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      {/* 과목 */}
      <TableCell className={`text-center bg-white text-gray-800 py-4 whitespace-normal ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.subject : GRADE_TABLE_COLUMN_WIDTHS.view.subject}`}>
        {isEditMode ? (
          <SubjectSelect
            value={subject.subjectName}
            onChange={(value) => onUpdate(subject.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-[11px] min-[1325px]:text-sm text-center h-9"
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm break-all">{subject.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 점수 */}
      <TableCell className={`text-center bg-white text-gray-800 py-4 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.score : GRADE_TABLE_COLUMN_WIDTHS.view.score}`}>
        {isEditMode ? (
          <DebouncedInput
            type="number"
            value={subject.score ?? ''}
            onChange={(value) => onUpdate(subject.id, {
              score: value || null
            })}
            placeholder="점수"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            maxLength={3}
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm">{subject.score ?? '-'}</div>
        )}
      </TableCell>

      {/* 등급 */}
      <TableCell className={`text-center bg-white text-gray-800 py-4 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.grade : GRADE_TABLE_COLUMN_WIDTHS.view.grade}`}>
        {isEditMode ? (
          <Select
            value={subject.gradeLevel || undefined}
            onValueChange={(value) => {
              onUpdate(subject.id, { gradeLevel: value });
            }}
          >
            <SelectTrigger className="h-8 w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm justify-center text-center">
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              {currentGradeOptions.map((grade) => (
                <SelectItem key={grade} value={grade}>
                  {grade}등급
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className={`text-center bg-white py-4 ${GRADE_TABLE_COLUMN_WIDTHS.edit.actions}`}>
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm('해당 과목을 삭제하시겠습니까?')) {
                  onDelete(subject.id);
                }
              }}
              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      )}
    </tr>
  );
}

// 기타 과목 행 컴포넌트
function OtherSubjectRow({
  subject,
  isEditMode,
  currentGradeOptions,
  onUpdate,
  onDelete
}: {
  subject: OtherSubject;
  isEditMode: boolean;
  currentGradeOptions: string[];
  onUpdate: (id: string, updates: Partial<OtherSubject>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      {/* 과목 */}
      <TableCell className={`text-center bg-white text-gray-800 py-4 whitespace-normal ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.subject : GRADE_TABLE_COLUMN_WIDTHS.view.subject}`}>
        {isEditMode ? (
          <SubjectSelect
            value={subject.subjectName}
            onChange={(value) => onUpdate(subject.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-[11px] min-[1325px]:text-sm text-center h-9"
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm break-all">{subject.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 점수 */}
      <TableCell className={`text-center bg-white text-gray-800 py-4 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.score : GRADE_TABLE_COLUMN_WIDTHS.view.score}`}>
        {isEditMode ? (
          <DebouncedInput
            type="number"
            value={subject.score !== null && subject.score !== undefined ? String(subject.score) : ''}
            onChange={(value) => onUpdate(subject.id, {
              score: value ? parseInt(value) : null
            })}
            placeholder="점수"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            maxLength={3}
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm">{subject.score ?? '-'}</div>
        )}
      </TableCell>

      {/* 등급 */}
      <TableCell className={`text-center bg-white text-gray-800 py-4 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.grade : GRADE_TABLE_COLUMN_WIDTHS.view.grade}`}>
        {isEditMode ? (
          <Select
            value={subject.gradeLevel || undefined}
            onValueChange={(value) => onUpdate(subject.id, { gradeLevel: value })}
          >
            <SelectTrigger className="h-8 w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm justify-center text-center">
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              {currentGradeOptions.map((grade) => (
                <SelectItem key={grade} value={grade}>
                  {grade}등급
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className={`text-center bg-white py-4 ${GRADE_TABLE_COLUMN_WIDTHS.edit.actions}`}>
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm('해당 과목을 삭제하시겠습니까?')) {
                  onDelete(subject.id);
                }
              }}
              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      )}
    </tr>
  );
}

// 예상 시험 범위 행 컴포넌트
function ExamScopeRow({
  scope,
  isEditMode,
  onUpdate,
  onDelete
}: {
  scope: ExamScope;
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<ExamScope>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      {/* 과목 */}
      <TableCell className="text-center bg-white text-gray-800 py-4 whitespace-normal">
        {isEditMode ? (
          <SubjectSelect
            value={scope.subjectName}
            onChange={(value) => onUpdate(scope.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-[11px] min-[1325px]:text-sm text-center h-9"
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm font-medium break-all">{scope.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 예상 범위 */}
      <TableCell className="text-center bg-white text-gray-800 py-4 whitespace-normal">
        {isEditMode ? (
          <DebouncedInput
            value={scope.expectedScope}
            onChange={(value) => onUpdate(scope.id, { expectedScope: value })}
            placeholder="예: 1단원~3단원"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm break-all">{scope.expectedScope || '-'}</div>
        )}
      </TableCell>

      {/* 개수(쪽) */}
      <TableCell className="text-center bg-white text-gray-800 py-4">
        {isEditMode ? (
          <DebouncedInput
            type="number"
            value={scope.pageCount !== null && scope.pageCount !== undefined ? String(scope.pageCount) : ''}
            onChange={(value) => onUpdate(scope.id, {
              pageCount: value ? parseInt(value) : null
            })}
            placeholder="쪽 수"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            min="0"
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
        )}
      </TableCell>

      {/* 활용자료 */}
      <TableCell className="text-center bg-white text-gray-800 py-4 whitespace-normal">
        {isEditMode ? (
          <DebouncedInput
            value={scope.studyMaterials ?? ''}
            onChange={(value) => onUpdate(scope.id, { studyMaterials: value })}
            placeholder="활용자료"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm break-all">{scope.studyMaterials || '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center bg-white py-4">
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm('해당 시험 범위를 삭제하시겠습니까?')) {
                  onDelete(scope.id);
                }
              }}
              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      )}
    </tr>
  );
}

// 전략과목 선정 행 컴포넌트
function StrategicRow({
  plan,
  isEditMode,
  currentGradeOptions,
  onUpdate,
  onDelete
}: {
  plan: StrategicSubjectPlan;
  isEditMode: boolean;
  currentGradeOptions: string[];
  onUpdate: (id: string, updates: Partial<StrategicSubjectPlan>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      {/* 구분 (전략 과목) */}
      <TableCell className="text-center bg-white text-gray-800 py-4">
        {isEditMode ? (
          <Select
            value={plan.strategicSubject}
            onValueChange={(value) => onUpdate(plan.id, { strategicSubject: value })}
          >
            <SelectTrigger className="h-9 w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm justify-center text-center">
              <SelectValue placeholder="구분 선택" />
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
      </TableCell>

      {/* 순위 */}
      <TableCell className="text-center bg-white text-gray-800 py-4">
        {isEditMode ? (
          <Select
            value={plan.rankOrder.toString()}
            onValueChange={(value) => onUpdate(plan.id, { rankOrder: parseInt(value) })}
          >
            <SelectTrigger className="h-9 w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm justify-center text-center">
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
          <div className="text-[11px] min-[1325px]:text-sm font-medium">{plan.rankOrder}순위</div>
        )}
      </TableCell>

      {/* 과목 */}
      <TableCell className="text-center bg-white text-gray-800 py-4 whitespace-normal">
        {isEditMode ? (
          <SubjectSelect
            value={plan.subjectName}
            onChange={(value) => onUpdate(plan.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-[11px] min-[1325px]:text-sm text-center h-9"
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm text-center break-all">{plan.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 목표점수 */}
      <TableCell className="text-center bg-white text-gray-800 py-4">
        {isEditMode ? (
          <DebouncedInput
            type="number"
            value={plan.targetScore !== null && plan.targetScore !== undefined ? String(plan.targetScore) : ''}
            onChange={(value) => onUpdate(plan.id, {
              targetScore: value ? parseInt(value) : null
            })}
            placeholder="점수"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            maxLength={3}
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm">{plan.targetScore ?? '-'}</div>
        )}
      </TableCell>

      {/* 등급 목표 */}
      <TableCell className="text-center bg-white text-gray-800 py-4">
        {isEditMode ? (
          <Select
            value={plan.gradeTarget || undefined}
            onValueChange={(value) => onUpdate(plan.id, { gradeTarget: value })}
          >
            <SelectTrigger className="h-9 w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm justify-center text-center">
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              {currentGradeOptions.map((grade) => (
                <SelectItem key={grade} value={`${grade}등급`}>
                  {grade}등급
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm font-medium">{plan.gradeTarget || '-'}</div>
        )}
      </TableCell>

      {/* 활용자료 */}
      <TableCell className="text-center bg-white text-gray-800 py-4 whitespace-normal">
        {isEditMode ? (
          <DebouncedInput
            value={plan.studyMaterials ?? ''}
            onChange={(value) => onUpdate(plan.id, { studyMaterials: value })}
            placeholder="활용자료"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm break-all">{plan.studyMaterials || '-'}</div>
        )}
      </TableCell>

      {/* 활용 자원 */}
      <TableCell className="text-center bg-white text-gray-800 py-4 whitespace-normal">
        {isEditMode ? (
          <DebouncedInput
            value={plan.supportResources ?? ''}
            onChange={(value) => onUpdate(plan.id, { supportResources: value })}
            placeholder="활용 자원"
            className="w-full text-[11px] min-[1325px]:text-sm text-center placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm h-9"
            debounceMs={1000}
          />
        ) : (
          <div className="text-[11px] min-[1325px]:text-sm break-all">{plan.supportResources || '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center bg-white py-4">
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(plan.id)}
              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      )}
    </tr>
  );
}

interface EmbeddedStrategicSubjectSelectionProps {
  isEditMode: boolean;
  sessionId: string;
  onHandlerReady?: (handler: any) => void;
}

export default function EmbeddedStrategicSubjectSelection({
  isEditMode,
  sessionId,
  onHandlerReady
}: EmbeddedStrategicSubjectSelectionProps) {

  // Context
  const { emitStrategicSubjectEvent } = useSubjectStudySync();

  // 기본 정보 상태
  const [basicInfo, setBasicInfo] = useState<StrategicSubjectSelection | null>(null);
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('elementary');
  const [isLoadingBasicInfo, setIsLoadingBasicInfo] = useState(true);
  const [isBasicInfoSaving, setIsBasicInfoSaving] = useState(false);

  // Auto-save를 위한 ref (초기 로드 시에는 저장 안 함)
  const isInitialBasicInfoLoadRef = useRef(true);
  const basicInfoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 현재 교육 단계에 해당하는 등급 옵션 (안전하게 가져오기)
  const currentGradeOptions = useMemo(() => {
    return GRADE_OPTIONS[educationLevel] || GRADE_OPTIONS['elementary'];
  }, [educationLevel]);

  // 4개의 Auto-save 핸들러 (skipInitialLoad: true로 통합 로드 사용)
  const strategicSubjectsHandler = useAutoSave<StrategicSubject>({
    sessionId,
    defaultItem: createDefaultStrategicSubject,
    validate: validateStrategicSubjects,
    loadData: strategicSubjectApi.getAll,
    saveData: strategicSubjectApi.saveAll,
    skipInitialLoad: true
  });

  const strategicPlansHandler = useAutoSave<StrategicSubjectPlan>({
    sessionId,
    defaultItem: createDefaultStrategicSubjectPlan,
    validate: validateStrategicSubjectPlans,
    loadData: strategicSubjectPlanApi.getAll,
    saveData: strategicSubjectPlanApi.saveAll,
    skipInitialLoad: true
  });

  // 전략과목 이벤트 발행 wrapper 함수들
  const handleStrategicPlanUpdate = useCallback((id: string, updates: Partial<StrategicSubjectPlan>) => {
    strategicPlansHandler.updateItem(id, updates);

    // 과목명 또는 구분이 변경되면 이벤트 발행
    if (updates.subjectName !== undefined || updates.strategicSubject !== undefined) {
      const updatedPlan = strategicPlansHandler.data.find(p => p.id === id);
      if (updatedPlan) {
        const finalPlan = { ...updatedPlan, ...updates };
        emitStrategicSubjectEvent({
          type: 'UPDATE',
          data: {
            id: finalPlan.id,
            subjectName: finalPlan.subjectName,
            strategicType: finalPlan.strategicSubject
          }
        });
      }
    }
  }, [strategicPlansHandler, emitStrategicSubjectEvent]);

  const handleStrategicPlanAdd = useCallback(() => {
    const newItem = strategicPlansHandler.addItem();

    // ADD 이벤트 발행
    emitStrategicSubjectEvent({
      type: 'ADD',
      data: {
        id: newItem.id,
        subjectName: newItem.subjectName,
        strategicType: newItem.strategicSubject
      }
    });
  }, [strategicPlansHandler, emitStrategicSubjectEvent]);

  const handleStrategicPlanDelete = useCallback((id: string) => {
    if (!confirm('해당 전략 과목을 삭제하시겠습니까?')) {
      return;
    }
    strategicPlansHandler.deleteItem(id);

    // DELETE 이벤트 발행
    emitStrategicSubjectEvent({
      type: 'DELETE',
      data: { id }
    });
  }, [strategicPlansHandler, emitStrategicSubjectEvent]);

  const otherSubjectsHandler = useAutoSave<OtherSubject>({
    sessionId,
    defaultItem: createDefaultOtherSubject,
    validate: validateOtherSubjects,
    loadData: otherSubjectApi.getAll,
    saveData: otherSubjectApi.saveAll,
    skipInitialLoad: true
  });

  const examScopesHandler = useAutoSave<ExamScope>({
    sessionId,
    defaultItem: createDefaultExamScope,
    validate: validateExamScopes,
    loadData: examScopeApi.getAll,
    saveData: examScopeApi.saveAll,
    skipInitialLoad: true
  });

  // 사용자 정보로부터 교육 단계 추론
  const inferEducationLevelFromUser = useCallback((user: { school?: string | null; grade?: string | null }): EducationLevel => {
    // 학년으로부터 추론 ("초등학교 1학년", "중학교 1학년", "고등학교 1학년" 형식)
    if (user.grade) {
      if (user.grade.includes('초등')) return 'elementary';
      if (user.grade.includes('중학')) return 'middle';
      if (user.grade.includes('고등')) return 'high';
    }

    // 학교명으로부터 교육 단계 추론
    if (user.school) {
      const schoolName = user.school.toLowerCase();
      if (schoolName.includes('초등')) return 'elementary';
      if (schoolName.includes('중학')) return 'middle';
      if (schoolName.includes('고등') || schoolName.includes('고교')) return 'high';
    }

    // 기본값은 middle (중학생)
    return 'middle';
  }, []);

  // 사용자 정보로부터 학년 추론
  const inferGradeLevelFromUser = useCallback((user: { grade?: string | null }): number => {
    if (user.grade) {
      const gradeStr = user.grade.replace(/[^0-9]/g, ''); // 숫자만 추출
      const gradeNum = parseInt(gradeStr);
      if (!isNaN(gradeNum) && gradeNum >= 1 && gradeNum <= 6) {
        return gradeNum;
      }
    }
    return 1; // 기본값
  }, []);

  // 기본 정보 + 4개 데이터 통합 로드 (단일 API 호출)
  useEffect(() => {
    const loadAllData = async () => {
      try {
        setIsLoadingBasicInfo(true);

        // 먼저 사용자 정보 가져오기
        let userInfo = null;
        try {
          const userResponse = await fetch('/api/auth/me');
          if (userResponse.ok) {
            userInfo = await userResponse.json();
          }
        } catch (error) {
          console.error('사용자 정보 로드 실패:', error);
        }

        // 단일 API 호출로 기본 정보 + 4개 데이터 모두 가져오기
        const allData = await loadAllStrategicSubjectData(sessionId);

        // basicInfo 처리 (allData에서 가져옴 - 동일한 레코드 보장)
        if (allData.basicInfo) {
          setBasicInfo(allData.basicInfo);
          // educationStage가 유효한 값인지 확인 후 설정
          const stage = allData.basicInfo.educationStage as EducationLevel;
          if (stage === 'elementary' || stage === 'middle' || stage === 'high') {
            setEducationLevel(stage);
          } else {
            // 유효하지 않은 경우 사용자 정보로부터 추론
            if (userInfo) {
              const inferredStage = inferEducationLevelFromUser(userInfo);
              setEducationLevel(inferredStage);
            } else {
              console.warn('Invalid educationStage:', allData.basicInfo.educationStage);
            }
          }
        } else if (userInfo) {
          // basicInfo가 없으면 사용자 정보로부터 초기값 설정
          const inferredStage = inferEducationLevelFromUser(userInfo);
          const inferredGrade = inferGradeLevelFromUser(userInfo);

          setEducationLevel(inferredStage);
          setBasicInfo({
            id: '',
            userId: '',
            sessionId,
            gradeLevel: inferredGrade,
            semester: 1,
            examType: '중간고사',
            educationStage: inferredStage,
            ratingSystem: '5등급제',
            otherSubjectsText: null,
            totalScore: null,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }

        // 4개 핸들러에 초기 데이터 주입
        strategicSubjectsHandler.setInitialData(allData.strategicSubjects);
        strategicPlansHandler.setInitialData(allData.strategicPlans);
        otherSubjectsHandler.setInitialData(allData.otherSubjects);
        examScopesHandler.setInitialData(allData.examScopes);
      } catch (error) {
        console.error('데이터 로드 실패:', error);
      } finally {
        setIsLoadingBasicInfo(false);
        isInitialBasicInfoLoadRef.current = false; // 초기 로드 완료
      }
    };

    loadAllData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // 기본 정보 저장
  const saveBasicInfo = useCallback(async () => {
    if (!basicInfo) return;

    try {
      setIsBasicInfoSaving(true);

      const data = {
        sessionId,
        gradeLevel: basicInfo.gradeLevel || 1,
        semester: basicInfo.semester || 1,
        examType: basicInfo.examType || '중간고사',
        educationStage: educationLevel,
        ratingSystem: '5등급제'
      };

      await strategicSubjectSelectionApi.createOrUpdate(data);
      // setBasicInfo(saved) 제거 - 클라이언트 상태가 이미 최신이므로 불필요
      // 이렇게 하면 무한 루프 방지 (useAutoSave 패턴과 동일)
    } catch (error) {
      console.error('기본 정보 저장 실패:', error);
      toast.error('기본 정보 저장에 실패했습니다.');
    } finally {
      setIsBasicInfoSaving(false);
    }
  }, [sessionId, basicInfo, educationLevel]);

  // 기본 정보 Auto-save (학년/학기/교육단계 변경 시)
  useEffect(() => {
    // 초기 로드 중에는 저장 안 함 (useAutoSave와 동일한 패턴)
    if (isInitialBasicInfoLoadRef.current) return;
    if (!basicInfo) return;

    // 기존 타이머 취소
    if (basicInfoSaveTimerRef.current) {
      clearTimeout(basicInfoSaveTimerRef.current);
    }

    // 새 타이머 설정 (1초 debounce)
    basicInfoSaveTimerRef.current = setTimeout(() => {
      saveBasicInfo();
    }, 1000);

    // 클린업
    return () => {
      if (basicInfoSaveTimerRef.current) {
        clearTimeout(basicInfoSaveTimerRef.current);
      }
    };
  }, [basicInfo, educationLevel, saveBasicInfo]);

  // 통합 handler 생성 (4개의 sub-handler 통합)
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
    }
  }), [strategicSubjectsHandler, strategicPlansHandler, otherSubjectsHandler, examScopesHandler]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);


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

  // 통합 로딩: 초기 데이터 로드 중이면 섹션 전체 로딩 표시
  if (isLoadingBasicInfo) {
    return <SectionLoading />;
  }

  return (
    <div className="space-y-6">
      {/* 현재 내신 성적 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">현재 내신 성적</h3>
                  <AutoSaveIndicator isSaving={strategicSubjectsHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">과목별 성적을 입력해주세요</p>
              </div>

          {/* 기본 정보 인라인 */}
          <div className="flex flex-col space-y-2 sm:space-y-0 sm:flex-row sm:items-center sm:gap-3 mb-4">
              {isEditMode ? (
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
                      ratingSystem: '5등급제',
                      otherSubjectsText: null,
                      totalScore: null,
                      createdAt: new Date(),
                      updatedAt: new Date()
                    });
                  }}
                >
                  <SelectTrigger className="w-full sm:w-24 h-9 justify-start text-left sm:justify-center sm:text-center">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1학년</SelectItem>
                    <SelectItem value="2">2학년</SelectItem>
                    <SelectItem value="3">3학년</SelectItem>
                    {educationLevel === 'elementary' && (
                      <>
                        <SelectItem value="4">4학년</SelectItem>
                        <SelectItem value="5">5학년</SelectItem>
                        <SelectItem value="6">6학년</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm font-medium">{basicInfo?.gradeLevel || 1}학년</div>
              )}

              {isEditMode ? (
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
                      ratingSystem: '5등급제',
                      otherSubjectsText: null,
                      totalScore: null,
                      createdAt: new Date(),
                      updatedAt: new Date()
                    });
                  }}
                >
                  <SelectTrigger className="w-full sm:w-24 h-9 justify-start text-left sm:justify-center sm:text-center">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1학기</SelectItem>
                    <SelectItem value="2">2학기</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm font-medium">{basicInfo?.semester || 1}학기</div>
              )}

              {isEditMode ? (
                <Select
                  value={educationLevel}
                  onValueChange={(value: EducationLevel) => handleEducationLevelChange(value)}
                >
                  <SelectTrigger className="w-full sm:w-40 h-9 justify-start text-left sm:justify-center sm:text-center">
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
              ) : (
                <div className="text-sm font-medium">
                  {EDUCATION_LEVELS.find(l => l.value === educationLevel)?.label || '초등학생'}
                </div>
              )}
          </div>

          {/* 과목 추가 버튼 */}
          {isEditMode && (
            <div className="mb-3">
              <Button
                onClick={() => {
                  // 왼쪽/오른쪽 테이블의 개수를 세어서 적은 쪽에 추가
                  const leftCount = strategicSubjectsHandler.data.filter(s => s.tablePosition === 'left').length;
                  const rightCount = strategicSubjectsHandler.data.filter(s => s.tablePosition === 'right').length;
                  const tablePosition = leftCount <= rightCount ? 'left' : 'right';

                  strategicSubjectsHandler.addItem({ tablePosition } as Partial<StrategicSubject>);
                }}
                size="sm"
                className="flex items-center gap-1.5 w-full md:w-auto md:ml-auto justify-start md:justify-center h-9"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 - 2열 레이아웃 */}
          <div className="hidden md:grid md:grid-cols-2 gap-4">
            {/* 왼쪽 테이블 */}
            <div className="overflow-x-auto border border-gray-300 rounded-md">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.subject : GRADE_TABLE_COLUMN_WIDTHS.view.subject}`}>과목</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.score : GRADE_TABLE_COLUMN_WIDTHS.view.score}`}>점수</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.grade + ' border-r border-gray-300' : GRADE_TABLE_COLUMN_WIDTHS.view.grade}`}>등급</TableHead>
                    {isEditMode && (
                      <TableHead className={`text-center font-semibold text-white py-2 ${GRADE_TABLE_COLUMN_WIDTHS.edit.actions}`}>작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {strategicSubjectsHandler.data.filter(s => s.tablePosition === 'left').length > 0 ? (
                    strategicSubjectsHandler.data
                      .filter(s => s.tablePosition === 'left')
                      .map((subject) => (
                        <GradeRow
                          key={subject.id}
                          subject={subject}
                          isEditMode={isEditMode}
                          currentGradeOptions={currentGradeOptions}
                          onUpdate={strategicSubjectsHandler.updateItem}
                          onDelete={strategicSubjectsHandler.deleteItem}
                        />
                      ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={isEditMode ? 4 : 3} className="text-center py-4 text-gray-500 text-sm">
                        <div className="h-9 flex items-center justify-center">
                          추가된 항목이 없습니다
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* 오른쪽 테이블 */}
            <div className="overflow-x-auto border border-gray-300 rounded-md">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.subject : GRADE_TABLE_COLUMN_WIDTHS.view.subject}`}>과목</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.score : GRADE_TABLE_COLUMN_WIDTHS.view.score}`}>점수</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.grade + ' border-r border-gray-300' : GRADE_TABLE_COLUMN_WIDTHS.view.grade}`}>등급</TableHead>
                    {isEditMode && (
                      <TableHead className={`text-center font-semibold text-white py-2 ${GRADE_TABLE_COLUMN_WIDTHS.edit.actions}`}>작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {strategicSubjectsHandler.data.filter(s => s.tablePosition === 'right').length > 0 ? (
                    strategicSubjectsHandler.data
                      .filter(s => s.tablePosition === 'right')
                      .map((subject) => (
                        <GradeRow
                          key={subject.id}
                          subject={subject}
                          isEditMode={isEditMode}
                          currentGradeOptions={currentGradeOptions}
                          onUpdate={strategicSubjectsHandler.updateItem}
                          onDelete={strategicSubjectsHandler.deleteItem}
                        />
                      ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={isEditMode ? 4 : 3} className="text-center py-4 text-gray-500 text-sm">
                        <div className="h-9 flex items-center justify-center">
                          추가된 항목이 없습니다
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block lg:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {strategicSubjectsHandler.data.map((subject) => (
              <div key={subject.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                {/* 과목 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">과목</Label>
                  {isEditMode ? (
                    <SubjectSelect
                      value={subject.subjectName}
                      onChange={(value) => strategicSubjectsHandler.updateItem(subject.id, { subjectName: value })}
                      placeholder="과목"
                      className="w-full text-sm text-left justify-start"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">{subject.subjectName || '-'}</div>
                  )}
                </div>

                {/* 점수 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">점수</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      type="number"
                      value={subject.score ?? ''}
                      onChange={(value) => strategicSubjectsHandler.updateItem(subject.id, {
                        score: value || null
                      })}
                      placeholder="점수"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      maxLength={3}
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{subject.score ?? '-'}</div>
                  )}
                </div>

                {/* 등급 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">등급</Label>
                  {isEditMode ? (
                    <Select
                      value={subject.gradeLevel || undefined}
                      onValueChange={(value) => {
                        strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: value });
                      }}
                    >
                      <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
                        <SelectValue placeholder="선택" />
                      </SelectTrigger>
                      <SelectContent>
                        {currentGradeOptions.map((grade) => (
                          <SelectItem key={grade} value={grade}>
                            {grade}등급
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-1.5 sm:pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => strategicSubjectsHandler.deleteItem(subject.id)}
                      className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
            </>
        </CardContent>
      </Card>

      {/* 전략과목 선정하기 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">전략과목 선정하기</h3>
                  <AutoSaveIndicator isSaving={strategicPlansHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">우선순위별로 전략과목을 선정해주세요</p>
              </div>

          {/* 과목 추가 버튼 */}
          {isEditMode && (
            <div className="mb-3">
              <Button
                onClick={handleStrategicPlanAdd}
                size="sm"
                className="flex items-center gap-1.5 w-full md:w-auto md:ml-auto justify-start md:justify-center h-9"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto border border-gray-300 rounded-md">
            <Table className="table-fixed w-full min-w-max">
              <TableHeader>
                <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.type}`}>구분</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.rank}`}>순위</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.subject}`}>과목</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.targetScore}`}>목표점수</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.targetGrade}`}>등급 목표</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.materials}`}>활용자료</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.resources}${isEditMode ? ' border-r border-gray-300' : ''}`}>활용 자원</TableHead>
                  {isEditMode && (
                    <TableHead className={`text-center font-semibold text-white py-2 whitespace-nowrap px-3 ${STRATEGIC_SUBJECT_COLUMN_WIDTHS.actions}`}>작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {strategicPlansHandler.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isEditMode ? 8 : 7} className="text-center py-4 text-gray-500 text-sm">
                      <div className="h-9 flex items-center justify-center">
                        추가된 항목이 없습니다
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  strategicPlansHandler.data.map((plan) => (
                    <StrategicRow
                      key={plan.id}
                      plan={plan}
                      isEditMode={isEditMode}
                      currentGradeOptions={currentGradeOptions}
                      onUpdate={handleStrategicPlanUpdate}
                      onDelete={handleStrategicPlanDelete}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block lg:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {strategicPlansHandler.data.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                추가된 항목이 없습니다
              </div>
            ) : (
              strategicPlansHandler.data.map((plan) => (
                <div key={plan.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                {/* 구분 (전략 과목) */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">구분</Label>
                  {isEditMode ? (
                    <Select
                      value={plan.strategicSubject}
                      onValueChange={(value) => handleStrategicPlanUpdate(plan.id, { strategicSubject: value })}
                    >
                      <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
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

                {/* 순위 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">순위</Label>
                  {isEditMode ? (
                    <Select
                      value={plan.rankOrder.toString()}
                      onValueChange={(value) => handleStrategicPlanUpdate(plan.id, { rankOrder: parseInt(value) })}
                    >
                      <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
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
                    <div className="text-sm text-gray-900 font-medium">{plan.rankOrder}순위</div>
                  )}
                </div>

                {/* 과목 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">과목</Label>
                  {isEditMode ? (
                    <SubjectSelect
                      value={plan.subjectName}
                      onChange={(value) => handleStrategicPlanUpdate(plan.id, { subjectName: value })}
                      placeholder="과목"
                      className="w-full text-sm text-left justify-start"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">{plan.subjectName || '-'}</div>
                  )}
                </div>

                {/* 목표점수 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">목표점수</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      type="number"
                      value={plan.targetScore !== null && plan.targetScore !== undefined ? String(plan.targetScore) : ''}
                      onChange={(value) => strategicPlansHandler.updateItem(plan.id, {
                        targetScore: value ? parseInt(value) : null
                      })}
                      placeholder="점수"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{plan.targetScore ?? '-'}</div>
                  )}
                </div>

                {/* 등급 목표 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">등급 목표</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={plan.gradeTarget}
                      onChange={(value) => strategicPlansHandler.updateItem(plan.id, { gradeTarget: value })}
                      placeholder="등급 목표"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{plan.gradeTarget || '-'}</div>
                  )}
                </div>

                {/* 활용자료 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">활용자료</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={plan.studyMaterials ?? ''}
                      onChange={(value) => strategicPlansHandler.updateItem(plan.id, { studyMaterials: value })}
                      placeholder="활용자료"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{plan.studyMaterials || '-'}</div>
                  )}
                </div>

                {/* 활용 자원 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">활용 자원</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={plan.supportResources ?? ''}
                      onChange={(value) => strategicPlansHandler.updateItem(plan.id, { supportResources: value })}
                      placeholder="활용 자원"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{plan.supportResources || '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-1.5 sm:pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleStrategicPlanDelete(plan.id)}
                      className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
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
            </>
        </CardContent>
      </Card>

      {/* 기타 과목 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">기타 과목</h3>
                  <AutoSaveIndicator isSaving={otherSubjectsHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">전략과목 외의 다른 과목들을 입력해주세요</p>
              </div>

          {/* 과목 추가 버튼 */}
          {isEditMode && (
            <div className="mb-3">
              <Button
                onClick={() => {
                  // 왼쪽/오른쪽 테이블의 개수를 세어서 적은 쪽에 추가
                  const leftCount = otherSubjectsHandler.data.filter(s => s.tablePosition === 'left').length;
                  const rightCount = otherSubjectsHandler.data.filter(s => s.tablePosition === 'right').length;
                  const tablePosition = leftCount <= rightCount ? 'left' : 'right';

                  otherSubjectsHandler.addItem({ tablePosition } as Partial<OtherSubject>);
                }}
                size="sm"
                className="flex items-center gap-1.5 w-full md:w-auto md:ml-auto justify-start md:justify-center h-9"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 - 2열 레이아웃 */}
          <div className="hidden md:grid md:grid-cols-2 gap-4">
            {/* 왼쪽 테이블 */}
            <div className="overflow-x-auto border border-gray-300 rounded-md">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.subject : GRADE_TABLE_COLUMN_WIDTHS.view.subject}`}>과목</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.score : GRADE_TABLE_COLUMN_WIDTHS.view.score}`}>점수</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.grade + ' border-r border-gray-300' : GRADE_TABLE_COLUMN_WIDTHS.view.grade}`}>등급</TableHead>
                    {isEditMode && (
                      <TableHead className={`text-center font-semibold text-white py-2 ${GRADE_TABLE_COLUMN_WIDTHS.edit.actions}`}>작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {otherSubjectsHandler.data.filter(s => s.tablePosition === 'left').length > 0 ? (
                    otherSubjectsHandler.data
                      .filter(s => s.tablePosition === 'left')
                      .map((subject) => (
                        <OtherSubjectRow
                          key={subject.id}
                          subject={subject}
                          isEditMode={isEditMode}
                          currentGradeOptions={currentGradeOptions}
                          onUpdate={otherSubjectsHandler.updateItem}
                          onDelete={otherSubjectsHandler.deleteItem}
                        />
                      ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={isEditMode ? 4 : 3} className="text-center py-4 text-gray-500 text-sm">
                        <div className="h-9 flex items-center justify-center">
                          추가된 항목이 없습니다
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* 오른쪽 테이블 */}
            <div className="overflow-x-auto border border-gray-300 rounded-md">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.subject : GRADE_TABLE_COLUMN_WIDTHS.view.subject}`}>과목</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.score : GRADE_TABLE_COLUMN_WIDTHS.view.score}`}>점수</TableHead>
                    <TableHead className={`text-center font-semibold text-white py-2 ${isEditMode ? GRADE_TABLE_COLUMN_WIDTHS.edit.grade + ' border-r border-gray-300' : GRADE_TABLE_COLUMN_WIDTHS.view.grade}`}>등급</TableHead>
                    {isEditMode && (
                      <TableHead className={`text-center font-semibold text-white py-2 ${GRADE_TABLE_COLUMN_WIDTHS.edit.actions}`}>작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {otherSubjectsHandler.data.filter(s => s.tablePosition === 'right').length > 0 ? (
                    otherSubjectsHandler.data
                      .filter(s => s.tablePosition === 'right')
                      .map((subject) => (
                        <OtherSubjectRow
                          key={subject.id}
                          subject={subject}
                          isEditMode={isEditMode}
                          currentGradeOptions={currentGradeOptions}
                          onUpdate={otherSubjectsHandler.updateItem}
                          onDelete={otherSubjectsHandler.deleteItem}
                        />
                      ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={isEditMode ? 4 : 3} className="text-center py-4 text-gray-500 text-sm">
                        <div className="h-9 flex items-center justify-center">
                          추가된 항목이 없습니다
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block lg:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {otherSubjectsHandler.data.map((subject) => (
              <div key={subject.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                {/* 과목 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">과목</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={subject.subjectName}
                      onChange={(value) => otherSubjectsHandler.updateItem(subject.id, { subjectName: value })}
                      placeholder="과목"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">{subject.subjectName || '-'}</div>
                  )}
                </div>

                {/* 점수 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">점수</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      type="number"
                      value={subject.score !== null && subject.score !== undefined ? String(subject.score) : ''}
                      onChange={(value) => otherSubjectsHandler.updateItem(subject.id, {
                        score: value ? parseInt(value) : null
                      })}
                      placeholder="점수"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      maxLength={3}
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{subject.score ?? '-'}</div>
                  )}
                </div>

                {/* 등급 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">등급</Label>
                  {isEditMode ? (
                    <Select
                      value={subject.gradeLevel || undefined}
                      onValueChange={(value) => otherSubjectsHandler.updateItem(subject.id, { gradeLevel: value })}
                    >
                      <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
                        <SelectValue placeholder="선택" />
                      </SelectTrigger>
                      <SelectContent>
                        {currentGradeOptions.map((grade) => (
                          <SelectItem key={grade} value={grade}>
                            {grade}등급
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-1.5 sm:pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => otherSubjectsHandler.deleteItem(subject.id)}
                      className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
            </>
        </CardContent>
      </Card>

      {/* 예상 시험 범위 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">예상 시험 범위</h3>
                  <AutoSaveIndicator isSaving={examScopesHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">과목별 예상 시험 범위를 입력해주세요</p>
              </div>

          {/* 과목 추가 버튼 */}
          {isEditMode && (
            <div className="mb-3">
              <Button
                onClick={() => examScopesHandler.addItem()}
                size="sm"
                className="flex items-center gap-1.5 w-full md:w-auto md:ml-auto justify-start md:justify-center h-9"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto border border-gray-300 rounded-md">
            <Table className="table-fixed w-full min-w-max">
              <TableHeader>
                <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${EXAM_SCOPE_COLUMN_WIDTHS.subject}`}>과목</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${EXAM_SCOPE_COLUMN_WIDTHS.expectedRange}`}>예상 범위</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 border-r border-gray-300 whitespace-nowrap px-3 ${EXAM_SCOPE_COLUMN_WIDTHS.countOrPages}`}>개수(쪽)</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-2 whitespace-nowrap px-3 ${EXAM_SCOPE_COLUMN_WIDTHS.materials}${isEditMode ? ' border-r border-gray-300' : ''}`}>활용자료</TableHead>
                  {isEditMode && (
                    <TableHead className={`text-center font-semibold text-white py-2 whitespace-nowrap px-3 ${EXAM_SCOPE_COLUMN_WIDTHS.actions}`}>작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {examScopesHandler.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isEditMode ? 5 : 4} className="text-center py-4 text-gray-500 text-sm">
                      <div className="h-9 flex items-center justify-center">
                        추가된 항목이 없습니다
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  examScopesHandler.data.map((scope) => (
                    <ExamScopeRow
                      key={scope.id}
                      scope={scope}
                      isEditMode={isEditMode}
                      onUpdate={examScopesHandler.updateItem}
                      onDelete={examScopesHandler.deleteItem}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block lg:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {examScopesHandler.data.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                추가된 항목이 없습니다
              </div>
            ) : (
              examScopesHandler.data.map((scope) => (
                <div key={scope.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                {/* 과목 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">과목</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={scope.subjectName}
                      onChange={(value) => examScopesHandler.updateItem(scope.id, { subjectName: value })}
                      placeholder="과목"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">{scope.subjectName || '-'}</div>
                  )}
                </div>

                {/* 예상 범위 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">예상 범위</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={scope.expectedScope}
                      onChange={(value) => examScopesHandler.updateItem(scope.id, { expectedScope: value })}
                      placeholder="예: 1단원~3단원"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{scope.expectedScope || '-'}</div>
                  )}
                </div>

                {/* 개수(쪽) */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">개수(쪽)</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      type="number"
                      value={scope.pageCount !== null && scope.pageCount !== undefined ? String(scope.pageCount) : ''}
                      onChange={(value) => examScopesHandler.updateItem(scope.id, {
                        pageCount: value ? parseInt(value) : null
                      })}
                      placeholder="쪽 수"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      min="0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
                  )}
                </div>

                {/* 활용자료 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">활용자료</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={scope.studyMaterials ?? ''}
                      onChange={(value) => examScopesHandler.updateItem(scope.id, { studyMaterials: value })}
                      placeholder="교과서, 문제집 등"
                      className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                      debounceMs={1000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">{scope.studyMaterials || '-'}</div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <div className="pt-1.5 sm:pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => examScopesHandler.deleteItem(scope.id)}
                      className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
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
            </>
        </CardContent>
      </Card>
    </div>
  );
}
