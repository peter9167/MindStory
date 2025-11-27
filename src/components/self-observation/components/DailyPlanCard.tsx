'use client';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { PublisherSelect } from '@/components/ui/publisher-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TextbookSelect } from '@/components/ui/textbook-select';
import { TimePicker } from '@/components/ui/time-picker';
import { getMiraenTextbooksBySubject } from '@/lib/data/miraen-textbooks';
import { formatMinutesToTimeString } from '@/lib/time-utils';
import type { DailyPlan } from '@/types/monthly-plan';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Download, FileText, GripVertical, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';

// 학습내용 구분자 및 상수
const LEARNING_CONTENT_DELIMITER = ' > ';
const LEARNING_CONTENT_DIRECT_INPUT = '__LEARNING_CONTENT_DIRECT_INPUT__';

interface ParsedLearningContent {
  unit?: string;
  lesson?: string;
}

const buildLearningContentValue = (unit?: string, lesson?: string) => {
  if (unit && lesson) return `${unit}${LEARNING_CONTENT_DELIMITER}${lesson}`;
  if (unit) return unit;
  return '';
};

const parseLearningContentValue = (
  value: string | null | undefined,
  units: { name: string; lessons: string[] }[]
): ParsedLearningContent => {
  if (!value) return {};

  const [rawUnit, rawLesson] = value.split(LEARNING_CONTENT_DELIMITER).map(part => part.trim());
  const matchedUnit = units.find(unit => unit.name === rawUnit);
  if (!matchedUnit) {
    return {};
  }

  const matchedLesson = rawLesson && matchedUnit.lessons.includes(rawLesson) ? rawLesson : undefined;

  return {
    unit: matchedUnit.name,
    lesson: matchedLesson
  };
};

// 일일 계획 테이블 컬럼 너비
const COLUMN_WIDTHS = {
  order: 'w-[60px]',
  subject: 'w-[70px]',
  textbook: 'w-[150px]',
  publisher: 'w-[100px]',
  learningContent: 'w-[170px]',
  studyChapters: 'w-[75px]',
  studyPages: 'w-[75px]',
  startTime: 'w-[85px]',
  endTime: 'w-[85px]',
  category: 'w-[85px]',
  actions: 'w-[100px]',
};

interface DailyPlanCardProps {
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // 요일 (월, 화, ...)
  dailyPlans: DailyPlan[];
  onAddPlan: () => void;
  onRemovePlan: (planId: string) => void;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onOpenDetail: (plan: DailyPlan) => void;
  onOpenQuiz: (plan: DailyPlan) => void;
  onReorder?: (plans: DailyPlan[]) => void;
  onCopyFromWeekly?: () => void;
  isManualCopying?: boolean;
  isEditMode?: boolean;
  isSaving?: boolean;
  lastSaved?: Date | null;
}

// AI 문제 생성 가능 여부 확인
const canGenerateQuiz = (plan: DailyPlan): boolean => {
  // 모든 필수 필드 체크
  const hasSubject = !!(plan.subject && plan.subject.trim() !== '');
  const hasTextbook = !!(plan.textbook && plan.textbook.trim() !== '');
  const hasPublisher = !!(plan.publisher && plan.publisher.trim() !== '');
  const hasLearningContent = !!(plan.learningContent && plan.learningContent.trim() !== '');
  const hasSelfStudyStory = !!(plan.selfStudyStory && plan.selfStudyStory.trim() !== '');
  const hasCoreTalk = !!(plan.coreTalk && plan.coreTalk.trim() !== '');

  return hasSubject && hasTextbook && hasPublisher && hasLearningContent && hasSelfStudyStory && hasCoreTalk;
};

// AI 문제 생성 불가 이유 반환
const getQuizDisabledReason = (plan: DailyPlan): string => {
  const missing: string[] = [];
  if (!plan.subject || plan.subject.trim() === '') missing.push('과목');
  if (!plan.textbook || plan.textbook.trim() === '') missing.push('교재명');
  if (!plan.publisher || plan.publisher.trim() === '') missing.push('출판사');
  if (!plan.learningContent || plan.learningContent.trim() === '') missing.push('학습내용');
  if (!plan.selfStudyStory || plan.selfStudyStory.trim() === '') missing.push('SSS');
  if (!plan.coreTalk || plan.coreTalk.trim() === '') missing.push('핵심talk');

  if (missing.length === 0) return '';
  return `입력 필요: ${missing.join(', ')}`;
};

