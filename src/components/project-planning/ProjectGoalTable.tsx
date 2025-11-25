'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, Plus, Trash2 } from 'lucide-react';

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
}

// 테이블 행 컴포넌트
function GoalRow({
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
  return (
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      <td className="px-4 py-3 text-center w-[100px] bg-white">
        {isEditMode ? (
          <Select
            value={goal.category || undefined}
            onValueChange={(value) => onUpdate(goal.id, { category: value })}
          >
            <SelectTrigger className="w-[100px] h-8 justify-center text-center text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm focus-visible:ring-0">
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="학습">학습</SelectItem>
              <SelectItem value="학습 외">학습 외</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800 text-center">{goal.category || '-'}</span>
        )}
      </td>

      <td className="px-4 py-3 text-center w-auto bg-white">
        {isEditMode ? (
          <DebouncedInput
            value={goal.goal || ''}
            onChange={(value) => onUpdate(goal.id, { goal: value })}
            placeholder="구체적인 목표 입력"
            className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm focus-visible:ring-0"
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800">{goal.goal || '-'}</span>
        )}
      </td>

      <td className="px-4 py-3 text-center w-[80px] bg-white">
        {isEditMode ? (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={goal.confirmed}
              onCheckedChange={(checked) => onUpdate(goal.id, { confirmed: !!checked })}
              className="w-5 h-5"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center">
            {goal.confirmed ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <div className="w-5 h-5 border-2 border-gray-300 rounded" />
            )}
          </div>
        )}
      </td>

      {isEditMode && (
        <td className="px-4 py-3 text-center w-[80px] bg-white">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
              onDelete(goal.id);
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

export default function ProjectGoalTable({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAdd
}: ProjectGoalTableProps) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <h4 className="text-base sm:text-lg font-semibold text-gray-800 whitespace-nowrap">프로젝트 목표</h4>
        {isEditMode && (
          <Button
            onClick={onAdd}
            size="sm"
            className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
          >
            <Plus className="h-4 w-4" />
            <span className="text-sm">목표 추가</span>
          </Button>
        )}
      </div>

      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden lg:block border border-gray-300 rounded-lg overflow-hidden">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#3d7a5e] border-b border-gray-300">
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300 rounded-tl-md whitespace-nowrap">
                카테고리 <span className="text-yellow-400">*</span>
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300 whitespace-nowrap">
                목표 <span className="text-yellow-400">*</span>
              </th>
              <th className={`px-4 py-3.5 text-center text-sm font-semibold text-white ${isEditMode ? 'border-r border-gray-300' : ''} ${!isEditMode ? 'rounded-tr-md' : ''}`}>
                확인
              </th>
              {isEditMode && (
                <th className="px-4 py-3.5 text-center text-sm font-semibold text-white rounded-tr-md">
                  작업
                </th>
              )}
            </tr>
          </thead>

          <tbody className="bg-white">
            {data.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center"></td>
                <td className="px-4 py-8 text-center text-gray-500">
                  {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
                </td>
                <td className="px-4 py-8 text-center"></td>
                {isEditMode && <td className="px-2 py-8 text-center"></td>}
              </tr>
            ) : (
              data.map((goal) => (
                <GoalRow
                  key={goal.id}
                  goal={goal}
                  isEditMode={isEditMode}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block lg:hidden max-h-[500px] overflow-y-auto space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
          </div>
        ) : (
          data.map((goal) => (
            <div key={goal.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
              {/* 카테고리 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block whitespace-nowrap">
                  카테고리 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <Select
                    value={goal.category || undefined}
                    onValueChange={(value) => onUpdate(goal.id, { category: value })}
                  >
                    <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="학습">학습</SelectItem>
                      <SelectItem value="학습 외">학습 외</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="text-sm text-gray-900 font-medium">{goal.category || '-'}</div>
                )}
              </div>

              {/* 목표 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block whitespace-nowrap">
                  목표 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <DebouncedInput
                    value={goal.goal || ''}
                    onChange={(value) => onUpdate(goal.id, { goal: value })}
                    placeholder="구체적인 목표 입력"
                    className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium">{goal.goal || '-'}</div>
                )}
              </div>

              {/* 확인 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">확인</Label>
                <div className="flex items-center justify-start">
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
              </div>

              {/* 삭제 버튼 (편집 모드에서만 표시) */}
              {isEditMode && (
                <div className="pt-1.5 sm:pt-2 border-t border-gray-300">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
                      onDelete(goal.id);
                    }}
                    className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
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