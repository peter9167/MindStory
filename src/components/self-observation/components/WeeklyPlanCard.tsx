'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TimePicker } from '@/components/ui/time-picker';
import { Input } from '@/components/ui/input';
import { SubjectSelect } from '@/components/ui/subject-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { parseMinutesToDate, formatMinutesToDuration, formatMinutesToTimeString } from '@/lib/time-utils';
import type { WeeklyPlan } from '@/types/monthly-plan';
import { Plus, Trash2, GripVertical, ChevronRight } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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
}

// 드래그 가능한 과목 행 (데스크탑)
function DraggableSubjectRow({
  plan,
  index,
  isEditMode,
  onUpdatePlan,
  onRemoveSubject
}: {
  plan: WeeklyPlan;
  index: number;
  isEditMode: boolean;
  onUpdatePlan: (planId: string, field: string, value: any) => void;
  onRemoveSubject: (planId: string) => void;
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
        <TableCell className="w-8 p-1 cursor-grab active:cursor-grabbing">
          <div {...attributes} {...listeners}>
            <GripVertical className="h-3 w-3 text-gray-400 hover:text-gray-600" />
          </div>
        </TableCell>
      )}
      <TableCell className="text-center p-1">{index + 1}</TableCell>

      {/* 과목 */}
      <TableCell className="text-center p-1">
        {isEditMode ? (
          <SubjectSelect
            value={plan.subject}
            onChange={(value) => onUpdatePlan(plan.id, 'subject', value)}
            placeholder="과목"
            className="w-14 text-center text-xs h-7"
          />
        ) : (
          <span className="text-xs">{plan.subject}</span>
        )}
      </TableCell>

      {/* 교재명 */}
      <TableCell className="text-center p-1">
        {isEditMode ? (
          <Input
            value={plan.textbook || ''}
            onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
            placeholder="교재명"
            className="w-20 text-center text-xs h-7"
          />
        ) : (
          <span className="text-xs">{plan.textbook || '-'}</span>
        )}
      </TableCell>

      {/* 출판사 */}
      <TableCell className="text-center p-1">
        {isEditMode ? (
          <Input
            value={plan.publisher || ''}
            onChange={(e) => onUpdatePlan(plan.id, 'publisher', e.target.value)}
            placeholder="출판사"
            className="w-16 text-center text-xs h-7"
          />
        ) : (
          <span className="text-xs">{plan.publisher || '-'}</span>
        )}
      </TableCell>

      {/* 학습내용 */}
      <TableCell className="text-center p-1">
        {isEditMode ? (
          <Input
            value={plan.learningContent || ''}
            onChange={(e) =>
              onUpdatePlan(plan.id, 'learningContent', e.target.value)
            }
            placeholder="학습내용"
            className="w-32 text-center text-xs h-7"
          />
        ) : (
          <span className="text-xs">{plan.learningContent || '-'}</span>
        )}
      </TableCell>

      {/* 학습단원 수 */}
      <TableCell className="text-center p-1">
        {isEditMode ? (
          <Input
            value={plan.studyChapters || ''}
            onChange={(e) => onUpdatePlan(plan.id, 'studyChapters', e.target.value)}
            placeholder="단원"
            className="w-16 text-center text-xs h-7"
          />
        ) : (
          <span className="text-xs">{plan.studyChapters || '-'}</span>
        )}
      </TableCell>

      {/* 학습쪽 수 */}
      <TableCell className="text-center p-1">
        {isEditMode ? (
          <Input
            value={plan.studyPages || ''}
            onChange={(e) => onUpdatePlan(plan.id, 'studyPages', e.target.value)}
            placeholder="쪽"
            className="w-16 text-center text-xs h-7"
          />
        ) : (
          <span className="text-xs">{plan.studyPages || '-'}</span>
        )}
      </TableCell>

      {/* 할당 시간 */}
      <TableCell className="text-center p-1">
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
      <TableCell className="text-center p-1">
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
      <TableCell className="text-center p-1">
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
        <TableCell className="text-center p-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemoveSubject(plan.id)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 h-7 w-7 p-0"
          >
            <Trash2 className="h-3 w-3" />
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
}: WeeklyPlanCardProps) {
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
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg">
            📆 {formatDate(date)} ({dayOfWeek})
          </CardTitle>
          <div className="flex items-center gap-2">
            {onNavigateToDaily && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onNavigateToDaily(date)}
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
        </div>
      </CardHeader>
      <CardContent>
        {weeklyPlans.length > 0 ? (
          <>
            {/* 데스크탑 테이블 뷰 */}
            <div className="hidden md:block border rounded-md overflow-x-auto">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <Table className="text-xs">
                  <TableHeader>
                    <TableRow>
                      {isEditMode && <TableHead className="w-8 p-1" />}
                      <TableHead className="text-center w-[40px] p-1">순서</TableHead>
                      <TableHead className="text-center p-1">과목</TableHead>
                      <TableHead className="text-center p-1">교재명</TableHead>
                      <TableHead className="text-center p-1">출판사</TableHead>
                      <TableHead className="text-center p-1">학습내용</TableHead>
                      <TableHead className="text-center p-1">단원</TableHead>
                      <TableHead className="text-center p-1">쪽</TableHead>
                      <TableHead className="text-center p-1">할당시간</TableHead>
                      <TableHead className="text-center p-1">시작</TableHead>
                      <TableHead className="text-center p-1">끝</TableHead>
                      {isEditMode && <TableHead className="text-center w-[40px] p-1">작업</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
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
                        />
                      ))}
                    </SortableContext>
                  </TableBody>
                </Table>
              </DndContext>
            </div>

            {/* 모바일 카드 뷰 */}
            <div className="md:hidden space-y-2">
              {weeklyPlans.map((plan, index) => (
                <Card key={plan.id} className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-semibold">과목 {index + 1}</div>
                    {isEditMode && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveSubject(plan.id)}
                        className="text-red-600"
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
                          className="w-14"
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

                    {/* 학습단원 수 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">학습단원 수</label>
                      {isEditMode ? (
                        <Input
                          value={plan.studyChapters || ''}
                          onChange={(e) => onUpdatePlan(plan.id, 'studyChapters', e.target.value)}
                          placeholder="단원"
                        />
                      ) : (
                        <div className="text-sm">{plan.studyChapters || '-'}</div>
                      )}
                    </div>

                    {/* 학습쪽 수 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">학습쪽 수</label>
                      {isEditMode ? (
                        <Input
                          value={plan.studyPages || ''}
                          onChange={(e) => onUpdatePlan(plan.id, 'studyPages', e.target.value)}
                          placeholder="쪽"
                        />
                      ) : (
                        <div className="text-sm">{plan.studyPages || '-'}</div>
                      )}
                    </div>

                    {/* 할당 시간 */}
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">할당 시간</label>
                      {isEditMode ? (
                        <TimePicker
                          value={plan.allocatedDuration}
                          onChange={(value) => onUpdatePlan(plan.id, 'allocatedDuration', value)}
                          minuteStep={5}
                          placeholder="시간 선택"
                          className="w-full"
                        />
                      ) : (
                        <div className="text-sm">
                          {plan.allocatedDuration !== null ? formatMinutesToDuration(plan.allocatedDuration) : '-'}
                        </div>
                      )}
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
