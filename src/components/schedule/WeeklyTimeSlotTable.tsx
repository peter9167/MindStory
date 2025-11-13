'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { TimeSlot, DayOfWeek } from '@/types/time-management';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { arrayMove } from '@dnd-kit/sortable';

// 주간 시간표 테이블 컬럼 너비
const WEEKLY_TIMESLOT_COLUMN_WIDTHS = {
  drag: 'w-[50px]',
  time: 'w-[100px]',
  day: 'w-[140px]',
  actions: 'w-[60px]',
};

interface WeeklyTimeSlotTableProps {
  timeSlots: TimeSlot[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedSlot: Partial<TimeSlot>) => void;
  onDelete: (id: string) => void;
  onReorder?: (rows: TimeSlotRow[]) => void;
  isLoading?: boolean;
}

interface TimeSlotRow {
  id: string; // 고유 ID 추가
  timeSlot: string; // "07:00-08:00" 형태
  slots: { [key in DayOfWeek]?: TimeSlot };
}

// 드래그 가능한 시간 슬롯 행 컴포넌트
function DraggableTimeSlotRow({
  row,
  dayFields,
  isEditMode,
  renderCell,
  onDelete
}: {
  row: TimeSlotRow;
  dayFields: { key: DayOfWeek; label: string }[];
  isEditMode: boolean;
  renderCell: (row: TimeSlotRow, day: DayOfWeek) => React.ReactNode;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: row.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <TableRow ref={setNodeRef} style={style} className={`${isDragging ? 'z-50' : ''}`}>
      {isEditMode && (
        <TableCell className={`px-2 py-4 cursor-grab active:cursor-grabbing ${WEEKLY_TIMESLOT_COLUMN_WIDTHS.drag}`}>
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </TableCell>
      )}
      <TableCell className={`font-medium text-center text-sm bg-gray-50/50 ${WEEKLY_TIMESLOT_COLUMN_WIDTHS.time}`}>
        {row.timeSlot}
      </TableCell>
      {dayFields.map((day) => (
        <TableCell key={day.key} className="p-2 vertical-align-top">
          {renderCell(row, day.key)}
        </TableCell>
      ))}
      {isEditMode && (
        <TableCell className="text-center vertical-align-top">
          <div className="flex flex-col items-center space-y-1 pt-2">
            {dayFields.map((day) => {
              const slot = row.slots[day.key];
              return slot ? (
                <Button
                  key={day.key}
                  size="sm"
                  variant="ghost"
                  onClick={() => onDelete(slot.id)}
                  className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                  title={`${day.label}요일 슬롯 삭제`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              ) : null;
            })}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}

export default function WeeklyTimeSlotTable({
  timeSlots,
  isEditMode,
  onUpdate,
  onDelete,
  onReorder,
  isLoading = false
}: WeeklyTimeSlotTableProps) {
  const [editingCell, setEditingCell] = useState<{ slotId: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const dayFields = [
    { key: 'MONDAY' as DayOfWeek, label: '월' },
    { key: 'TUESDAY' as DayOfWeek, label: '화' },
    { key: 'WEDNESDAY' as DayOfWeek, label: '수' },
    { key: 'THURSDAY' as DayOfWeek, label: '목' },
    { key: 'FRIDAY' as DayOfWeek, label: '금' },
    { key: 'SATURDAY' as DayOfWeek, label: '토' },
    { key: 'SUNDAY' as DayOfWeek, label: '일' }
  ];

  // TimeSlot들을 시간대별로 그룹화
  const initialTimeSlotRows = useMemo(() => {
    const timeSlotMap = new Map<string, TimeSlotRow>();

    timeSlots.forEach(slot => {
      const timeKey = `${slot.startTime}-${slot.endTime}`;

      if (!timeSlotMap.has(timeKey)) {
        timeSlotMap.set(timeKey, {
          id: timeKey, // ID 추가
          timeSlot: timeKey,
          slots: {}
        });
      }

      const row = timeSlotMap.get(timeKey)!;
      row.slots[slot.day] = slot;
    });

    // 시간 순으로 정렬
    return Array.from(timeSlotMap.values()).sort((a, b) => {
      const timeA = a.timeSlot.split('-')[0];
      const timeB = b.timeSlot.split('-')[0];
      return timeA.localeCompare(timeB);
    });
  }, [timeSlots]);

  const [timeSlotRows, setTimeSlotRows] = useState<TimeSlotRow[]>(initialTimeSlotRows);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  // timeSlots가 변경되면 rows 업데이트
  useEffect(() => {
    setTimeSlotRows(initialTimeSlotRows);
  }, [initialTimeSlotRows]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setTimeSlotRows((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        const newItems = arrayMove(items, oldIndex, newIndex);
        if (onReorder) {
          onReorder(newItems);
        }
        return newItems;
      });
    }
  };

  const startEdit = useCallback((slotId: string, field: string, currentValue: string) => {
    if (!isEditMode) return;
    setEditingCell({ slotId, field });
    setEditValue(currentValue || '');
  }, [isEditMode]);

  const saveEdit = useCallback(() => {
    if (editingCell) {
      onUpdate(editingCell.slotId, { [editingCell.field]: editValue.trim() });
      setEditingCell(null);
      setEditValue('');
    }
  }, [editingCell, editValue, onUpdate]);

  const cancelEdit = useCallback(() => {
    setEditingCell(null);
    setEditValue('');
  }, []);

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  }, [saveEdit, cancelEdit]);

  const renderCell = useCallback((row: TimeSlotRow, day: DayOfWeek) => {
    const slot = row.slots[day];

    if (!slot) {
      return (
        <div className="min-h-[60px] p-2 bg-gray-50 rounded border border-gray-200">
          <span className="text-xs text-gray-400">-</span>
        </div>
      );
    }

    const isEditing = editingCell?.slotId === slot.id && editingCell?.field === 'activity';
    const isFixed = slot.isFixed;

    // 타입에 따른 스타일
    const getSlotStyles = () => {
      if (isFixed) {
        return {
          bg: 'bg-rose-50',
          border: 'border-rose-200',
          text: 'text-rose-700',
          badge: 'bg-rose-100 text-rose-700'
        };
      } else {
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-200',
          text: 'text-blue-700',
          badge: 'bg-blue-100 text-blue-700'
        };
      }
    };

    const styles = getSlotStyles();

    if (isEditing) {
      return (
        <div className="p-1">
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={handleKeyPress}
            className="min-w-[120px] text-sm"
            placeholder="활동 입력..."
            autoFocus
          />
        </div>
      );
    }

    return (
      <div className="w-full space-y-1">
        {/* 타입 표시 및 변경 버튼 */}
        <div className="flex items-center justify-between">
          <span className={`text-xs px-2 py-1 rounded ${styles.badge}`}>
            {isFixed ? '고정' : '가용'}
          </span>
          {isEditMode && (
            <div className="flex space-x-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate(slot.id, { isFixed: true });
                }}
                className={`text-xs px-2 py-1 rounded ${
                  isFixed
                    ? 'bg-rose-100 text-rose-700 border-rose-300 border'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                }`}
                title="고정시간으로 변경"
              >
                고정
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate(slot.id, { isFixed: false });
                }}
                className={`text-xs px-2 py-1 rounded ${
                  !isFixed
                    ? 'bg-blue-100 text-blue-700 border-blue-300 border'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                }`}
                title="가용시간으로 변경"
              >
                가용
              </button>
            </div>
          )}
        </div>

        {/* 활동 내용 */}
        <div
          className={`min-h-[40px] rounded p-2 ${isEditMode ? 'hover:bg-gray-100 cursor-pointer' : ''} ${styles.bg} border ${styles.border}`}
          onClick={() => startEdit(slot.id, 'activity', slot.activity || '')}
        >
          {slot.activity ? (
            <span className={`text-sm font-medium break-all whitespace-pre-wrap ${styles.text}`}>
              {slot.activity}
            </span>
          ) : (
            isEditMode && (
              <div className="flex items-center justify-center h-full">
                <Plus className="h-4 w-4 text-blue-400" />
                <span className="ml-1 text-sm text-blue-600">내용 입력</span>
              </div>
            )
          )}
        </div>

        {/* 학습시간 입력 (가용시간인 경우만) */}
        {!isFixed && (
          <div className="flex items-center space-x-1">
            <span className="text-xs text-gray-500">학습:</span>
            {isEditMode ? (
              <input
                type="number"
                min="0"
                max="24"
                step="0.5"
                value={slot.studyHours || ''}
                onChange={(e) => onUpdate(slot.id, { studyHours: parseFloat(e.target.value) || null })}
                className="w-16 text-xs p-1 border rounded"
                placeholder="0"
              />
            ) : (
              <span className="text-xs font-medium text-green-600">
                {slot.studyHours ? `${slot.studyHours}시간` : '-'}
              </span>
            )}
            <span className="text-xs text-gray-500">시간</span>
          </div>
        )}
      </div>
    );
  }, [editingCell, editValue, isEditMode, startEdit, saveEdit, handleKeyPress, onUpdate]);

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
        <p className="text-sm text-gray-500 mt-2">로딩 중...</p>
      </div>
    );
  }

  if (timeSlotRows.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <div className="mb-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
            <Plus className="h-8 w-8 text-gray-400" />
          </div>
          <p className="text-lg font-medium">시간 슬롯이 없습니다</p>
          <p className="text-sm">시간 슬롯을 추가하여 주간 시간표를 만들어보세요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="max-h-[600px] overflow-y-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Table className="table-fixed w-full">
            <TableHeader>
              <TableRow className="bg-gray-50">
                {isEditMode && (
                  <TableHead className={WEEKLY_TIMESLOT_COLUMN_WIDTHS.drag}></TableHead>
                )}
                <TableHead className={`${WEEKLY_TIMESLOT_COLUMN_WIDTHS.time} font-semibold text-center`}>시간</TableHead>
                {dayFields.map((day) => (
                  <TableHead key={day.key} className={`text-center font-semibold ${WEEKLY_TIMESLOT_COLUMN_WIDTHS.day}`}>
                    {day.label}
                  </TableHead>
                ))}
                {isEditMode && (
                  <TableHead className={`${WEEKLY_TIMESLOT_COLUMN_WIDTHS.actions} text-center`}>관리</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              <SortableContext
                items={timeSlotRows.map(row => row.id)}
                strategy={verticalListSortingStrategy}
              >
                {timeSlotRows.map((row) => (
                  <DraggableTimeSlotRow
                    key={row.id}
                    row={row}
                    dayFields={dayFields}
                    isEditMode={isEditMode}
                    renderCell={renderCell}
                    onDelete={onDelete}
                  />
                ))}
              </SortableContext>
            </TableBody>
          </Table>
        </DndContext>
      </div>
    </div>
  );
}