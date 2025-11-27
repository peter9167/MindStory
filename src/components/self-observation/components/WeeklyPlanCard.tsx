'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TimePicker } from '@/components/ui/time-picker';
import { Input } from '@/components/ui/input';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { SubjectSelect } from '@/components/ui/subject-select';
import { TextbookSelect } from '@/components/ui/textbook-select';
import { PublisherSelect } from '@/components/ui/publisher-select';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { parseMinutesToDate, formatMinutesToDuration, formatMinutesToTimeString } from '@/lib/time-utils';
import { getMiraenTextbooksBySubject } from '@/lib/data/miraen-textbooks';
import {
  LEARNING_CONTENT_DELIMITER,
  buildLearningContentValue,
  parseLearningContentValue,
  type ParsedLearningContent
} from '@/lib/utils/weekly-plan-content-parser';
import type { WeeklyPlan } from '@/types/monthly-plan';
import { Plus, Trash2, GripVertical, ChevronRight } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMemo, useState } from 'react';

// 학습내용 직접 입력 상수
const LEARNING_CONTENT_DIRECT_INPUT = '__LEARNING_CONTENT_DIRECT_INPUT__';

// 주간 계획 테이블 컬럼 너비
const COLUMN_WIDTHS = {
  order: 'w-[60px]',         // 순서 (드래그 포함)
  subject: 'w-[70px]',
  textbook: 'w-[150px]',
  publisher: 'w-[100px]',
  learningContent: 'w-[170px]',
  studyChapters: 'w-[75px]',
  studyPages: 'w-[75px]',
  allocatedDuration: 'w-[105px]',
  startTime: 'w-[85px]',
  endTime: 'w-[85px]',
  actions: 'w-[40px]',
};

interface WeeklyPlanCardProps {
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // 요일 (월, 화, ...)
  weeklyPlans: WeeklyPlan[];
  onAddSubject: () => void;
  onRemoveSubject: (planId: string) => void;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onReorder?: (plans: WeeklyPlan[]) => void;
  onNavigateToDaily?: (date: string) => void;
  isEditMode?: boolean;
  isSaving?: boolean;
  lastSaved?: Date | null;
}

