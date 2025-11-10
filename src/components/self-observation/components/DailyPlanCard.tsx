'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TimePicker } from '@/components/ui/time-picker';
import { Input } from '@/components/ui/input';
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
import { FileText, Plus, Trash2, GripVertical, Download, Loader2 } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface DailyPlanCardProps {
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // 요일 (월, 화, ...)
  dailyPlans: DailyPlan[];
  onAddPlan: () => void;
  onRemovePlan: (planId: string) => void;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onOpenDetail: (plan: DailyPlan) => void;
  onReorder?: (plans: DailyPlan[]) => void;
  onCopyFromWeekly?: () => void;
  isManualCopying?: boolean;
  isEditMode?: boolean;
}

// 드래그 가능한 일일 계획 행 (데스크탑)
function DraggableDailyPlanRow({
  plan,
  index,
  isEditMode,
  onUpdatePlan,
  onRemovePlan,
  onOpenDetail
}: {
  plan: DailyPlan;
  index: number;
  isEditMode: boolean;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onRemovePlan: (planId: string) => void;
  onOpenDetail: (plan: DailyPlan) => void;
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
    <tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
      {isEditMode && (
        <TableCell className="w-12 cursor-grab active:cursor-grabbing">
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </TableCell>
      )}
      <TableCell className="text-center">{index + 1}</TableCell>

      {/* 과목 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <SubjectSelect
            value={plan.subject}
            onChange={(value) => onUpdatePlan(plan.id, 'subject', value)}
            placeholder="과목"
            className="min-w-[50px] text-center"
          />
        ) : (
          <span className="text-center">{plan.subject}</span>
        )}
      </TableCell>

      {/* 교재명 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={plan.textbook || ''}
            onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
            placeholder="교재명"
            className="min-w-[50px] text-center"
          />
        ) : (
          <span className="text-center">{plan.textbook || '-'}</span>
        )}
      </TableCell>

      {/* 출판사 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={plan.publisher || ''}
            onChange={(e) => onUpdatePlan(plan.id, 'publisher', e.target.value)}
            placeholder="출판사"
            className="min-w-[50px] text-center"
          />
        ) : (
          <span className="text-center">{plan.publisher || '-'}</span>
        )}
      </TableCell>

      {/* 학습내용 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <Input
            value={plan.learningContent || ''}
            onChange={(e) =>
              onUpdatePlan(plan.id, 'learningContent', e.target.value)
            }
            placeholder="학습내용"
            className="min-w-[150px] text-center"
          />
        ) : (
          <span className="text-center">{plan.learningContent || '-'}</span>
        )}
      </TableCell>

      {/* 시작시간 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.startTime ?? null}
              onChange={(value) => onUpdatePlan(plan.id, 'startTime', value)}
              minuteStep={5}
              placeholder="시작 시간"
            />
          </div>
        ) : (
          <div className="text-center text-sm">
            {plan.startTime !== null
              ? formatMinutesToTimeString(plan.startTime)
              : '-'}
          </div>
        )}
      </TableCell>

      {/* 끝시간 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.endTime ?? null}
              onChange={(value) => onUpdatePlan(plan.id, 'endTime', value)}
              minuteStep={5}
              placeholder="종료 시간"
            />
          </div>
        ) : (
          <div className="text-center text-sm">
            {plan.endTime !== null
              ? formatMinutesToTimeString(plan.endTime)
              : '-'}
          </div>
        )}
      </TableCell>

      {/* 성취 만족도 */}
      <TableCell className="text-center">
        {isEditMode ? (
          <div className="flex justify-center">
            <Select
              value={plan.numberScore?.toString() || ''}
              onValueChange={(value) => onUpdatePlan(plan.id, 'numberScore', value ? parseInt(value) : null)}
            >
              <SelectTrigger className="h-9 w-[65px]">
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
          <div className="text-center text-sm">
            {plan.numberScore ?? '-'}
          </div>
        )}
      </TableCell>

      {/* 상세보기 버튼 */}
      <TableCell className="text-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onOpenDetail(plan)}
          className="text-primary-600 hover:text-primary-700 hover:bg-primary-50"
        >
          <FileText className="h-5 w-5" />
        </Button>
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell className="text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemovePlan(plan.id)}
            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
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
    <Card className="mb-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg">
            📆 {formatDate(date)} ({dayOfWeek})
          </CardTitle>
          <div className="flex items-center gap-2">
            {isEditMode && onCopyFromWeekly && (
              <Button
                type="button"
                size="sm"
                onClick={onCopyFromWeekly}
                disabled={isManualCopying}
                className="flex items-center gap-2"
              >
                {isManualCopying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="hidden sm:inline">가져오는 중...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span className="hidden sm:inline">주간 계획에서 가져오기</span>
                    <span className="sm:hidden">가져오기</span>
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
        </div>
      </CardHeader>
      <CardContent>
        {/* 학습 태도 점수 입력 - 프로페셔널 대시보드 스타일 */}
        {isEditMode && dailyPlans.length > 0 && (
          <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
            {/* 헤더 */}
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-1 h-5 bg-primary-600 rounded-full" />
                <h3 className="text-sm font-semibold text-gray-800">학습 태도</h3>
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

        {dailyPlans.length > 0 ? (
          <>
            {/* 데스크톱 테이블 뷰 */}
            <div className="hidden md:block border rounded-md overflow-x-auto">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <Table>
                  <TableHeader>
                    <TableRow>
                      {isEditMode && <TableHead className="w-12" />}
                      <TableHead className="text-center w-[50px]">순서</TableHead>
                      <TableHead className="text-center min-w-[50px]">과목</TableHead>
                      <TableHead className="text-center min-w-[50px]">교재명</TableHead>
                      <TableHead className="text-center min-w-[50px]">출판사</TableHead>
                      <TableHead className="text-center min-w-[150px]">학습내용</TableHead>
                      <TableHead className="text-center min-w-[100px]">시작시간</TableHead>
                      <TableHead className="text-center min-w-[100px]">끝시간</TableHead>
                      <TableHead className="text-center w-[100px]">성취 만족도</TableHead>
                      <TableHead className="text-center w-[70px]">상세</TableHead>
                      {isEditMode && <TableHead className="text-center w-[50px]">작업</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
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
                        />
                      ))}
                    </SortableContext>
                  </TableBody>
                </Table>
              </DndContext>
            </div>

            {/* 모바일 카드 뷰 */}
            <div className="md:hidden space-y-2">
              {dailyPlans.map((plan, index) => (
                <Card key={plan.id} className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-semibold">과목 {index + 1}</div>
                    {isEditMode && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemovePlan(plan.id)}
                        className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {/* 과목 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">과목</label>
                      {isEditMode ? (
                        <SubjectSelect
                          value={plan.subject}
                          onChange={(value) => onUpdatePlan(plan.id, 'subject', value)}
                          placeholder="과목"
                        />
                      ) : (
                        <div className="text-sm">{plan.subject}</div>
                      )}
                    </div>

                    {/* 교재명 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">교재명</label>
                      {isEditMode ? (
                        <Input
                          value={plan.textbook || ''}
                          onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
                          placeholder="교재명"
                        />
                      ) : (
                        <div className="text-sm">{plan.textbook || '-'}</div>
                      )}
                    </div>

                    {/* 출판사 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">출판사</label>
                      {isEditMode ? (
                        <Input
                          value={plan.publisher || ''}
                          onChange={(e) => onUpdatePlan(plan.id, 'publisher', e.target.value)}
                          placeholder="출판사"
                        />
                      ) : (
                        <div className="text-sm">{plan.publisher || '-'}</div>
                      )}
                    </div>

                    {/* 학습내용 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">학습내용</label>
                      {isEditMode ? (
                        <Input
                          value={plan.learningContent || ''}
                          onChange={(e) =>
                            onUpdatePlan(plan.id, 'learningContent', e.target.value)
                          }
                          placeholder="학습내용"
                        />
                      ) : (
                        <div className="text-sm">{plan.learningContent || '-'}</div>
                      )}
                    </div>

                    {/* 시작시간 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">시작시간</label>
                      {isEditMode ? (
                        <TimePicker
                          value={plan.startTime ?? null}
                          onChange={(value) => onUpdatePlan(plan.id, 'startTime', value)}
                          minuteStep={5}
                          placeholder="시작 시간"
                          className="w-full"
                        />
                      ) : (
                        <div className="text-sm">
                          {plan.startTime !== null
                            ? formatMinutesToTimeString(plan.startTime)
                            : '-'}
                        </div>
                      )}
                    </div>

                    {/* 끝시간 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">끝시간</label>
                      {isEditMode ? (
                        <TimePicker
                          value={plan.endTime ?? null}
                          onChange={(value) => onUpdatePlan(plan.id, 'endTime', value)}
                          minuteStep={5}
                          placeholder="끝 시간"
                          className="w-full"
                        />
                      ) : (
                        <div className="text-sm">
                          {plan.endTime !== null
                            ? formatMinutesToTimeString(plan.endTime)
                            : '-'}
                        </div>
                      )}
                    </div>

                    {/* 성취 만족도 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">성취 만족도</label>
                      {isEditMode ? (
                        <Select
                          value={plan.numberScore?.toString() || ''}
                          onValueChange={(value) => onUpdatePlan(plan.id, 'numberScore', value ? parseInt(value) : null)}
                        >
                          <SelectTrigger className="h-9 w-full">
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
                        <div className="text-sm">{plan.numberScore ?? '-'}</div>
                      )}
                    </div>

                    {/* 상세보기 버튼 */}
                    <div className="pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenDetail(plan)}
                        className="w-full"
                      >
                        <FileText className="h-5 w-5 mr-2" />
                        상세보기
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-4 text-gray-500">
            <p className="text-sm">과목이 없습니다.</p>
            {isEditMode && <p className="text-xs mt-1">과목 추가 버튼을 클릭하세요.</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
