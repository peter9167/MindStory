'use client';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  strategicSubjectApi,
  validateStrategicSubjects,
  type StrategicSubject
} from '@/lib/api/strategic-subjects';
import { studyPlansApi, type StudyPlan } from '@/lib/api/project-planning';
import { useSubjectStudySync } from '@/contexts/SubjectStudySyncContext';
import {
  BookOpen,
  Link2,
  Plus,
  Target,
  Trash2
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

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
    <tr className="hover:bg-gray-50">
      {/* 과목 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <SubjectSelect
            value={subject.subjectName}
            onChange={(value) => onUpdate(subject.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-sm text-center h-9"
          />
        ) : (
          <div className="text-sm">{subject.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 점수 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            type="number"
            value={subject.score ?? ''}
            onChange={(e) => onUpdate(subject.id, {
              score: e.target.value || null
            })}
            placeholder="점수"
            className="w-full text-sm text-center h-9 border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
            maxLength={3}
          />
        ) : (
          <div className="text-sm">{subject.score ?? '-'}</div>
        )}
      </TableCell>

      {/* 등급 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Select
            value={subject.gradeLevel || undefined}
            onValueChange={(value) => {
              onUpdate(subject.id, { gradeLevel: value });
            }}
          >
            <SelectTrigger className="h-8 w-full">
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
          <div className="text-sm font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center whitespace-nowrap w-auto px-2">
          <div className="flex justify-center">
            <Button
              onClick={() => onDelete(subject.id)}
              className="bg-secondary-600 hover:bg-secondary-700"
              size="sm"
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
    <tr className="hover:bg-gray-50">
      {/* 과목 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <SubjectSelect
            value={subject.subjectName}
            onChange={(value) => onUpdate(subject.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-sm text-center h-9"
          />
        ) : (
          <div className="text-sm">{subject.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 점수 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            type="number"
            value={subject.score ?? ''}
            onChange={(e) => onUpdate(subject.id, {
              score: e.target.value ? parseInt(e.target.value) : null
            })}
            placeholder="점수"
            className="w-full text-sm text-center h-9 border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
            maxLength={3}
          />
        ) : (
          <div className="text-sm">{subject.score ?? '-'}</div>
        )}
      </TableCell>

      {/* 등급 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Select
            value={subject.gradeLevel || undefined}
            onValueChange={(value) => onUpdate(subject.id, { gradeLevel: value })}
          >
            <SelectTrigger className="h-8 w-full">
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
          <div className="text-sm font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center whitespace-nowrap w-auto px-2">
          <div className="flex justify-center">
            <Button
              onClick={() => onDelete(subject.id)}
              className="bg-secondary-600 hover:bg-secondary-700"
              size="sm"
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
    <tr className="hover:bg-gray-50">
      {/* 과목 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <SubjectSelect
            value={scope.subjectName}
            onChange={(value) => onUpdate(scope.id, { subjectName: value })}
            placeholder="과목"
            className="w-full text-sm text-center h-9"
          />
        ) : (
          <div className="text-sm font-medium">{scope.subjectName || '-'}</div>
        )}
      </TableCell>

      {/* 예상 범위 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={scope.expectedScope}
            onChange={(e) => onUpdate(scope.id, { expectedScope: e.target.value })}
            placeholder="예: 1단원~3단원"
            className="w-full h-9 text-center"
          />
        ) : (
          <div className="text-sm">{scope.expectedScope || '-'}</div>
        )}
      </TableCell>

      {/* 개수(쪽) */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            type="number"
            value={scope.pageCount ?? ''}
            onChange={(e) => onUpdate(scope.id, {
              pageCount: e.target.value ? parseInt(e.target.value) : null
            })}
            placeholder="쪽 수"
            className="w-full text-center h-9"
            min="0"
          />
        ) : (
          <div className="text-sm">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
        )}
      </TableCell>

      {/* 활용자료 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={scope.studyMaterials ?? ''}
            onChange={(e) => onUpdate(scope.id, { studyMaterials: e.target.value })}
            placeholder="활용자료"
            className="w-full h-9 text-center"
          />
        ) : (
          <div className="text-sm">{scope.studyMaterials || '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center">
          <div className="flex justify-center">
            <Button
              onClick={() => onDelete(scope.id)}
              className="bg-secondary-600 hover:bg-secondary-700"
              size="sm"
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
  onDelete,
  studyPlanSubjects,
  onSelectFromStudyPlan
}: {
  plan: StrategicSubjectPlan;
  isEditMode: boolean;
  currentGradeOptions: string[];
  onUpdate: (id: string, updates: Partial<StrategicSubjectPlan>) => void;
  onDelete: (id: string) => void;
  studyPlanSubjects: string[];
  onSelectFromStudyPlan: (planId: string, subject: string) => void;
}) {
  return (
    <tr className="hover:bg-gray-50">
      {/* 구분 (전략 과목) */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Select
            value={plan.strategicSubject}
            onValueChange={(value) => onUpdate(plan.id, { strategicSubject: value })}
          >
            <SelectTrigger className="h-9 w-full">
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
      </TableCell>

      {/* 순위 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Select
            value={plan.rankOrder.toString()}
            onValueChange={(value) => onUpdate(plan.id, { rankOrder: parseInt(value) })}
          >
            <SelectTrigger className="h-9 w-full">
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
      </TableCell>

      {/* 과목 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <div className="flex items-center justify-center gap-1">
            <div className="flex-1">
              <SubjectSelect
                value={plan.subjectName}
                onChange={(value) => onUpdate(plan.id, { subjectName: value, isFromStudyPlan: false })}
                onSelectFromStudyPlan={(subject) => onSelectFromStudyPlan(plan.id, subject)}
                studyPlanSubjects={studyPlanSubjects}
                placeholder="과목"
                className="w-full h-9"
              />
            </div>
            {plan.isFromStudyPlan && (
              <Link2 className="h-3.5 w-3.5 text-primary-600 flex-shrink-0" title="학습계획에서 가져온 과목" />
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1">
            <span className="text-sm">{plan.subjectName || '-'}</span>
            {plan.isFromStudyPlan && (
              <Link2 className="h-3.5 w-3.5 text-primary-600 flex-shrink-0" title="학습계획에서 가져온 과목" />
            )}
          </div>
        )}
      </TableCell>

      {/* 목표점수 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            type="number"
            value={plan.targetScore ?? ''}
            onChange={(e) => onUpdate(plan.id, {
              targetScore: e.target.value ? parseInt(e.target.value) : null
            })}
            placeholder="목표점수"
            className="w-full text-sm text-center h-9"
            maxLength={3}
          />
        ) : (
          <div className="text-sm">{plan.targetScore ?? '-'}</div>
        )}
      </TableCell>

      {/* 등급 목표 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Select
            value={plan.gradeTarget || undefined}
            onValueChange={(value) => onUpdate(plan.id, { gradeTarget: value })}
          >
            <SelectTrigger className="h-9 w-full">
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
          <div className="text-sm font-medium">{plan.gradeTarget || '-'}</div>
        )}
      </TableCell>

      {/* 활용자료 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={plan.studyMaterials ?? ''}
            onChange={(e) => onUpdate(plan.id, { studyMaterials: e.target.value })}
            placeholder="활용자료"
            className="w-full h-9 text-center"
          />
        ) : (
          <div className="text-sm">{plan.studyMaterials || '-'}</div>
        )}
      </TableCell>

      {/* 활용지원 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={plan.supportResources ?? ''}
            onChange={(e) => onUpdate(plan.id, { supportResources: e.target.value })}
            placeholder="활용지원"
            className="w-full h-9 text-center"
          />
        ) : (
          <div className="text-sm">{plan.supportResources || '-'}</div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center">
          <div className="flex justify-center">
            <Button
              onClick={() => onDelete(plan.id)}
              className="bg-secondary-600 hover:bg-secondary-700"
              size="sm"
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

  // 학습계획 데이터 상태 (과목명 → 활용자원 매핑)
  const [studyPlansMap, setStudyPlansMap] = useState<Map<string, string>>(new Map());
  const [pendingMaterialsUpdate, setPendingMaterialsUpdate] = useState<{
    planId: string;
    subject: string;
    materials: string;
  } | null>(null);

  // 현재 교육 단계에 해당하는 등급 옵션 (안전하게 가져오기)
  const currentGradeOptions = useMemo(() => {
    return GRADE_OPTIONS[educationLevel] || GRADE_OPTIONS['elementary'];
  }, [educationLevel]);

  // 4개의 Auto-save 핸들러
  const strategicSubjectsHandler = useAutoSave<StrategicSubject>({
    sessionId,
    defaultItem: createDefaultStrategicSubject,
    validate: validateStrategicSubjects,
    loadData: strategicSubjectApi.getAll,
    saveData: strategicSubjectApi.saveAll
  });

  const strategicPlansHandler = useAutoSave<StrategicSubjectPlan>({
    sessionId,
    defaultItem: createDefaultStrategicSubjectPlan,
    validate: validateStrategicSubjectPlans,
    loadData: strategicSubjectPlanApi.getAll,
    saveData: strategicSubjectPlanApi.saveAll
  });

  // 전략과목 이벤트 발행 wrapper 함수들
  const handleStrategicPlanUpdate = useCallback((id: string, updates: Partial<StrategicSubjectPlan>) => {
    strategicPlansHandler.updateItem(id, updates);

    // 과목명 또는 구분이 변경되면 이벤트 발행
    if (updates.subjectName !== undefined || updates.strategicSubject !== undefined || updates.isFromStudyPlan !== undefined) {
      const updatedPlan = strategicPlansHandler.data.find(p => p.id === id);
      if (updatedPlan) {
        const finalPlan = { ...updatedPlan, ...updates };
        emitStrategicSubjectEvent({
          type: 'UPDATE',
          data: {
            id: finalPlan.id,
            subjectName: finalPlan.subjectName,
            strategicType: finalPlan.strategicSubject,
            isFromStudyPlan: finalPlan.isFromStudyPlan ?? false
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
        strategicType: newItem.strategicSubject,
        isFromStudyPlan: newItem.isFromStudyPlan ?? false
      }
    });
  }, [strategicPlansHandler, emitStrategicSubjectEvent]);

  const handleStrategicPlanDelete = useCallback((id: string) => {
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
    saveData: otherSubjectApi.saveAll
  });

  const examScopesHandler = useAutoSave<ExamScope>({
    sessionId,
    defaultItem: createDefaultExamScope,
    validate: validateExamScopes,
    loadData: examScopeApi.getAll,
    saveData: examScopeApi.saveAll
  });

  // 기본 정보 로드
  useEffect(() => {
    const loadBasicInfo = async () => {
      try {
        setIsLoadingBasicInfo(true);
        const info = await strategicSubjectSelectionApi.get(sessionId);
        if (info) {
          setBasicInfo(info);
          // educationStage가 유효한 값인지 확인 후 설정
          const stage = info.educationStage as EducationLevel;
          if (stage === 'elementary' || stage === 'middle' || stage === 'high') {
            setEducationLevel(stage);
          } else {
            // 유효하지 않은 경우 기본값 유지
            console.warn('Invalid educationStage:', info.educationStage);
          }
        }
      } catch (error) {
        console.error('기본 정보 로드 실패:', error);
      } finally {
        setIsLoadingBasicInfo(false);
        isInitialBasicInfoLoadRef.current = false; // 초기 로드 완료
      }
    };

    loadBasicInfo();
  }, [sessionId]);

  // 학습계획 데이터 로드 (과목명 → 활용자원 매핑)
  useEffect(() => {
    const loadStudyPlans = async () => {
      try {
        const plans = await studyPlansApi.getAll(sessionId);
        const map = new Map<string, string>();

        plans.forEach(plan => {
          if (plan.subject && plan.resources) {
            map.set(plan.subject, plan.resources);
          }
        });

        setStudyPlansMap(map);
      } catch (error) {
        console.error('학습계획 로드 실패:', error);
      }
    };

    loadStudyPlans();
  }, [sessionId]);

  // 학습계획 과목 목록 추출
  const studyPlanSubjects = useMemo(() => {
    return Array.from(studyPlansMap.keys());
  }, [studyPlansMap]);

  // 학습계획 과목 선택 시 활용자료 자동채우기 핸들러
  const handleSelectFromStudyPlan = useCallback((planId: string, subject: string) => {
    const materials = studyPlansMap.get(subject);
    
    if (materials) {
      // 확인 다이얼로그 표시
      setPendingMaterialsUpdate({ planId, subject, materials });
    }
    // materials가 없으면 아무 것도 하지 않음 (과목명은 이미 onChange에서 업데이트됨)
  }, [studyPlansMap]);

  const handleConfirmMaterials = useCallback(() => {
    if (!pendingMaterialsUpdate) return;

    strategicPlansHandler.updateItem(pendingMaterialsUpdate.planId, {
      studyMaterials: pendingMaterialsUpdate.materials,
      isFromStudyPlan: true
    });

    setPendingMaterialsUpdate(null);
    toast.success('활용자료를 가져왔습니다!');
  }, [pendingMaterialsUpdate, strategicPlansHandler]);

  const handleCancelMaterials = useCallback(() => {
    setPendingMaterialsUpdate(null);
  }, []);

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

  // 전체 저장 상태
  const isSaving = isBasicInfoSaving || strategicSubjectsHandler.isSaving ||
    strategicPlansHandler.isSaving || otherSubjectsHandler.isSaving ||
    examScopesHandler.isSaving;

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
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold">현재 내신 성적</h3>
                  <AutoSaveIndicator isSaving={strategicSubjectsHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500 font-normal">과목별 성적을 입력해주세요</p>
              </div>
            </CardTitle>
            <div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
              {isEditMode && (
                <Button
                  onClick={() => strategicSubjectsHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center justify-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* 학년/학기/교육단계 */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
            <div className="flex items-center justify-center mb-3 relative">
              <h4 className="text-sm font-medium text-gray-700">기본 정보</h4>
              {isEditMode && (
                <div className="absolute right-0">
                  <AutoSaveIndicator isSaving={isBasicInfoSaving} />
                </div>
              )}
            </div>
            <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:justify-center sm:gap-3">
              <div className="flex flex-col space-y-1 items-center">
                <label className="text-xs font-medium text-gray-700">학년</label>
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
                    <SelectTrigger className="w-full sm:w-24 h-9">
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
              </div>

              <div className="flex flex-col space-y-1 items-center">
                <label className="text-xs font-medium text-gray-700">학기</label>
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
                    <SelectTrigger className="w-full sm:w-24 h-9">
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
              </div>

              <div className="flex flex-col space-y-1 items-center">
                <label className="text-xs font-medium text-gray-700">교육단계</label>
                {isEditMode ? (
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
                ) : (
                  <div className="text-sm font-medium">
                    {EDUCATION_LEVELS.find(l => l.value === educationLevel)?.label || '초등학생'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 데스크톱 테이블 뷰 - 2열 레이아웃 */}
          <div className="hidden md:grid md:grid-cols-2 gap-4">
            {/* 왼쪽 테이블 */}
            <div className="overflow-x-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow className="bg-white">
                    <TableHead className="text-center font-semibold w-1/3">과목</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">점수</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">등급</TableHead>
                    {isEditMode && (
                      <TableHead className="text-center font-semibold w-auto">작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {strategicSubjectsHandler.data
                    .filter((_, index) => index % 2 === 0)
                    .map((subject) => (
                      <GradeRow
                        key={subject.id}
                        subject={subject}
                        isEditMode={isEditMode}
                        currentGradeOptions={currentGradeOptions}
                        onUpdate={strategicSubjectsHandler.updateItem}
                        onDelete={strategicSubjectsHandler.deleteItem}
                      />
                    ))}
                </TableBody>
              </Table>
            </div>

            {/* 오른쪽 테이블 */}
            <div className="overflow-x-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow className="bg-white">
                    <TableHead className="text-center font-semibold w-1/3">과목</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">점수</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">등급</TableHead>
                    {isEditMode && (
                      <TableHead className="text-center font-semibold w-auto">작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {strategicSubjectsHandler.data
                    .filter((_, index) => index % 2 === 1)
                    .map((subject) => (
                      <GradeRow
                        key={subject.id}
                        subject={subject}
                        isEditMode={isEditMode}
                        currentGradeOptions={currentGradeOptions}
                        onUpdate={strategicSubjectsHandler.updateItem}
                        onDelete={strategicSubjectsHandler.deleteItem}
                      />
                    ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block md:hidden space-y-3">
            {strategicSubjectsHandler.data.map((subject) => (
              <div key={subject.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
                {/* 과목 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목</div>
                  {isEditMode ? (
                    <SubjectSelect
                      value={subject.subjectName}
                      onChange={(value) => strategicSubjectsHandler.updateItem(subject.id, { subjectName: value })}
                      placeholder="과목"
                      className="w-full max-w-[190px] text-sm text-center h-9"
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
                        score: e.target.value || null
                      })}
                      placeholder="점수"
                      className="w-full max-w-[190px] text-sm text-center h-9 border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
                      maxLength={3}
                    />
                  ) : (
                    <div className="text-sm">{subject.score ?? '-'}</div>
                  )}
                </div>

                {/* 등급 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">등급</div>
                  {isEditMode ? (
                    <Select
                      value={subject.gradeLevel || undefined}
                      onValueChange={(value) => {
                        strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: value });
                      }}
                    >
                      <SelectTrigger className="h-8 w-[100px]">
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
                    <div className="text-sm font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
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
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold">전략과목 선정하기</h3>
                  <AutoSaveIndicator isSaving={strategicPlansHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500 font-normal">우선순위별로 전략과목을 선정해주세요</p>
              </div>
            </CardTitle>
            <div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
              {isEditMode && (
                <Button
                  onClick={handleStrategicPlanAdd}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden md:block overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[130px]">구분</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">순위</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">과목</TableHead>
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
                  <StrategicRow
                    key={plan.id}
                    plan={plan}
                    isEditMode={isEditMode}
                    currentGradeOptions={currentGradeOptions}
                    onUpdate={handleStrategicPlanUpdate}
              onDelete={handleStrategicPlanDelete}
              studyPlanSubjects={studyPlanSubjects}
              onSelectFromStudyPlan={handleSelectFromStudyPlan}
                  />
                ))}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block md:hidden space-y-3">
            {strategicPlansHandler.data.map((plan) => (
              <div key={plan.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
                {/* 구분 (전략 과목) */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">구분</div>
                  {isEditMode ? (
                    <Select
                      value={plan.strategicSubject}
                      onValueChange={(value) => handleStrategicPlanUpdate(plan.id, { strategicSubject: value })}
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

                {/* 순위 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">순위</div>
                  {isEditMode ? (
                    <Select
                      value={plan.rankOrder.toString()}
                      onValueChange={(value) => handleStrategicPlanUpdate(plan.id, { rankOrder: parseInt(value) })}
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

                {/* 과목 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목</div>
                  {isEditMode ? (
                    <div className="flex items-center gap-1">
                      <div className="flex-1">
                        <SubjectSelect
                          value={plan.subjectName}
                          onChange={(value) => handleStrategicPlanUpdate(plan.id, { subjectName: value, isFromStudyPlan: false })}
                          onSelectFromStudyPlan={(subject) => handleSelectFromStudyPlan(plan.id, subject)}
                          studyPlanSubjects={studyPlanSubjects}
                          placeholder="과목"
                          className="w-full h-9"
                        />
                      </div>
                      {plan.isFromStudyPlan && (
                        <Link2 className="h-3.5 w-3.5 text-primary-600 flex-shrink-0" title="학습계획에서 가져온 과목" />
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <span className="text-sm">{plan.subjectName || '-'}</span>
                      {plan.isFromStudyPlan && (
                        <Link2 className="h-3.5 w-3.5 text-primary-600 flex-shrink-0" title="학습계획에서 가져온 과목" />
                      )}
                    </div>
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
                      onClick={() => handleStrategicPlanDelete(plan.id)}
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
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold">기타 과목</h3>
                  <AutoSaveIndicator isSaving={otherSubjectsHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500 font-normal">전략과목 외의 다른 과목들을 입력해주세요</p>
              </div>
            </CardTitle>
            <div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
              {isEditMode && (
                <Button
                  onClick={() => otherSubjectsHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* 데스크톱 테이블 뷰 - 2열 레이아웃 */}
          <div className="hidden md:grid md:grid-cols-2 gap-4">
            {/* 왼쪽 테이블 */}
            <div className="overflow-x-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow className="bg-white">
                    <TableHead className="text-center font-semibold w-1/3">과목</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">점수</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">등급</TableHead>
                    {isEditMode && (
                      <TableHead className="text-center font-semibold w-auto">작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {otherSubjectsHandler.data
                    .filter((_, index) => index % 2 === 0)
                    .map((subject) => (
                      <OtherSubjectRow
                        key={subject.id}
                        subject={subject}
                        isEditMode={isEditMode}
                        currentGradeOptions={currentGradeOptions}
                        onUpdate={otherSubjectsHandler.updateItem}
                        onDelete={otherSubjectsHandler.deleteItem}
                      />
                    ))}
                </TableBody>
              </Table>
            </div>

            {/* 오른쪽 테이블 */}
            <div className="overflow-x-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow className="bg-white">
                    <TableHead className="text-center font-semibold w-1/3">과목</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">점수</TableHead>
                    <TableHead className="text-center font-semibold w-1/3">등급</TableHead>
                    {isEditMode && (
                      <TableHead className="text-center font-semibold w-auto">작업</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {otherSubjectsHandler.data
                    .filter((_, index) => index % 2 === 1)
                    .map((subject) => (
                      <OtherSubjectRow
                        key={subject.id}
                        subject={subject}
                        isEditMode={isEditMode}
                        currentGradeOptions={currentGradeOptions}
                        onUpdate={otherSubjectsHandler.updateItem}
                        onDelete={otherSubjectsHandler.deleteItem}
                      />
                    ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block md:hidden space-y-3">
            {otherSubjectsHandler.data.map((subject) => (
              <div key={subject.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
                {/* 과목 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">과목</div>
                  {isEditMode ? (
                    <Input
                      value={subject.subjectName}
                      onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
                      placeholder="과목"
                      className="w-full max-w-[80px] text-sm text-center h-9 border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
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
                      className="w-full max-w-[80px] text-sm text-center h-9 border-gray-700 placeholder:text-gray-500 focus-visible:ring-0"
                      maxLength={3}
                    />
                  ) : (
                    <div className="text-sm">{subject.score ?? '-'}</div>
                  )}
                </div>

                {/* 등급 */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">등급</div>
                  {isEditMode ? (
                    <Select
                      value={subject.gradeLevel || undefined}
                      onValueChange={(value) => otherSubjectsHandler.updateItem(subject.id, { gradeLevel: value })}
                    >
                      <SelectTrigger className="h-8 w-[100px]">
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
                    <div className="text-sm font-medium">{subject.gradeLevel ? `${subject.gradeLevel}등급` : '-'}</div>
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
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold">예상 시험 범위</h3>
                  <AutoSaveIndicator isSaving={examScopesHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500 font-normal">과목별 예상 시험 범위를 입력해주세요</p>
              </div>
            </CardTitle>
            <div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
              {isEditMode && (
                <Button
                  onClick={() => examScopesHandler.addItem()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              )}
            </div>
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
                  <ExamScopeRow
                    key={scope.id}
                    scope={scope}
                    isEditMode={isEditMode}
                    onUpdate={examScopesHandler.updateItem}
                    onDelete={examScopesHandler.deleteItem}
                  />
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
                      placeholder="과목"
                      className="h-8 w-14"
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
      {/* 활용자료 확인 다이얼로그 */}
      <AlertDialog open={!!pendingMaterialsUpdate} onOpenChange={(open) => !open && handleCancelMaterials()}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogTitle className="text-secondary-600">
            활용자료 가져오기
          </AlertDialogTitle>
          <AlertDialogDescription>
            학습계획의 활용자원을 이 전략과목의 활용자료로 가져오시겠습니까?
          </AlertDialogDescription>
          {pendingMaterialsUpdate && (
            <div className="mt-3 p-3 bg-white rounded border border-primary-200">
              <div className="text-sm font-medium text-gray-700 mb-1">과목: {pendingMaterialsUpdate.subject}</div>
              <div className="text-sm text-gray-600">{pendingMaterialsUpdate.materials}</div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelMaterials}>
              취소
            </AlertDialogCancel>
            <AlertDialogAction 
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleConfirmMaterials}
            >
              가져오기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