// 드래그 가능한 일일 계획 행 (데스크탑)
function DraggableDailyPlanRow({
  plan,
  index,
  isEditMode,
  onUpdatePlan,
  onRemovePlan,
  onOpenDetail,
  onOpenQuiz,
  customLearningContentRows,
  setCustomLearningContentRows,
  directInputLockedRows,
  setDirectInputLockedRows,
  localSubjects,
  setLocalSubjects
}: {
  plan: DailyPlan;
  index: number;
  isEditMode: boolean;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onRemovePlan: (planId: string) => void;
  onOpenDetail: (plan: DailyPlan) => void;
  onOpenQuiz: (plan: DailyPlan) => void;
  customLearningContentRows: Record<string, boolean>;
  setCustomLearningContentRows: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  directInputLockedRows: Record<string, boolean>;
  setDirectInputLockedRows: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  localSubjects: Record<string, string>;
  setLocalSubjects: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: plan.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  // 교재 및 학습내용 옵션 계산
  const effectiveSubject = localSubjects[plan.id] ?? plan.subject;
  const miraenTextbooks = getMiraenTextbooksBySubject(effectiveSubject);
  const textbookOptions = miraenTextbooks.map(book => book.name);
  const publisherOptions = Array.from(
    new Set(miraenTextbooks.map(book => book.publisher))
  );
  const selectedBook = miraenTextbooks.find(book => book.name === plan.textbook);
  const availableUnits = selectedBook?.units ?? [];
  const unitOptions = availableUnits.map(unit => unit.name);
  const parsedLearningContent = parseLearningContentValue(plan.learningContent, availableUnits);
  const hasPresetUnits = unitOptions.length > 0;
  const isCustomInput = customLearningContentRows[plan.id] || false;
  const selectValue = parsedLearningContent.unit || undefined;
  const selectedUnitForLessons = parsedLearningContent.unit;
  const selectedLesson = parsedLearningContent.lesson;
  const lessonOptions = availableUnits.find(u => u.name === selectedUnitForLessons)?.lessons ?? [];
  const learningContentValue = plan.learningContent || '';

  return (
    <tr ref={setNodeRef} style={style} className={`hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0 ${isDragging ? 'z-50' : ''}`}>
      {/* 순서 (드래그 핸들 포함) */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.order}`}>
        <div className="flex items-center justify-center gap-1">
          {isEditMode && (
            <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
              <GripVertical className="h-3 w-3 text-gray-400 hover:text-gray-600" />
            </div>
          )}
          <span className="text-xs">{index + 1}</span>
        </div>
      </TableCell>

      {/* 과목 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.subject}`}>
        {isEditMode ? (
          <SubjectSelect
            value={plan.subject}
            onChange={(value) => {
              setLocalSubjects(prev => ({ ...prev, [plan.id]: value }));
              onUpdatePlan(plan.id, 'subject', value);
            }}
            placeholder="과목"
            className="w-full text-center text-xs h-9"
          />
        ) : (
          <span className="text-xs">{plan.subject}</span>
        )}
      </TableCell>

      {/* 교재명 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.textbook}`}>
        {isEditMode ? (
          <TextbookSelect
            value={plan.textbook || ''}
            onChange={(value) => {
              const updates: Partial<DailyPlan> = { textbook: value };
              const matchedBook = miraenTextbooks.find(book => book.name === value);
              if (matchedBook) {
                updates.publisher = matchedBook.publisher;
                updates.learningContent = '';
                setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: false }));
              } else {
                setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: true }));
              }
              // Update all changed fields
              Object.entries(updates).forEach(([field, val]) => {
                onUpdatePlan(plan.id, field, val);
              });
            }}
            placeholder={textbookOptions.length > 0 ? '교재 선택' : '교재명 입력'}
            className="h-9 w-full"
            options={textbookOptions}
            disabled={!effectiveSubject}
            isDirectInputLocked={directInputLockedRows[plan.id] || false}
            onDirectInputSelected={() => setDirectInputLockedRows(prev => ({ ...prev, [plan.id]: true }))}
          />
        ) : (
          <div className="text-xs text-center truncate px-2" title={plan.textbook || '-'}>
            {plan.textbook || '-'}
          </div>
        )}
      </TableCell>

      {/* 출판사 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.publisher}`}>
        {isEditMode ? (
          <PublisherSelect
            value={plan.publisher || ''}
            onChange={(value) => onUpdatePlan(plan.id, 'publisher', value)}
            placeholder={publisherOptions.length > 0 ? '출판사 선택' : '출판사 입력'}
            className="h-9 w-full"
            options={publisherOptions}
            disabled={!plan.textbook}
          />
        ) : (
          <div className="text-xs text-center truncate px-2" title={plan.publisher || '-'}>
            {plan.publisher || '-'}
          </div>
        )}
      </TableCell>

      {/* 학습내용 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.learningContent}`}>
        {isEditMode ? (
          hasPresetUnits && !isCustomInput ? (
            <div className="space-y-1.5">
              <Select
                value={selectValue}
                onValueChange={(unitName) => {
                  if (unitName === LEARNING_CONTENT_DIRECT_INPUT) {
                    setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: true }));
                    onUpdatePlan(plan.id, 'learningContent', '');
                    return;
                  }
                  setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: false }));
                  onUpdatePlan(plan.id, 'learningContent', unitName);
                }}
                disabled={!plan.textbook}
              >
                <SelectTrigger className="h-9 w-full text-xs justify-center [&>span]:truncate [&>span]:block border-gray-700 focus-visible:ring-0 data-[placeholder]:text-gray-500">
                  <SelectValue placeholder="대단원 선택" />
                </SelectTrigger>
                <SelectContent>
                  {unitOptions.map(unit => (
                    <SelectItem key={unit} value={unit}>
                      {unit}
                    </SelectItem>
                  ))}
                  <SelectItem value={LEARNING_CONTENT_DIRECT_INPUT}>
                    직접 입력
                  </SelectItem>
                </SelectContent>
              </Select>

              {selectedUnitForLessons && lessonOptions.length > 0 && (
                <Select
                  value={selectedLesson || undefined}
                  onValueChange={(lessonName) => {
                    const newValue = buildLearningContentValue(selectedUnitForLessons, lessonName);
                    onUpdatePlan(plan.id, 'learningContent', newValue);
                  }}
                  disabled={!plan.textbook}
                >
                  <SelectTrigger className="h-9 w-full text-xs justify-center [&>span]:truncate [&>span]:block border-gray-700 focus-visible:ring-0 data-[placeholder]:text-gray-500">
                    <SelectValue placeholder="중단원 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {lessonOptions.map(lesson => (
                      <SelectItem key={lesson} value={lesson}>
                        {lesson}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ) : (
            <DebouncedInput
              value={learningContentValue}
              onChange={(value) => onUpdatePlan(plan.id, 'learningContent', value)}
              placeholder="학습내용을 입력하세요"
              className="h-9 text-center text-xs w-full border-gray-700 focus-visible:ring-0 placeholder:text-gray-500"
              disabled={!plan.textbook}
              debounceMs={1000}
            />
          )
        ) : (
          <div className="text-xs text-center truncate px-2" title={plan.learningContent || '-'}>
            {plan.learningContent || '-'}
          </div>
        )}
      </TableCell>

      {/* 시작시간 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.startTime}`}>
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.startTime ?? null}
              onChange={(value) => onUpdatePlan(plan.id, 'startTime', value)}
              minuteStep={5}
              placeholder="시작 시간"
              size="sm"
              width="w-full"
              className="!text-xs"
            />
          </div>
        ) : (
          <div className="text-xs">
            {plan.startTime !== null
              ? formatMinutesToTimeString(plan.startTime)
              : '-'}
          </div>
        )}
      </TableCell>

      {/* 끝시간 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.endTime}`}>
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.endTime ?? null}
              onChange={(value) => onUpdatePlan(plan.id, 'endTime', value)}
              minuteStep={5}
              placeholder="종료 시간"
              size="sm"
              width="w-full"
              className="!text-xs"
            />
          </div>
        ) : (
          <div className="text-xs">
            {plan.endTime !== null
              ? formatMinutesToTimeString(plan.endTime)
              : '-'}
          </div>
        )}
      </TableCell>

      {/* 성취 만족도 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.category}`}>
        {isEditMode ? (
          <div className="flex justify-center">
            <Select
              value={plan.numberScore?.toString() || ''}
              onValueChange={(value) => onUpdatePlan(plan.id, 'numberScore', value ? parseInt(value) : null)}
            >
              <SelectTrigger className="h-9 w-[65px] text-xs">
                <SelectValue placeholder="-" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((score) => (
                  <SelectItem key={score} value={score.toString()}>
                    {score}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="text-xs">
            {plan.numberScore ?? '-'}
          </div>
        )}
      </TableCell>

      {/* 상세보기/AI문제/삭제 버튼 */}
      {isEditMode && (
        <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.actions}`}>
          <div className="flex justify-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenDetail(plan)}
              className="text-primary-600 hover:text-primary-700 hover:bg-primary-50 h-9 w-9 p-0"
              title="상세보기"
            >
              <FileText className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenQuiz(plan)}
              disabled={!canGenerateQuiz(plan)}
              className="text-purple-500 hover:text-purple-600 hover:bg-purple-50 h-9 w-9 p-0 disabled:opacity-40"
              title={canGenerateQuiz(plan) ? "AI 문제" : getQuizDisabledReason(plan)}
            >
              <Sparkles className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!confirm('해당 계획을 삭제하시겠습니까?')) return;
                onRemovePlan(plan.id);
              }}
              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      )}
      {!isEditMode && (
        <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.actions}`}>
          <div className="flex justify-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenDetail(plan)}
              className="text-primary-600 hover:text-primary-700 hover:bg-primary-50 h-9 w-9 p-0"
              title="상세보기"
            >
              <FileText className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenQuiz(plan)}
              disabled={!canGenerateQuiz(plan)}
              className="text-purple-500 hover:text-purple-600 hover:bg-purple-50 h-9 w-9 p-0 disabled:opacity-40"
              title={canGenerateQuiz(plan) ? "AI 문제" : getQuizDisabledReason(plan)}
            >
              <Sparkles className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      )}
    </tr>
  );
}

