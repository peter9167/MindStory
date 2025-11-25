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
import { Trash2, Plus, GripVertical } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export type EducationLevel = 'middle-high' | 'university';

export interface SubjectScore {
  id: string;
  subject: string;
  score: string;
  grade: string;
}

export interface GradeRow {
  id: string;
  grade: string;
  semester: string;
  exam: string;
  subjectScores: SubjectScore[];
}

interface CurrentGradesTableProps {
  data: GradeRow[];
  educationLevel: EducationLevel;
  isEditMode: boolean;
  onGradeRowUpdate: (rowId: string, field: keyof GradeRow, value: string) => void;
  onSubjectScoreUpdate: (rowId: string, subjectId: string, field: keyof SubjectScore, value: string) => void;
  onAddGradeRow: () => void;
  onDeleteGradeRow: (rowId: string) => void;
  onAddSubject: (rowId: string) => void;
  onDeleteSubject: (rowId: string, subjectId: string) => void;
  onReorder?: (reorderedData: GradeRow[]) => void;
  onEducationLevelChange: (level: EducationLevel) => void;
}

// 교육 단계별 등급 옵션
const GRADE_OPTIONS = {
  'middle-high': ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  'university': ['A', 'B', 'C', 'D', 'F']
};

const EDUCATION_LEVELS = [
  { value: 'middle-high' as const, label: '중/고등학생' },
  { value: 'university' as const, label: '대학생' }
];

