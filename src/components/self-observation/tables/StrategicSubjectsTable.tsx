'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

// 전략과목 테이블 컬럼 너비
const STRATEGIC_SUBJECTS_COLUMN_WIDTHS = {
  drag: 'w-12',
  rank: 'w-[100px]',
  subjectType: 'w-[130px]',
  subjectName: 'w-[120px]',
  targetScore: 'w-[100px]',
  grade: 'w-[120px]',
  resources: 'w-[150px]',
  support: 'w-[150px]',
  actions: 'w-[80px]',
};

export type EducationLevel = 'middle-high' | 'university';

export interface StrategicSubjectRow {
  id: string;
  rank: '1순위' | '2순위';
  subjectType: '전략과목1' | '전략과목2' | '취약과목1' | '취약과목2' | '주요과목1' | '주요과목2';
  subjectName: string;
  targetScore: string;
  grade: string;
  resources: string;
  support: string;
}

interface StrategicSubjectsTableProps {
  data: StrategicSubjectRow[];
  educationLevel: EducationLevel;
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<StrategicSubjectRow>) => void;
  onDelete: (id: string) => void;
  onReorder?: (reorderedData: StrategicSubjectRow[]) => void;
  minRows?: number;
}

// 순위 옵션
const RANK_OPTIONS = [
  { value: '1순위', label: '1순위' },
  { value: '2순위', label: '2순위' }
] as const;

// 전략 과목 유형 옵션
const SUBJECT_TYPE_OPTIONS = [
  { value: '전략과목1', label: '전략과목 1', color: 'bg-blue-100 text-blue-700' },
  { value: '전략과목2', label: '전략과목 2', color: 'bg-blue-100 text-blue-700' },
  { value: '취약과목1', label: '취약과목 1', color: 'bg-red-100 text-red-700' },
  { value: '취약과목2', label: '취약과목 2', color: 'bg-red-100 text-red-700' },
  { value: '주요과목1', label: '주요과목 1', color: 'bg-green-100 text-green-700' },
  { value: '주요과목2', label: '주요과목 2', color: 'bg-green-100 text-green-700' }
] as const;

// 교육 단계별 등급 옵션
const GRADE_OPTIONS = {
  'middle-high': ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  'university': ['A', 'B', 'C', 'D', 'F']
};

