'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Trash2, Save, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProjectGoal {
  id: string;
  category: string;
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

export default function ProjectGoalTable({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAdd
}: ProjectGoalTableProps) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm sm:text-base font-medium text-gray-800">프로젝트 목표</h4>
        {isEditMode && (
          <Button
            onClick={onAdd}
            size="sm"
            variant="outline"
            className="flex items-center space-x-1"
          >
            <Plus className="h-3 w-3" />
            <span>목표 추가</span>
          </Button>
        )}
      </div>

      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden md:block border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                카테고리 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                목표 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                확인
              </th>
              {isEditMode && (
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  작업
                </th>
              )}
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {data.length === 0 ? (
              <tr>
                <td colSpan={isEditMode ? 4 : 3} className="px-4 py-8 text-center text-gray-500">
                  {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
                </td>
              </tr>
            ) : (
              data.map((goal) => (
                <tr key={goal.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {isEditMode ? (
                      <Input
                        value={goal.category || ''}
                        onChange={(e) => onUpdate(goal.id, { category: e.target.value })}
                        placeholder="학습"
                        className={cn(
                          "w-full h-8",
                          !goal.category?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
                        )}
                      />
                    ) : (
                      <span className="text-sm text-gray-900">{goal.category || '-'}</span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    {isEditMode ? (
                      <Input
                        value={goal.goal || ''}
                        onChange={(e) => onUpdate(goal.id, { goal: e.target.value })}
                        placeholder="구체적인 목표 입력"
                        className={cn(
                          "w-full h-8",
                          !goal.goal?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
                        )}
                      />
                    ) : (
                      <span className="text-sm text-gray-900">{goal.goal || '-'}</span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-center">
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
                          <div className="w-5 h-5 border-2 border-gray-300 rounded"></div>
                        )}
                      </div>
                    )}
                  </td>

                  {isEditMode && (
                    <td className="px-4 py-3 text-center">
                      <Button
                        onClick={() => onDelete(goal.id)}
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block md:hidden space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
          </div>
        ) : (
          data.map((goal) => (
            <div key={goal.id} className="border border-gray-200 rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
              {/* 카테고리 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  카테고리 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Input
                    value={goal.category || ''}
                    onChange={(e) => onUpdate(goal.id, { category: e.target.value })}
                    placeholder="학습"
                    className={cn(
                      "text-sm",
                      !goal.category?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
                    )}
                  />
                ) : (
                  <div className="text-sm text-gray-900">{goal.category || '-'}</div>
                )}
              </div>

              {/* 목표 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  목표 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Input
                    value={goal.goal || ''}
                    onChange={(e) => onUpdate(goal.id, { goal: e.target.value })}
                    placeholder="구체적인 목표 입력"
                    className={cn(
                      "text-sm",
                      !goal.goal?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
                    )}
                  />
                ) : (
                  <div className="text-sm text-gray-900">{goal.goal || '-'}</div>
                )}
              </div>

              {/* 확인 */}
              <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-md">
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
                    <div className="w-5 h-5 border-2 border-gray-300 rounded"></div>
                  )
                )}
              </div>

              {/* 삭제 버튼 (편집 모드에서만 표시) */}
              {isEditMode && (
                <div className="pt-1.5 sm:pt-2 border-t border-gray-200">
                  <Button
                    onClick={() => onDelete(goal.id)}
                    size="sm"
                    variant="ghost"
                    className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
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