// 드래그 가능한 시험 행 컴포넌트
function DraggableGradeRow({
  row,
  educationLevel,
  isEditMode,
  canDelete,
  onGradeRowUpdate,
  onSubjectScoreUpdate,
  onDeleteGradeRow,
  onAddSubject,
  onDeleteSubject
}: {
  row: GradeRow;
  educationLevel: EducationLevel;
  isEditMode: boolean;
  canDelete: boolean;
  onGradeRowUpdate: (rowId: string, field: keyof GradeRow, value: string) => void;
  onSubjectScoreUpdate: (rowId: string, subjectId: string, field: keyof SubjectScore, value: string) => void;
  onDeleteGradeRow: (rowId: string) => void;
  onAddSubject: (rowId: string) => void;
  onDeleteSubject: (rowId: string, subjectId: string) => void;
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
    <div ref={setNodeRef} style={style} className="border rounded-lg p-4 bg-gray-50 mb-4">
      {/* 시험 정보 및 드래그 핸들 */}
      <div className="mb-4 space-y-3">
        <div className="flex items-center gap-2">
          {isEditMode && (
            <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
              <GripVertical className="h-5 w-5 text-gray-400 hover:text-gray-600" />
            </div>
          )}
          {isEditMode ? (
            <>
              <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:flex-wrap sm:gap-3 flex-1">
                <div className="flex flex-col space-y-1">
                  <label className="text-xs font-medium text-gray-700">학년</label>
                  <Input
                    value={row.grade}
                    onChange={(e) => onGradeRowUpdate(row.id, 'grade', e.target.value)}
                    placeholder="1"
                    className="w-full sm:w-20 h-9"
                  />
                </div>
                <div className="flex flex-col space-y-1">
                  <label className="text-xs font-medium text-gray-700">학기</label>
                  <Input
                    value={row.semester}
                    onChange={(e) => onGradeRowUpdate(row.id, 'semester', e.target.value)}
                    placeholder="1"
                    className="w-full sm:w-20 h-9"
                  />
                </div>
                <div className="flex flex-col space-y-1">
                  <label className="text-xs font-medium text-gray-700">시험</label>
                  <Input
                    value={row.exam}
                    onChange={(e) => onGradeRowUpdate(row.id, 'exam', e.target.value)}
                    placeholder="중간고사"
                    className="w-full sm:w-32 h-9"
                  />
                </div>
              </div>
              {canDelete && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!confirm('해당 시험표를 삭제하시겠습니까?')) return;
                    onDeleteGradeRow(row.id);
                  }}
                  className="text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  시험 삭제
                </Button>
              )}
            </>
          ) : (
            <div className="flex flex-wrap gap-2 text-sm font-medium">
              <span>{row.grade}학년</span>
              <span>{row.semester}학기</span>
              <span>{row.exam}</span>
            </div>
          )}
        </div>
      </div>

      {/* 과목별 점수 테이블 (데스크톱) */}
      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-white">
              {isEditMode && <TableHead className="w-12"></TableHead>}
              <TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
              <TableHead className="text-center font-semibold min-w-[80px]">점수</TableHead>
              <TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
              {isEditMode && (
                <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {row.subjectScores.map((subjectScore) => (
              <TableRow key={subjectScore.id}>
                {/* 드래그 핸들 */}
                {isEditMode && (
                  <TableCell className="w-12 cursor-grab active:cursor-grabbing">
                    <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  </TableCell>
                )}

                {/* 과목 */}
                <TableCell>
                  {isEditMode ? (
                    <Input
                      value={subjectScore.subject}
                      onChange={(e) => onSubjectScoreUpdate(row.id, subjectScore.id, 'subject', e.target.value)}
                      placeholder="과목"
                      className="h-8 text-center"
                    />
                  ) : (
                    <div className="text-center text-sm">
                      {subjectScore.subject || '-'}
                    </div>
                  )}
                </TableCell>

                {/* 점수 */}
                <TableCell>
                  {isEditMode ? (
                    <Input
                      value={subjectScore.score}
                      onChange={(e) => onSubjectScoreUpdate(row.id, subjectScore.id, 'score', e.target.value)}
                      placeholder="점수"
                      className="text-center h-8"
                    />
                  ) : (
                    <div className="text-center text-sm">
                      {subjectScore.score || '-'}
                    </div>
                  )}
                </TableCell>

                {/* 등급 선택 */}
                <TableCell>
                  {isEditMode ? (
                    <div className="flex flex-wrap gap-1 justify-center">
                      {GRADE_OPTIONS[educationLevel].map((grade) => (
                        <Button
                          key={grade}
                          onClick={() => onSubjectScoreUpdate(row.id, subjectScore.id, 'grade', grade)}
                          variant={subjectScore.grade === grade ? "default" : "outline"}
                          size="sm"
                          className="w-8 h-8 p-0 text-xs"
                        >
                          {grade}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-sm font-medium">
                      {subjectScore.grade || '-'}
                    </div>
                  )}
                </TableCell>

                {/* 삭제 버튼 */}
                {isEditMode && (
                  <TableCell>
                    <div className="flex justify-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                          onDeleteSubject(row.id, subjectScore.id);
                        }}
                        className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                        title="삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}

            {/* 과목 추가 버튼 */}
            {isEditMode && (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-4">
                  <Button
                    onClick={() => onAddSubject(row.id)}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="h-4 w-4" />
                    <span>과목 추가</span>
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* 과목별 점수 카드 (모바일) */}
      <div className="block md:hidden max-h-[500px] overflow-y-auto space-y-3">
        {row.subjectScores.map((subjectScore) => (
          <div key={subjectScore.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
            {/* 과목 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">과목</div>
              {isEditMode ? (
                <Input
                  value={subjectScore.subject}
                  onChange={(e) => onSubjectScoreUpdate(row.id, subjectScore.id, 'subject', e.target.value)}
                  placeholder="과목"
                  className="h-8"
                />
              ) : (
                <div className="text-sm font-medium">{subjectScore.subject || '-'}</div>
              )}
            </div>

            {/* 점수 */}
            <div>
              <div className="text-xs text-gray-500 mb-1">점수</div>
              {isEditMode ? (
                <Input
                  value={subjectScore.score}
                  onChange={(e) => onSubjectScoreUpdate(row.id, subjectScore.id, 'score', e.target.value)}
                  placeholder="점수"
                  className="h-8"
                />
              ) : (
                <div className="text-sm">{subjectScore.score || '-'}</div>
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
                      onClick={() => onSubjectScoreUpdate(row.id, subjectScore.id, 'grade', grade)}
                      variant={subjectScore.grade === grade ? "default" : "outline"}
                      size="sm"
                      className="w-8 h-8 p-0 text-xs"
                    >
                      {grade}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="text-sm font-medium">{subjectScore.grade || '-'}</div>
              )}
            </div>

            {/* 작업 */}
            {isEditMode && (
              <div className="pt-2 border-t border-gray-200">
                <div className="text-xs text-gray-500 mb-1">작업</div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!confirm('해당 과목을 삭제하시겠습니까?')) return;
                    onDeleteSubject(row.id, subjectScore.id);
                  }}
                  className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  과목 삭제
                </Button>
              </div>
            )}
          </div>
        ))}

        {/* 과목 추가 버튼 - 모바일 */}
        {isEditMode && (
          <div className="pt-2">
            <Button
              onClick={() => onAddSubject(row.id)}
              variant="outline"
              size="sm"
              className="w-full flex items-center justify-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>과목 추가</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CurrentGradesTable({
  data,
  educationLevel,
  isEditMode,
  onGradeRowUpdate,
  onSubjectScoreUpdate,
  onAddGradeRow,
  onDeleteGradeRow,
  onAddSubject,
  onDeleteSubject,
  onReorder,
  onEducationLevelChange
}: CurrentGradesTableProps) {
  const [orderedData, setOrderedData] = useState<GradeRow[]>(data);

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

    let reorderedItems: GradeRow[] | null = null;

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

  const canDelete = orderedData.length > 1;

  return (
    <div className="space-y-6">
      {/* 교육 단계 선택 */}
      <div className="flex flex-col space-y-1">
        <label className="text-xs font-medium text-gray-700">교육단계</label>
        <Select
          value={educationLevel}
          onValueChange={(value: EducationLevel) => onEducationLevelChange(value)}
          disabled={!isEditMode}
        >
          <SelectTrigger className="w-full sm:w-40 h-9">
            <SelectValue placeholder="선택" />
          </SelectTrigger>
          <SelectContent>
            {EDUCATION_LEVELS.map((level) => (
              <SelectItem key={level.value} value={level.value}>
                {level.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 등급 체계 안내 */}
      <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
        <div className="text-sm text-blue-800">
          <strong>선택된 등급 체계:</strong>
          <div className="mt-1 flex flex-wrap gap-1">
            {GRADE_OPTIONS[educationLevel].map((grade, index) => (
              <span key={grade} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                {grade}
                {educationLevel === 'middle-high' && index === 0 && ' (최상위)'}
                {educationLevel === 'middle-high' && index === GRADE_OPTIONS[educationLevel].length - 1 && ' (최하위)'}
                {educationLevel === 'university' && grade === 'A' && ' (최상)'}
                {educationLevel === 'university' && grade === 'F' && ' (낙제)'}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 시험 목록 (드래그 앤 드롭 가능) */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={orderedData.map(item => item.id)}
          strategy={verticalListSortingStrategy}
        >
          {orderedData.map((row) => (
            <DraggableGradeRow
              key={row.id}
              row={row}
              educationLevel={educationLevel}
              isEditMode={isEditMode}
              canDelete={canDelete}
              onGradeRowUpdate={onGradeRowUpdate}
              onSubjectScoreUpdate={onSubjectScoreUpdate}
              onDeleteGradeRow={onDeleteGradeRow}
              onAddSubject={onAddSubject}
              onDeleteSubject={onDeleteSubject}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
}