// 드래그 가능한 행 컴포넌트
function DraggableRow({
  row,
  educationLevel,
  isEditMode,
  onUpdate,
  onDelete,
  canDelete
}: {
  row: StrategicSubjectRow;
  educationLevel: EducationLevel;
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<StrategicSubjectRow>) => void;
  onDelete: (id: string) => void;
  canDelete: boolean;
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
    <tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
      {/* 드래그 핸들 */}
      {isEditMode && (
        <TableCell className={`${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.drag} cursor-grab active:cursor-grabbing`}>
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </TableCell>
      )}

      {/* 순위 */}
      <TableCell>
        {isEditMode ? (
          <Select
            value={row.rank}
            onValueChange={(value: typeof row.rank) => onUpdate(row.id, { rank: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RANK_OPTIONS.map((rank) => (
                <SelectItem key={rank.value} value={rank.value}>
                  {rank.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="text-center text-sm font-medium">
            {row.rank}
          </div>
        )}
      </TableCell>

      {/* 전략 과목 */}
      <TableCell>
        {isEditMode ? (
          <Select
            value={row.subjectType}
            onValueChange={(value: typeof row.subjectType) => onUpdate(row.id, { subjectType: value })}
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
          <div className="text-center">
            {(() => {
              const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === row.subjectType);
              return (
                <span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
                  {type?.label || row.subjectType}
                </span>
              );
            })()}
          </div>
        )}
      </TableCell>

      {/* 과목 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={row.subjectName}
            onChange={(e) => onUpdate(row.id, { subjectName: e.target.value })}
            placeholder="과목"
            className="h-9"
          />
        ) : (
          <div className="text-center text-sm">
            {row.subjectName || '-'}
          </div>
        )}
      </TableCell>

      {/* 목표점수 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={row.targetScore}
            onChange={(e) => onUpdate(row.id, { targetScore: e.target.value })}
            placeholder="목표점수"
            className="text-center h-9"
          />
        ) : (
          <div className="text-center text-sm">
            {row.targetScore || '-'}
          </div>
        )}
      </TableCell>

      {/* 등급 */}
      <TableCell>
        {isEditMode ? (
          <div className="flex flex-wrap gap-1 justify-center">
            {GRADE_OPTIONS[educationLevel].map((grade) => (
              <Button
                key={grade}
                onClick={() => onUpdate(row.id, { grade })}
                variant={row.grade === grade ? "default" : "outline"}
                size="sm"
                className="w-8 h-8 p-0 text-xs"
              >
                {grade}
              </Button>
            ))}
          </div>
        ) : (
          <div className="text-center text-sm font-medium">
            {row.grade || '-'}
          </div>
        )}
      </TableCell>

      {/* 활용자료 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={row.resources}
            onChange={(e) => onUpdate(row.id, { resources: e.target.value })}
            placeholder="활용자료"
            className="h-9"
          />
        ) : (
          <div className="text-sm">
            {row.resources || '-'}
          </div>
        )}
      </TableCell>

      {/* 활용 자원 */}
      <TableCell>
        {isEditMode ? (
          <Input
            value={row.support}
            onChange={(e) => onUpdate(row.id, { support: e.target.value })}
            placeholder="활용 자원"
            className="h-9"
          />
        ) : (
          <div className="text-sm">
            {row.support || '-'}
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
              onDelete(row.id);
            }}
            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
            title="삭제"
            disabled={!canDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      )}
    </tr>
  );
}

export default function StrategicSubjectsTable({
  data,
  educationLevel,
  isEditMode,
  onUpdate,
  onDelete,
  onReorder,
  minRows = 1
}: StrategicSubjectsTableProps) {
  const [orderedData, setOrderedData] = useState<StrategicSubjectRow[]>(data);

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

    let reorderedItems: StrategicSubjectRow[] | null = null;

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

  const canDelete = orderedData.length > minRows;

  return (
    <>
      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden md:block overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Table className="table-fixed">
            <TableHeader>
              <TableRow className="bg-gray-50">
                {isEditMode && <TableHead className={STRATEGIC_SUBJECTS_COLUMN_WIDTHS.drag} />}
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.rank}`}>순위</TableHead>
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.subjectType}`}>전략 과목</TableHead>
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.subjectName}`}>과목</TableHead>
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.targetScore}`}>목표점수</TableHead>
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.grade}`}>등급</TableHead>
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.resources}`}>활용자료</TableHead>
                <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.support}`}>활용 자원</TableHead>
                {isEditMode && (
                  <TableHead className={`text-center font-semibold ${STRATEGIC_SUBJECTS_COLUMN_WIDTHS.actions}`}>작업</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {orderedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isEditMode ? 9 : 7} className="px-4 py-8 text-center text-gray-500">
                    등록된 전략과목이 없습니다.
                    {isEditMode && <p className="text-sm mt-2">과목 추가 버튼을 클릭하여 전략과목을 추가하세요.</p>}
                  </TableCell>
                </TableRow>
              ) : (
                <SortableContext
                  items={orderedData.map(item => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {orderedData.map((row) => (
                    <DraggableRow
                      key={row.id}
                      row={row}
                      educationLevel={educationLevel}
                      isEditMode={isEditMode}
                      onUpdate={onUpdate}
                      onDelete={onDelete}
                      canDelete={canDelete}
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
            {isEditMode ? '과목 추가 버튼을 클릭하여 전략과목을 추가하세요.' : '등록된 전략과목이 없습니다.'}
          </div>
        ) : (
          orderedData.map((row) => (
            <div key={row.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
            {/* 순위 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">순위</div>
              {isEditMode ? (
                <Select
                  value={row.rank}
                  onValueChange={(value: typeof row.rank) => onUpdate(row.id, { rank: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RANK_OPTIONS.map((rank) => (
                      <SelectItem key={rank.value} value={rank.value}>
                        {rank.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm font-medium">{row.rank}</div>
              )}
            </div>

            {/* 전략 과목 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">전략 과목</div>
              {isEditMode ? (
                <Select
                  value={row.subjectType}
                  onValueChange={(value: typeof row.subjectType) => onUpdate(row.id, { subjectType: value })}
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
                    const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === row.subjectType);
                    return (
                      <span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
                        {type?.label || row.subjectType}
                      </span>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* 과목 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">과목</div>
              {isEditMode ? (
                <Input
                  value={row.subjectName}
                  onChange={(e) => onUpdate(row.id, { subjectName: e.target.value })}
                  placeholder="과목"
                  className="h-9"
                />
              ) : (
                <div className="text-sm">{row.subjectName || '-'}</div>
              )}
            </div>

            {/* 목표점수 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">목표점수</div>
              {isEditMode ? (
                <Input
                  value={row.targetScore}
                  onChange={(e) => onUpdate(row.id, { targetScore: e.target.value })}
                  placeholder="목표점수"
                  className="h-9"
                />
              ) : (
                <div className="text-sm">{row.targetScore || '-'}</div>
              )}
            </div>

            {/* 등급 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">등급</div>
              {isEditMode ? (
                <div className="flex flex-wrap gap-1">
                  {GRADE_OPTIONS[educationLevel].map((grade) => (
                    <Button
                      key={grade}
                      onClick={() => onUpdate(row.id, { grade })}
                      variant={row.grade === grade ? "default" : "outline"}
                      size="sm"
                      className="w-8 h-8 p-0 text-xs"
                    >
                      {grade}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="text-sm font-medium">{row.grade || '-'}</div>
              )}
            </div>

            {/* 활용자료 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">활용자료</div>
              {isEditMode ? (
                <Input
                  value={row.resources}
                  onChange={(e) => onUpdate(row.id, { resources: e.target.value })}
                  placeholder="활용자료"
                  className="h-9"
                />
              ) : (
                <div className="text-sm">{row.resources || '-'}</div>
              )}
            </div>

            {/* 활용 자원 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">활용 자원</div>
              {isEditMode ? (
                <Input
                  value={row.support}
                  onChange={(e) => onUpdate(row.id, { support: e.target.value })}
                  placeholder="활용 자원"
                  className="h-9"
                />
              ) : (
                <div className="text-sm">{row.support || '-'}</div>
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
                    onDelete(row.id);
                  }}
                  className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                  disabled={!canDelete}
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