export default function DailyPlanCard({
  date,
  dayOfWeek,
  dailyPlans,
  onAddPlan,
  onRemovePlan,
  onUpdatePlan,
  onOpenDetail,
  onOpenQuiz,
  onReorder,
  onCopyFromWeekly,
  isManualCopying = false,
  isEditMode = true,
  isSaving = false,
  lastSaved = null,
}: DailyPlanCardProps) {
  // 학습내용 직접 입력 모드 추적
  const [customLearningContentRows, setCustomLearningContentRows] = useState<Record<string, boolean>>({});
  // 교재명 직접입력 잠금 추적
  const [directInputLockedRows, setDirectInputLockedRows] = useState<Record<string, boolean>>({});
  // 과목 로컬 상태 (즉시 UI 반영용)
  const [localSubjects, setLocalSubjects] = useState<Record<string, string>>({});

  // 학습 태도 항목 정의
  const learningAttitudes = [
    { key: 'previewScore', label: '예습' },
    { key: 'noteScore', label: '필기' },
    { key: 'reviewScore', label: '복습' },
    { key: 'understandingScore', label: '이해' },
    { key: 'memoryScore', label: '기억' },
    { key: 'mediaScore', label: '미디어' },
  ];

  // 센서 설정
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  // 드래그 종료 핸들러
  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (!over || active.id === over.id || !onReorder) {
      return;
    }

    const oldIndex = dailyPlans.findIndex((plan) => plan.id === active.id);
    const newIndex = dailyPlans.findIndex((plan) => plan.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    // arrayMove 함수
    const arrayMove = (array: DailyPlan[], from: number, to: number) => {
      const newArray = [...array];
      const item = newArray.splice(from, 1)[0];
      newArray.splice(to, 0, item);
      return newArray;
    };

    const reorderedPlans = arrayMove(dailyPlans, oldIndex, newIndex);
    onReorder(reorderedPlans);
  };

  // 날짜 포맷 (MM월 DD일)
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    return `${month}월 ${day}일`;
  };

  return (
    <div className="mb-6 space-y-4">
      {/* 학습 태도 (항상 표시) */}
      {isEditMode && (
        <div className="p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
          {/* 헤더 */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <div className="w-1 h-5 bg-primary-600 rounded-full" />
                <h4 className="text-sm font-semibold text-gray-800">학습 태도</h4>
              </div>
              <span className="text-xs text-gray-500">(1-5점)</span>
            </div>
            {/* 저장 상태 */}
            <AutoSaveIndicator isSaving={isSaving} lastSaved={lastSaved} />
          </div>

          {/* 점수 입력 */}
          <div className="flex items-center justify-center flex-wrap gap-3">
            {learningAttitudes.map((attitude) => (
              <div key={attitude.key} className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-700 px-2 py-0.5 bg-gray-100 rounded">
                  {attitude.label}
                </label>
                <Select
                  value={dailyPlans.length > 0 && dailyPlans[0] ? ((dailyPlans[0][attitude.key as keyof DailyPlan] as number)?.toString() || '') : ''}
                  onValueChange={(value) => {
                    dailyPlans.forEach(plan => {
                      onUpdatePlan(plan.id, attitude.key, value ? parseInt(value) : null);
                    });
                  }}
                >
                  <SelectTrigger className="h-9 w-[65px] hover:border-primary-400 transition-colors">
                    <SelectValue placeholder="-" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <SelectItem key={score} value={score.toString()}>
                        {score}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 헤더: 버튼들 (데스크톱/모바일 통합) */}
      {/* 데스크톱 */}
      <div className="hidden md:flex items-center justify-end gap-2">
        {isEditMode && onCopyFromWeekly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCopyFromWeekly}
            disabled={isManualCopying}
            className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
          >
            {isManualCopying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                가져오는 중...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-1" />
                주간 계획에서 가져오기
              </>
            )}
          </Button>
        )}
        {isEditMode && (
          <Button type="button" size="sm" onClick={onAddPlan}>
            <Plus className="w-4 h-4 mr-1" />
            과목 추가
          </Button>
        )}
      </div>

      {/* 모바일 */}
      <div className="md:hidden flex flex-col gap-2">
        {isEditMode && onCopyFromWeekly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCopyFromWeekly}
            disabled={isManualCopying}
            className="flex items-center justify-center gap-1.5 w-full bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
          >
            {isManualCopying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                가져오는 중...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                주간 계획에서 가져오기
              </>
            )}
          </Button>
        )}
        {isEditMode && (
          <Button
            type="button"
            size="sm"
            onClick={onAddPlan}
            className="flex items-center justify-center gap-1.5 w-full"
          >
            <Plus className="w-4 h-4" />
            과목 추가
          </Button>
        )}
      </div>

      {/* 데스크톱 테이블 뷰 (항상 표시) */}
      <div className="hidden md:block border border-gray-300 rounded-md overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Table className="table-fixed text-xs">
            <TableHeader className="[&_tr]:border-0">
              <TableRow className="bg-[#3d7a5e]">
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.order}`}>순서</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.subject}`}>과목</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.textbook}`}>교재명</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.publisher}`}>출판사</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.learningContent}`}>학습내용</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.startTime}`}>시작시간</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.endTime}`}>끝시간</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.category}`}>성취 만족도</TableHead>
                <TableHead className={`text-center font-semibold text-white py-3.5 p-1 ${COLUMN_WIDTHS.actions}`}>작업</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dailyPlans.length > 0 ? (
                <SortableContext
                  items={dailyPlans.map(plan => plan.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {dailyPlans.map((plan, index) => (
                    <DraggableDailyPlanRow
                      key={plan.id}
                      plan={plan}
                      index={index}
                      isEditMode={isEditMode}
                      onUpdatePlan={onUpdatePlan}
                      onRemovePlan={onRemovePlan}
                      onOpenDetail={onOpenDetail}
                      onOpenQuiz={onOpenQuiz}
                      customLearningContentRows={customLearningContentRows}
                      setCustomLearningContentRows={setCustomLearningContentRows}
                      directInputLockedRows={directInputLockedRows}
                      setDirectInputLockedRows={setDirectInputLockedRows}
                      localSubjects={localSubjects}
                      setLocalSubjects={setLocalSubjects}
                    />
                  ))}
                </SortableContext>
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-gray-500 text-xs py-4">
                    {isEditMode ? '과목이 없습니다. 과목 추가 버튼을 클릭하세요.' : '과목이 없습니다.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </DndContext>
      </div>

      {/* 모바일 카드 뷰 */}
      {dailyPlans.length > 0 ? (
        <div className="md:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
          {dailyPlans.map((plan, index) => {
            // 교재 및 학습내용 옵션 계산 (mobile view)
            const effectiveSubject = localSubjects[plan.id] ?? plan.subject;
            const miraenTextbooks = getMiraenTextbooksBySubject(effectiveSubject);
            const textbookOptions = miraenTextbooks.map(book => book.name);
            const publisherOptions = Array.from(
              new Set(miraenTextbooks.map(book => book.publisher))
            );
            const selectedBook = miraenTextbooks.find(book => book.name === plan.textbook);
            const availableUnits = selectedBook?.units ?? [];
            const unitOptions = availableUnits.map(unit => unit.name);
            const parsedLearningContent = parseLearningContentValue(plan.learningContent, availableUnits);
            const hasPresetUnits = unitOptions.length > 0;
            const isCustomInput = customLearningContentRows[plan.id] || false;
            const selectValue = parsedLearningContent.unit || undefined;
            const selectedUnitForLessons = parsedLearningContent.unit;
            const selectedLesson = parsedLearningContent.lesson;
            const lessonOptions = availableUnits.find(u => u.name === selectedUnitForLessons)?.lessons ?? [];
            const learningContentValue = plan.learningContent || '';

            return (
              <div key={plan.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-300">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-base font-bold text-gray-800">과목 {index + 1}</div>
                  {isEditMode && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (!confirm('해당 계획을 삭제하시겠습니까?')) return;
                        onRemovePlan(plan.id);
                      }}
                      className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                      title="삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="space-y-2 sm:space-y-3">
                  {/* 과목 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">과목</Label>
                    {isEditMode ? (
                      <SubjectSelect
                        value={plan.subject}
                        onChange={(value) => {
                          setLocalSubjects(prev => ({ ...prev, [plan.id]: value }));
                          onUpdatePlan(plan.id, 'subject', value);
                        }}
                        placeholder="과목"
                        className="h-9 text-sm text-center w-full justify-center"
                      />
                    ) : (
                      <div className="text-sm text-gray-900 font-medium text-center">{plan.subject}</div>
                    )}
                  </div>

                  {/* 교재명 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">교재명</Label>
                    {isEditMode ? (
                      <TextbookSelect
                        value={plan.textbook || ''}
                        onChange={(value) => {
                          const updates: Partial<DailyPlan> = { textbook: value };
                          const matchedBook = miraenTextbooks.find(book => book.name === value);
                          if (matchedBook) {
                            updates.publisher = matchedBook.publisher;
                            updates.learningContent = '';
                            setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: false }));
                          } else {
                            setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: true }));
                          }
                          // Update all changed fields
                          Object.entries(updates).forEach(([field, val]) => {
                            onUpdatePlan(plan.id, field, val);
                          });
                        }}
                        placeholder={textbookOptions.length > 0 ? '교재 선택' : '교재명 입력'}
                        className="h-9 w-full text-sm"
                        options={textbookOptions}
                        disabled={!effectiveSubject}
                        isDirectInputLocked={directInputLockedRows[plan.id] || false}
                        onDirectInputSelected={() => setDirectInputLockedRows(prev => ({ ...prev, [plan.id]: true }))}
                      />
                    ) : (
                      <div className="text-sm text-gray-900 font-medium text-center">{plan.textbook || '-'}</div>
                    )}
                  </div>

                  {/* 출판사 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">출판사</Label>
                    {isEditMode ? (
                      <PublisherSelect
                        value={plan.publisher || ''}
                        onChange={(value) => onUpdatePlan(plan.id, 'publisher', value)}
                        placeholder={publisherOptions.length > 0 ? '출판사 선택' : '출판사 입력'}
                        className="h-9 w-full text-sm"
                        options={publisherOptions}
                        disabled={!plan.textbook}
                      />
                    ) : (
                      <div className="text-sm text-gray-900 font-medium text-center">{plan.publisher || '-'}</div>
                    )}
                  </div>

                  {/* 학습내용 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">학습내용</Label>
                    {isEditMode ? (
                      hasPresetUnits && !isCustomInput ? (
                        <div className="space-y-1.5">
                          <Select
                            value={selectValue}
                            onValueChange={(unitName) => {
                              if (unitName === LEARNING_CONTENT_DIRECT_INPUT) {
                                setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: true }));
                                onUpdatePlan(plan.id, 'learningContent', '');
                                return;
                              }
                              setCustomLearningContentRows(prev => ({ ...prev, [plan.id]: false }));
                              onUpdatePlan(plan.id, 'learningContent', unitName);
                            }}
                            disabled={!plan.textbook}
                          >
                            <SelectTrigger className="h-9 w-full text-sm justify-center [&>span]:truncate [&>span]:block border-gray-700 focus-visible:ring-0 data-[placeholder]:text-gray-500">
                              <SelectValue placeholder="대단원 선택" />
                            </SelectTrigger>
                            <SelectContent>
                              {unitOptions.map(unit => (
                                <SelectItem key={unit} value={unit}>
                                  {unit}
                                </SelectItem>
                              ))}
                              <SelectItem value={LEARNING_CONTENT_DIRECT_INPUT}>
                                직접 입력
                              </SelectItem>
                            </SelectContent>
                          </Select>

                          {selectedUnitForLessons && lessonOptions.length > 0 && (
                            <Select
                              value={selectedLesson || undefined}
                              onValueChange={(lessonName) => {
                                const newValue = buildLearningContentValue(selectedUnitForLessons, lessonName);
                                onUpdatePlan(plan.id, 'learningContent', newValue);
                              }}
                              disabled={!plan.textbook}
                            >
                              <SelectTrigger className="h-9 w-full text-sm justify-center [&>span]:truncate [&>span]:block border-gray-700 focus-visible:ring-0 data-[placeholder]:text-gray-500">
                                <SelectValue placeholder="중단원 선택" />
                              </SelectTrigger>
                              <SelectContent>
                                {lessonOptions.map(lesson => (
                                  <SelectItem key={lesson} value={lesson}>
                                    {lesson}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      ) : (
                        <DebouncedInput
                          value={learningContentValue}
                          onChange={(value) => onUpdatePlan(plan.id, 'learningContent', value)}
                          placeholder="학습내용을 입력하세요"
                          className="h-9 text-sm text-center w-full border-gray-700 focus-visible:ring-0 placeholder:text-gray-500"
                          disabled={!plan.textbook}
                          debounceMs={1000}
                        />
                      )
                    ) : (
                      <div className="text-sm text-gray-900 font-medium text-center">{plan.learningContent || '-'}</div>
                    )}
                  </div>

                  {/* 시작시간 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">시작시간</Label>
                    {isEditMode ? (
                      <TimePicker
                        value={plan.startTime ?? null}
                        onChange={(value) => onUpdatePlan(plan.id, 'startTime', value)}
                        minuteStep={5}
                        placeholder="시작 시간"
                        size="md"
                        width="w-full"
                      />
                    ) : (
                      <div className="text-sm text-gray-900 font-medium">
                        {plan.startTime !== null
                          ? formatMinutesToTimeString(plan.startTime)
                          : '-'}
                      </div>
                    )}
                  </div>

                  {/* 끝시간 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">끝시간</Label>
                    {isEditMode ? (
                      <TimePicker
                        value={plan.endTime ?? null}
                        onChange={(value) => onUpdatePlan(plan.id, 'endTime', value)}
                        minuteStep={5}
                        placeholder="끝 시간"
                        size="md"
                        width="w-full"
                      />
                    ) : (
                      <div className="text-sm text-gray-900 font-medium">
                        {plan.endTime !== null
                          ? formatMinutesToTimeString(plan.endTime)
                          : '-'}
                      </div>
                    )}
                  </div>

                  {/* 성취 만족도 */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">성취 만족도</Label>
                    {isEditMode ? (
                      <Select
                        value={plan.numberScore?.toString() || ''}
                        onValueChange={(value) => onUpdatePlan(plan.id, 'numberScore', value ? parseInt(value) : null)}
                      >
                        <SelectTrigger className="h-9 w-full text-sm">
                          <SelectValue placeholder="-" />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map((score) => (
                            <SelectItem key={score} value={score.toString()}>
                              {score}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="text-sm text-gray-900 font-medium">{plan.numberScore ?? '-'}</div>
                    )}
                  </div>

                  {/* 상세보기 / AI문제 버튼 */}
                  <div className="pt-2 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenDetail(plan)}
                      className="flex-1 h-9"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      상세보기
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenQuiz(plan)}
                      disabled={!canGenerateQuiz(plan)}
                      className="flex-1 h-9 disabled:opacity-40 text-purple-600 border-purple-300 hover:bg-purple-50 hover:border-purple-400"
                      title={canGenerateQuiz(plan) ? "AI 문제" : getQuizDisabledReason(plan)}
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      AI문제
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="md:hidden text-center py-4 text-gray-500">
          <p className="text-sm">과목이 없습니다.</p>
          {isEditMode && <p className="text-xs mt-1">과목 추가 버튼을 클릭하세요.</p>}
        </div>
      )}
    </div>
  );
}