// 드래그 가능한 과목 행 (데스크탑)
function DraggableSubjectRow({
  plan,
  index,
  isEditMode,
  onUpdatePlan,
  onRemoveSubject,
  customLearningContentRows,
  setCustomLearningContentRows,
  directInputLockedRows,
  setDirectInputLockedRows,
  localSubjects,
  setLocalSubjects
}: {
  plan: WeeklyPlan;
  index: number;
  isEditMode: boolean;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onRemoveSubject: (planId: string) => void;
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
              const updates: Partial<WeeklyPlan> = { textbook: value };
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

      {/* 학습단원 수 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.studyChapters}`}>
        {isEditMode ? (
          <DebouncedInput
            value={plan.studyChapters || ''}
            onChange={(value) => onUpdatePlan(plan.id, 'studyChapters', value)}
            placeholder="단원"
            className="w-full text-center text-xs h-9"
            debounceMs={1000}
          />
        ) : (
          <span className="text-xs">{plan.studyChapters || '-'}</span>
        )}
      </TableCell>

      {/* 학습쪽 수 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.studyPages}`}>
        {isEditMode ? (
          <DebouncedInput
            value={plan.studyPages || ''}
            onChange={(value) => onUpdatePlan(plan.id, 'studyPages', value)}
            placeholder="쪽"
            className="w-full text-center text-xs h-9"
            debounceMs={1000}
          />
        ) : (
          <span className="text-xs">{plan.studyPages || '-'}</span>
        )}
      </TableCell>

      {/* 할당 시간 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.allocatedDuration}`}>
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.allocatedDuration}
              onChange={(value) => onUpdatePlan(plan.id, 'allocatedDuration', value)}
              minuteStep={5}
              placeholder="시간 선택"
            />
          </div>
        ) : (
          <div className="text-xs">
            {plan.allocatedDuration !== null ? formatMinutesToDuration(plan.allocatedDuration) : '-'}
          </div>
        )}
      </TableCell>

      {/* 시작 시간 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.startTime}`}>
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.startTime}
              onChange={(value) => onUpdatePlan(plan.id, 'startTime', value)}
              minuteStep={5}
              placeholder="시작 시간"
            />
          </div>
        ) : (
          <span className="text-xs">{plan.startTime !== null ? formatMinutesToTimeString(plan.startTime) : '-'}</span>
        )}
      </TableCell>

      {/* 끝 시간 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.endTime}`}>
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.endTime}
              onChange={(value) => onUpdatePlan(plan.id, 'endTime', value)}
              minuteStep={5}
              placeholder="종료 시간"
            />
          </div>
        ) : (
          <span className="text-xs">{plan.endTime !== null ? formatMinutesToTimeString(plan.endTime) : '-'}</span>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.actions}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!confirm('해당 계획을 삭제하시겠습니까?')) return;
              onRemoveSubject(plan.id);
            }}
            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
            title="삭제"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      )}
    </tr>
  );
}

export default function WeeklyPlanCard({
  date,
  dayOfWeek,
  weeklyPlans,
  onAddSubject,
  onRemoveSubject,
  onUpdatePlan,
  onReorder,
  onNavigateToDaily,
  isEditMode = true,
  isSaving = false,
  lastSaved = null,
}: WeeklyPlanCardProps) {
  // 학습내용 직접 입력 모드 추적
  const [customLearningContentRows, setCustomLearningContentRows] = useState<Record<string, boolean>>({});
  // 교재명 직접입력 잠금 추적
  const [directInputLockedRows, setDirectInputLockedRows] = useState<Record<string, boolean>>({});
  // 과목 로컬 상태 (즉시 UI 반영용)
  const [localSubjects, setLocalSubjects] = useState<Record<string, string>>({});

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

    const oldIndex = weeklyPlans.findIndex((plan) => plan.id === active.id);
    const newIndex = weeklyPlans.findIndex((plan) => plan.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    // arrayMove 함수
    const arrayMove = (array: WeeklyPlan[], from: number, to: number) => {
      const newArray = [...array];
      const item = newArray.splice(from, 1)[0];
      newArray.splice(to, 0, item);
      return newArray;
    };

    const reorderedPlans = arrayMove(weeklyPlans, oldIndex, newIndex);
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
    <Card className="mb-2">
      <CardHeader className="pb-1">
        <div className="flex items-center justify-between">
          {/* 제목 */}
          <CardTitle className="text-sm sm:text-base md:text-lg">
            📆 {formatDate(date)} ({dayOfWeek})
          </CardTitle>
          {/* 저장 상태 */}
          {isEditMode && <AutoSaveIndicator isSaving={isSaving} lastSaved={lastSaved} />}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {/* 버튼들 */}
        {/* 데스크톱 */}
        <div className="hidden md:flex items-center justify-end gap-2">
          {onNavigateToDaily && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateToDaily(date)}
              className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
            >
              일일 계획 보기
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          )}
          {isEditMode && (
            <Button type="button" size="sm" onClick={onAddSubject}>
              <Plus className="w-4 h-4 mr-1" />
              과목 추가
            </Button>
          )}
        </div>

        {/* 모바일 */}
        <div className="md:hidden flex flex-col gap-2">
          {onNavigateToDaily && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateToDaily(date)}
              className="flex items-center justify-center gap-1.5 w-full bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
            >
              일일 계획 보기
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
          {isEditMode && (
            <Button
              type="button"
              size="sm"
              onClick={onAddSubject}
              className="flex items-center justify-center gap-1.5 w-full"
            >
              <Plus className="w-4 h-4" />
              과목 추가
            </Button>
          )}
        </div>
        {/* 데스크탑 테이블 뷰 */}
        <div className="hidden md:block overflow-x-auto border border-gray-300 rounded-md">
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
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.studyChapters}`}>단원</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.studyPages}`}>쪽</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.allocatedDuration}`}>할당시간</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 p-1 ${COLUMN_WIDTHS.startTime}`}>시작 시간</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 p-1 ${COLUMN_WIDTHS.endTime} ${isEditMode ? 'border-r border-gray-300' : ''}`}>끝 시간</TableHead>
                  {isEditMode && <TableHead className={`text-center font-semibold text-white py-3.5 p-1 ${COLUMN_WIDTHS.actions}`}>작업</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {weeklyPlans.length > 0 ? (
                  <SortableContext
                    items={weeklyPlans.map(plan => plan.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {weeklyPlans.map((plan, index) => (
                      <DraggableSubjectRow
                        key={plan.id}
                        plan={plan}
                        index={index}
                        isEditMode={isEditMode}
                        onUpdatePlan={onUpdatePlan}
                        onRemoveSubject={onRemoveSubject}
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
                    <TableCell colSpan={isEditMode ? 11 : 10} className="text-center text-gray-500 text-xs py-4">
                      {isEditMode ? '과목이 없습니다. 과목 추가 버튼을 클릭하세요.' : '과목이 없습니다.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DndContext>
        </div>

        {/* 모바일 카드 뷰 */}
        {weeklyPlans.length > 0 ? (
          <div className="md:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {weeklyPlans.map((plan, index) => {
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
                    <div className="font-semibold text-gray-900">과목 {index + 1}</div>
                    {isEditMode && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (!confirm('해당 계획을 삭제하시겠습니까?')) return;
                          onRemoveSubject(plan.id);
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
                            const updates: Partial<WeeklyPlan> = { textbook: value };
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

                    {/* 단원 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">단원</Label>
                      {isEditMode ? (
                        <DebouncedInput
                          value={plan.studyChapters || ''}
                          onChange={(value) => onUpdatePlan(plan.id, 'studyChapters', value)}
                          placeholder="단원"
                          className="h-9 text-sm text-center placeholder:text-gray-500 focus-visible:ring-0"
                          debounceMs={1000}
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium text-center">{plan.studyChapters || '-'}</div>
                      )}
                    </div>

                    {/* 쪽 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">쪽</Label>
                      {isEditMode ? (
                        <DebouncedInput
                          value={plan.studyPages || ''}
                          onChange={(value) => onUpdatePlan(plan.id, 'studyPages', value)}
                          placeholder="쪽"
                          className="h-9 text-sm text-center placeholder:text-gray-500 focus-visible:ring-0"
                          debounceMs={1000}
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium text-center">{plan.studyPages || '-'}</div>
                      )}
                    </div>

                    {/* 할당시간 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">할당시간</Label>
                      {isEditMode ? (
                        <TimePicker
                          value={plan.allocatedDuration}
                          onChange={(value) => onUpdatePlan(plan.id, 'allocatedDuration', value)}
                          minuteStep={5}
                          placeholder="시간 선택"
                          size="md"
                          width="w-full"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {plan.allocatedDuration !== null ? formatMinutesToDuration(plan.allocatedDuration) : '-'}
                        </div>
                      )}
                    </div>

                    {/* 시작 시간 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">시작 시간</Label>
                      {isEditMode ? (
                        <TimePicker
                          value={plan.startTime}
                          onChange={(value) => onUpdatePlan(plan.id, 'startTime', value)}
                          minuteStep={5}
                          placeholder="시작 시간"
                          size="md"
                          width="w-full"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {plan.startTime !== null ? formatMinutesToTimeString(plan.startTime) : '-'}
                        </div>
                      )}
                    </div>

                    {/* 끝 시간 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">끝 시간</Label>
                      {isEditMode ? (
                        <TimePicker
                          value={plan.endTime}
                          onChange={(value) => onUpdatePlan(plan.id, 'endTime', value)}
                          minuteStep={5}
                          placeholder="끝 시간"
                          size="md"
                          width="w-full"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {plan.endTime !== null ? formatMinutesToTimeString(plan.endTime) : '-'}
                        </div>
                      )}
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
      </CardContent>
    </Card>
  );
}
