import React, { useEffect } from 'react';
import { Calendar, Trash2, Plus, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import DatePicker from '@/components/ui/date-picker';
import { WeeklyPlanRow } from '../types/monthlyPlanning.types';
import { formatDateToString } from '../utils/monthlyPlanning.utils';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { useDraggableTable } from '@/hooks/useDraggableTable';
import { CSS } from '@dnd-kit/utilities';

interface WeeklyPlanTableProps {
  weeklyPlans: WeeklyPlanRow[];
  isEditMode: boolean;
  isCheckMode: boolean;
  onPlanChange: (index: number, field: keyof WeeklyPlanRow, value: any) => void;
  onAddWeek: () => void;
  onRemoveWeek: (index: number) => void;
  onReorder?: (items: WeeklyPlanRow[]) => void;
}

const dayColumns = [
  { key: 'monday' as keyof WeeklyPlanRow, label: '월요일', completedKey: 'mondayCompleted' },
  { key: 'tuesday' as keyof WeeklyPlanRow, label: '화요일', completedKey: 'tuesdayCompleted' },
  { key: 'wednesday' as keyof WeeklyPlanRow, label: '수요일', completedKey: 'wednesdayCompleted' },
  { key: 'thursday' as keyof WeeklyPlanRow, label: '목요일', completedKey: 'thursdayCompleted' },
  { key: 'friday' as keyof WeeklyPlanRow, label: '금요일', completedKey: 'fridayCompleted' },
  { key: 'saturday' as keyof WeeklyPlanRow, label: '토요일', completedKey: 'saturdayCompleted' },
  { key: 'sunday' as keyof WeeklyPlanRow, label: '일요일', completedKey: 'sundayCompleted' }
];

// 드래그 가능한 주차별 계획 행
function DraggableWeeklyPlanRow({
  plan,
  index,
  isEditMode,
  isCheckMode,
  onPlanChange,
  onRemoveWeek
}: {
  plan: WeeklyPlanRow;
  index: number;
  isEditMode: boolean;
  isCheckMode: boolean;
  onPlanChange: (index: number, field: keyof WeeklyPlanRow, value: any) => void;
  onRemoveWeek: (index: number) => void;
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
      {isEditMode && !isCheckMode && (
        <td className="px-2 py-4 cursor-grab active:cursor-grabbing">
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </td>
      )}
      <td className="px-4 py-4 whitespace-nowrap">
        {isEditMode && !isCheckMode ? (
          <Input
            value={plan.weekLabel}
            onChange={(e) => onPlanChange(index, 'weekLabel', e.target.value)}
            className="w-24"
            placeholder="주차"
          />
        ) : (
          <span className="text-sm font-medium text-gray-900">
            {plan.weekLabel}
          </span>
        )}
      </td>
      <td className="px-4 py-4">
        {isEditMode && !isCheckMode ? (
          <div className="flex gap-2">
            <DatePicker
              value={plan.startDate ? formatDateToString(new Date(plan.startDate)) : undefined}
              onChange={(dateStr) => onPlanChange(index, 'startDate', dateStr)}
              placeholder="시작"
            />
            <DatePicker
              value={plan.endDate ? formatDateToString(new Date(plan.endDate)) : undefined}
              onChange={(dateStr) => onPlanChange(index, 'endDate', dateStr)}
              placeholder="종료"
              minDate={plan.startDate ? new Date(plan.startDate) : undefined}
            />
          </div>
        ) : (
          <span className="text-xs text-gray-500">
            {plan.startDate && plan.endDate ?
              `${plan.startDate} ~ ${plan.endDate}` :
              '날짜 미설정'}
          </span>
        )}
      </td>
      {dayColumns.map(({ key, completedKey }) => (
        <td key={key} className="px-4 py-4">
          {isCheckMode ? (
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={plan[completedKey as keyof WeeklyPlanRow] as boolean || false}
                onCheckedChange={(checked) =>
                  onPlanChange(index, completedKey as keyof WeeklyPlanRow, checked)
                }
              />
              <span className={`text-sm ${
                plan[completedKey as keyof WeeklyPlanRow] ?
                'line-through text-gray-400' :
                'text-gray-900'
              }`}>
                {plan[key] as string || '-'}
              </span>
            </div>
          ) : isEditMode ? (
            <Input
              value={plan[key] as string || ''}
              onChange={(e) => onPlanChange(index, key, e.target.value)}
              className="w-full"
              placeholder="계획 입력"
            />
          ) : (
            <span className="text-sm text-gray-900">
              {plan[key] as string || '-'}
            </span>
          )}
        </td>
      ))}
      {isEditMode && !isCheckMode && (
        <td className="px-4 py-4 text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!confirm('해당 계획을 삭제하시겠습니까?')) return;
              onRemoveWeek(index);
            }}
            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
            title="삭제"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </td>
      )}
    </tr>
  );
}

export default function WeeklyPlanTable({
  weeklyPlans,
  isEditMode,
  isCheckMode,
  onPlanChange,
  onAddWeek,
  onRemoveWeek,
  onReorder
}: WeeklyPlanTableProps) {
  const { items, handleDragEnd, updateItems } = useDraggableTable(weeklyPlans, onReorder);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  // weeklyPlans가 변경되면 items 업데이트
  useEffect(() => {
    updateItems(weeklyPlans);
  }, [weeklyPlans, updateItems]);

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-6 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Calendar className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">주차별 계획 수립</h3>
              <p className="text-sm text-gray-500">
                {isCheckMode ? '계획 달성 여부를 체크하세요' : '주차별로 상세한 학습 계획을 수립하세요'}
              </p>
            </div>
          </div>
          {isEditMode && !isCheckMode && (
            <Button
              onClick={onAddWeek}
              size="sm"
              className="bg-emerald-500 hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4 mr-1" />
              주차 추가
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                {isEditMode && !isCheckMode && (
                  <th className="w-[50px]"></th>
                )}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  주차
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  기간
                </th>
                {dayColumns.map(({ label }) => (
                  <th key={label} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {label}
                  </th>
                ))}
                {isEditMode && !isCheckMode && (
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    작업
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <SortableContext
                items={items.map(item => item.id)}
                strategy={verticalListSortingStrategy}
              >
                {items.map((plan, index) => (
                  <DraggableWeeklyPlanRow
                    key={plan.id}
                    plan={plan}
                    index={index}
                    isEditMode={isEditMode}
                    isCheckMode={isCheckMode}
                    onPlanChange={onPlanChange}
                    onRemoveWeek={onRemoveWeek}
                  />
                ))}
              </SortableContext>
            </tbody>
          </table>
        </DndContext>
      </div>

      {items.length === 0 && (
        <div className="p-8 text-center text-gray-500">
          <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p>아직 주차별 계획이 없습니다.</p>
          {isEditMode && !isCheckMode && (
            <p className="text-sm mt-1">위의 "주차 추가" 버튼을 클릭하여 시작하세요.</p>
          )}
        </div>
      )}
    </div>
  );
}
