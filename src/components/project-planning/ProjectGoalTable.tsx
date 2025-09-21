'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Save } from 'lucide-react';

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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full" />
          <h4 className="font-medium text-gray-800">프로젝트 목표</h4>
        </div>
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

      <div className="border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                카테고리
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                목표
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
                        className="w-full h-8"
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
                        className="w-full h-8"
                      />
                    ) : (
                      <span className="text-sm text-gray-900">{goal.goal || '-'}</span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={goal.confirmed}
                      onChange={(e) => onUpdate(goal.id, { confirmed: e.target.checked })}
                      disabled={!isEditMode}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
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

      {data.length > 0 && (
        <div className="text-sm text-gray-500 text-right">
          총 {data.length}개의 목표
        </div>
      )}
    </div>
  );
}