'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle, Plus, Trash2 } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDraggableTable } from '@/hooks/useDraggableTable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

interface ProjectGoal {
  id: string;
  category: string | null;
  goal: string;
  confirmed: boolean;
}

interface ProjectGoalTableProps {
  data: ProjectGoal[];
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<ProjectGoal>) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onReorder?: (data: ProjectGoal[]) => void;
}

// 드래그 가능한 테이블 행 컴포넌트
function DraggableGoalRow({
  goal,
  isEditMode,
  onUpdate,
  onDelete
}: {
  goal: ProjectGoal;
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<ProjectGoal>) => void;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: goal.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <tr ref={setNodeRef} style={style} className={`hover ${isDragging ? 'z-50' : ''}`}>
      {isEditMode && (
        <td className="px-2 py-3 cursor-grab active:cursor-grabbing">
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </td>
      )}
      <td className="px-4 py-3 text-center w-[100px]">
        {isEditMode ? (
          <Select
            value={goal.category || undefined}
            onValueChange={(value) => onUpdate(goal.id, { category: value })}
          >
            <SelectTrigger className="w-[100px] h-8 text-center mx-auto">
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="학습">학습</SelectItem>
              <SelectItem value="학습 외">학습 외</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <span className="text-sm text-gray-900 text-center">{goal.category || '-'}</span>
        )}
      </td>

      <td className="px-4 py-3 text-center w-auto">
        {isEditMode ? (
          <Textarea
            value={goal.goal || ''}
            onChange={(e) => onUpdate(goal.id, { goal: e.target.value })}
            placeholder="구체적인 목표 입력"
            className="w-full min-h-[60px] text-center resize-none"
          />
        ) : (
          <span className="text-sm text-gray-900">{goal.goal || '-'}</span>
        )}
      </td>

      <td className="px-4 py-3 text-center w-[80px]">
        {isEditMode ? (
          <div className="flex data-center justify-center">
            <Checkbox
              checked={goal.confirmed}
              onCheckedChange={(checked) => onUpdate(goal.id, { confirmed: !!checked })}
              className="w-5 h-5"
            />
          </div>
        ) : (
          <div className="flex data-center justify-center">
            {goal.confirmed ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <div className="w-5 h-5 border-2 border-gray-300 rounded" />
            )}
          </div>
        )}
      </td>

      {isEditMode && (
        <td className="px-4 py-3 text-center w-[80px]">
          <Button
            onClick={() => onDelete(goal.id)}
            size="sm"
            className="bg-secondary-600 hover:bg-secondary-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </td>
      )}
    </tr>
  );
}

export default function ProjectGoalTable({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAdd,
  onReorder
}: ProjectGoalTableProps) {
  const { handleDragEnd } = useDraggableTable(data, onReorder);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex data-center justify-between">
        <h4 className="text-sm sm:text-base font-medium text-gray-800">프로젝트 목표</h4>
        {isEditMode && (
          <Button
            onClick={onAdd}
            size="sm"
            className="flex data-center space-x-1"
          >
            <Plus className="h-3 w-3" />
            <span>목표 추가</span>
          </Button>
        )}
      </div>

      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden lg:block border rounded-lg overflow-hidden">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                {isEditMode && (
                  <th className="w-[50px] rounded-tl-md"></th>
                )}
                <th className={`px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider ${!isEditMode ? 'rounded-tl-md' : ''}`}>
                  카테고리 <span className="text-red-500">*</span>
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  목표 <span className="text-red-500">*</span>
                </th>
                <th className={`px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider ${!isEditMode ? 'rounded-tr-md' : ''}`}>
                  확인
                </th>
                {isEditMode && (
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider rounded-tr-md">
                    작업
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="bg-white">
              {data.length === 0 ? (
                <tr>
                  {isEditMode && <td className="px-2 py-8"></td>}
                  <td className="px-4 py-8 text-center"></td>
                  <td className="px-4 py-8 text-center text-gray-500">
                    {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
                  </td>
                  <td className="px-4 py-8 text-center"></td>
                  {isEditMode && <td className="px-2 py-8 text-center"></td>}
                </tr>
              ) : (
                <SortableContext
                  items={data.map(item => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {data.map((goal) => (
                    <DraggableGoalRow
                      key={goal.id}
                      goal={goal}
                      isEditMode={isEditMode}
                      onUpdate={onUpdate}
                      onDelete={onDelete}
                    />
                  ))}
                </SortableContext>
              )}
            </tbody>
          </table>
        </DndContext>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block lg:hidden space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
          </div>
        ) : (
          data.map((goal) => (
            <div key={goal.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
              {/* 카테고리 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  카테고리 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Select
                    value={goal.category || undefined}
                    onValueChange={(value) => onUpdate(goal.id, { category: value })}
                  >
                    <SelectTrigger className="text-sm text-center">
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="학습">학습</SelectItem>
                      <SelectItem value="학습 외">학습 외</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="text-sm text-gray-900 text-center">{goal.category || '-'}</div>
                )}
              </div>

              {/* 목표 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  목표 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Textarea
                    value={goal.goal || ''}
                    onChange={(e) => onUpdate(goal.id, { goal: e.target.value })}
                    placeholder="구체적인 목표 입력"
                    className="text-sm min-h-[60px] resize-none"
                  />
                ) : (
                  <div className="text-sm text-gray-900">{goal.goal || '-'}</div>
                )}
              </div>

              {/* 확인 */}
              <div className="flex data-center justify-between p-2 sm:p-3 bg-gray-50 rounded-md">
                <Label className="text-xs sm:text-sm font-medium text-gray-700">확인</Label>
                {isEditMode ? (
                  <Checkbox
                    checked={goal.confirmed}
                    onCheckedChange={(checked) => onUpdate(goal.id, { confirmed: !!checked })}
                    className="w-5 h-5"
                  />
                ) : (
                  goal.confirmed ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <div className="w-5 h-5 border-2 border-gray-300 rounded" />
                  )
                )}
              </div>

              {/* 삭제 버튼 (편집 모드에서만 표시) */}
              {isEditMode && (
                <div className="pt-1.5 sm:pt-2 border-t border-border">
                  <Button
                    onClick={() => onDelete(goal.id)}
                    size="sm"
                    className="bg-secondary-600 hover:bg-secondary-700 w-full"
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

      {data.length > 0 && (
        <div className="text-sm text-gray-500 text-right">
          총 {data.length}개의 목표
        </div>
      )}
    </div>
  );
}