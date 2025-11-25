'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trash2, GripVertical } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface ExamScope {
  id: string;
  subject: string;
  scope: string;
  count: number | string;
  resources: string;
}

interface ExamScopesTableProps {
  data: ExamScope[];
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<ExamScope>) => void;
  onDelete: (id: string) => void;
  onReorder?: (reorderedData: ExamScope[]) => void;
}

// 드래그 가능한 행 컴포넌트
function DraggableRow({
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
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: scope.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <TableRow ref={setNodeRef} style={style}>
      {/* 드래그 핸들 */}
      {isEditMode && (
        <TableCell className="w-12 cursor-grab active:cursor-grabbing">
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </TableCell>
      )}

      {/* 과목 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={scope.subject}
            onChange={(e) => onUpdate(scope.id, { subject: e.target.value })}
            placeholder="과목"
            className="h-9"
          />
        ) : (
          <div className="text-center text-sm font-medium">
            {scope.subject || '-'}
          </div>
        )}
      </TableCell>

      {/* 예상 범위 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={scope.scope}
            onChange={(e) => onUpdate(scope.id, { scope: e.target.value })}
            placeholder="예: 1단원~3단원"
            className="h-9"
          />
        ) : (
          <div className="text-sm">
            {scope.scope || '-'}
          </div>
        )}
      </TableCell>

      {/* 개수(쪽) */}
      <TableCell>
        {isEditMode ? (
          <Input
            type="number"
            value={scope.count}
            onChange={(e) => {
              const value = e.target.value;
              onUpdate(scope.id, { count: value === '' ? '' : parseInt(value) || '' });
            }}
            placeholder="쪽 수"
            className="text-center h-9"
            min="0"
          />
        ) : (
          <div className="text-center text-sm">
            {scope.count ? `${scope.count}쪽` : '-'}
          </div>
        )}
      </TableCell>

      {/* 활용자료 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={scope.resources}
            onChange={(e) => onUpdate(scope.id, { resources: e.target.value })}
            placeholder="교과서, 문제집 등"
            className="h-9"
          />
        ) : (
          <div className="text-sm">
            {scope.resources || '-'}
          </div>
        )}
      </TableCell>

      {/* 삭제 버튼 */}
      {isEditMode && (
        <TableCell>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
              onDelete(scope.id);
            }}
            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
            title="삭제"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  );
}

export default function ExamScopesTable({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onReorder
}: ExamScopesTableProps) {
  const [orderedData, setOrderedData] = useState<ExamScope[]>(data);

  // data prop 변경 시 orderedData 업데이트
  useEffect(() => {
    setOrderedData(data);
  }, [data]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    let reorderedItems: ExamScope[] | null = null;

    setOrderedData((currentItems) => {
      const oldIndex = currentItems.findIndex((item) => item.id === active.id);
      const newIndex = currentItems.findIndex((item) => item.id === over.id);

      if (oldIndex === -1 || newIndex === -1) {
        return currentItems;
      }

      reorderedItems = arrayMove(currentItems, oldIndex, newIndex);
      return reorderedItems;
    });

    // setState 외부에서 콜백 실행
    if (reorderedItems && onReorder) {
      onReorder(reorderedItems);
    }
  }, [onReorder]);

  return (
    <>
      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden md:block overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                {isEditMode && <TableHead className="w-12"></TableHead>}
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
              {orderedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isEditMode ? 6 : 4} className="px-4 py-8 text-center text-gray-500">
                    등록된 예상 시험범위가 없습니다.
                    {isEditMode && <p className="text-sm mt-2">과목 추가 버튼을 클릭하여 예상 시험범위를 추가하세요.</p>}
                  </TableCell>
                </TableRow>
              ) : (
                <SortableContext
                  items={orderedData.map(item => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {orderedData.map((scope) => (
                    <DraggableRow
                      key={scope.id}
                      scope={scope}
                      isEditMode={isEditMode}
                      onUpdate={onUpdate}
                      onDelete={onDelete}
                    />
                  ))}
                </SortableContext>
              )}
            </TableBody>
          </Table>
        </DndContext>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block md:hidden max-h-[500px] overflow-y-auto space-y-3">
        {orderedData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {isEditMode ? '과목 추가 버튼을 클릭하여 예상 시험범위를 추가하세요.' : '등록된 예상 시험범위가 없습니다.'}
          </div>
        ) : (
          orderedData.map((scope) => (
            <div key={scope.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
            {/* 과목 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">과목</div>
              {isEditMode ? (
                <Input
                  value={scope.subject}
                  onChange={(e) => onUpdate(scope.id, { subject: e.target.value })}
                  placeholder="과목"
                  className="h-9"
                />
              ) : (
                <div className="text-sm font-medium">{scope.subject || '-'}</div>
              )}
            </div>

            {/* 예상 범위 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">예상 범위</div>
              {isEditMode ? (
                <Input
                  value={scope.scope}
                  onChange={(e) => onUpdate(scope.id, { scope: e.target.value })}
                  placeholder="예: 1단원~3단원"
                  className="h-9"
                />
              ) : (
                <div className="text-sm">{scope.scope || '-'}</div>
              )}
            </div>

            {/* 개수(쪽) */}
            <div>
              <div className="text-xs text-gray-500 mb-1">개수(쪽)</div>
              {isEditMode ? (
                <Input
                  type="number"
                  value={scope.count}
                  onChange={(e) => {
                    const value = e.target.value;
                    onUpdate(scope.id, { count: value === '' ? '' : parseInt(value) || '' });
                  }}
                  placeholder="쪽 수"
                  className="h-9"
                  min="0"
                />
              ) : (
                <div className="text-sm">{scope.count ? `${scope.count}쪽` : '-'}</div>
              )}
            </div>

            {/* 활용자료 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">활용자료</div>
              {isEditMode ? (
                <Input
                  value={scope.resources}
                  onChange={(e) => onUpdate(scope.id, { resources: e.target.value })}
                  placeholder="교과서, 문제집 등"
                  className="h-9"
                />
              ) : (
                <div className="text-sm">{scope.resources || '-'}</div>
              )}
            </div>

            {/* 삭제 버튼 */}
            {isEditMode && (
              <div className="pt-2 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                    onDelete(scope.id);
                  }}
                  className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  과목 삭제
                </Button>
              </div>
            )}
          </div>
          ))
        )}
      </div>
    </>
  );
}
