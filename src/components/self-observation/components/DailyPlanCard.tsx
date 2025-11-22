'use client';

import { Button } from '@/components/ui/button';
import { TimePicker } from '@/components/ui/time-picker';
import { Input } from '@/components/ui/input';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { SubjectSelect } from '@/components/ui/subject-select';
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
import { formatMinutesToTimeString } from '@/lib/time-utils';
import type { DailyPlan } from '@/types/monthly-plan';
import { FileText, Plus, Trash2, GripVertical, Download, Loader2, Sparkles } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// 일일 계획 테이블 컬럼 너비
const COLUMN_WIDTHS = {
  order: 'w-[60px]',
  subject: 'w-[70px]',
  textbook: 'w-[105px]',
  publisher: 'w-[85px]',
  learningContent: 'w-[170px]',
  studyChapters: 'w-[75px]',
  studyPages: 'w-[75px]',
  startTime: 'w-[85px]',
  endTime: 'w-[85px]',
  category: 'w-[85px]',
  actions: 'w-[130px]',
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
}

// AI 문제 생성 가능 여부 확인
const canGenerateQuiz = (plan: DailyPlan): boolean => {
  // 최소 조건: 과목명 필수
  if (!plan.subject || plan.subject.trim() === '') return false;

  // 추천 조건: 학습 내용 or 상세 내용 중 하나라도 있어야 함
  const hasContent =
    (plan.learningContent && plan.learningContent.trim() !== '') ||
    (plan.selfStudyStory && plan.selfStudyStory.trim() !== '') ||
    (plan.coreTalk && plan.coreTalk.trim() !== '');

  return hasContent;
};

// 드래그 가능한 일일 계획 행 (데스크탑)
function DraggableDailyPlanRow({
  plan,
  index,
  isEditMode,
  onUpdatePlan,
  onRemovePlan,
  onOpenDetail,
  onOpenQuiz
}: {
  plan: DailyPlan;
  index: number;
  isEditMode: boolean;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onRemovePlan: (planId: string) => void;
  onOpenDetail: (plan: DailyPlan) => void;
  onOpenQuiz: (plan: DailyPlan) => void;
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
            onChange={(value) => onUpdatePlan(plan.id, 'subject', value)}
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
          <DebouncedInput
            value={plan.textbook || ''}
            onChange={(value) => onUpdatePlan(plan.id, 'textbook', value)}
            placeholder="교재명"
            className="w-full text-center text-xs h-9"
            debounceMs={2000}
          />
        ) : (
          <span className="text-xs">{plan.textbook || '-'}</span>
        )}
      </TableCell>

      {/* 출판사 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.publisher}`}>
        {isEditMode ? (
          <DebouncedInput
            value={plan.publisher || ''}
            onChange={(value) => onUpdatePlan(plan.id, 'publisher', value)}
            placeholder="출판사"
            className="w-full text-center text-xs h-9"
            debounceMs={2000}
          />
        ) : (
          <span className="text-xs">{plan.publisher || '-'}</span>
        )}
      </TableCell>

      {/* 학습내용 */}
      <TableCell className={`text-center p-1 ${COLUMN_WIDTHS.learningContent}`}>
        {isEditMode ? (
          <DebouncedInput
            value={plan.learningContent || ''}
            onChange={(value) =>
              onUpdatePlan(plan.id, 'learningContent', value)
            }
            placeholder="학습내용"
            className="w-full text-center text-xs h-9"
            debounceMs={2000}
          />
        ) : (
          <span className="text-xs">{plan.learningContent || '-'}</span>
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
              className="text-primary-600 hover:text-primary-700 hover:bg-primary-50 h-9 w-9 p-0 disabled:opacity-40"
              title={canGenerateQuiz(plan) ? "AI 문제" : "학습 내용을 먼저 입력해주세요"}
            >
              <Sparkles className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemovePlan(plan.id)}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-3.5 w-3.5" />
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
              className="text-primary-600 hover:text-primary-700 hover:bg-primary-50 h-9 w-9 p-0 disabled:opacity-40"
              title={canGenerateQuiz(plan) ? "AI 문제" : "학습 내용을 먼저 입력해주세요"}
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
}: DailyPlanCardProps) {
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
      {/* 헤더: 버튼들 (데스크톱/모바일 통합) */}
      {/* 데스크톱 */}
      <div className="hidden md:flex items-center justify-end gap-2">
        {isEditMode && onCopyFromWeekly && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCopyFromWeekly}
            disabled={isManualCopying}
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
            className="flex items-center justify-center gap-1.5 w-full"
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

      {/* 학습 태도 (항상 표시) */}
      {isEditMode && (
        <div className="p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
          {/* 헤더 */}
          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 bg-primary-600 rounded-full" />
              <h4 className="text-sm font-semibold text-gray-800">학습 태도</h4>
            </div>
            <span className="text-xs text-gray-500">(1-5점)</span>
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

      {/* 데스크톱 테이블 뷰 (항상 표시) */}
      <div className="hidden md:block border border-gray-300 rounded-md overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Table>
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
                <TableHead className={`text-center font-semibold text-white py-3.5 p-1 ${COLUMN_WIDTHS.actions}`}>상세</TableHead>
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
          {dailyPlans.map((plan, index) => (
            <div key={plan.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-300">
              <div className="flex items-center justify-between mb-2">
                <div className="text-base font-bold text-gray-800">과목 {index + 1}</div>
                {isEditMode && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemovePlan(plan.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 h-9 w-9 p-0"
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
                      onChange={(value) => onUpdatePlan(plan.id, 'subject', value)}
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
                    <DebouncedInput
                      value={plan.textbook || ''}
                      onChange={(value) => onUpdatePlan(plan.id, 'textbook', value)}
                      placeholder="교재명"
                      className="h-9 text-sm text-center"
                      debounceMs={2000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium text-center">{plan.textbook || '-'}</div>
                  )}
                </div>

                {/* 출판사 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">출판사</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={plan.publisher || ''}
                      onChange={(value) => onUpdatePlan(plan.id, 'publisher', value)}
                      placeholder="출판사"
                      className="h-9 text-sm text-center"
                      debounceMs={2000}
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium text-center">{plan.publisher || '-'}</div>
                  )}
                </div>

                {/* 학습내용 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">학습내용</Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={plan.learningContent || ''}
                      onChange={(value) =>
                        onUpdatePlan(plan.id, 'learningContent', value)
                      }
                      placeholder="학습내용"
                      className="h-9 text-sm text-center"
                      debounceMs={2000}
                    />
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
                    className="flex-1 h-9 disabled:opacity-40"
                    title={canGenerateQuiz(plan) ? "AI 문제" : "학습 내용을 먼저 입력해주세요"}
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    AI문제
                  </Button>
                </div>
              </div>
            </div>
          ))}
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
