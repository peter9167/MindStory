'use client';

import { Button } from '@/components/ui/button';
import HoursTimePicker from '@/components/ui/hours-time-picker';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { parseTimeType, formatTimeForApi } from '@/lib/time-utils';

/**
 * 프로젝트 목표 데이터 구조
 */
interface ProjectGoal {
  id: string;
  category: string;
  goal: string;
}

/**
 * 학습 계획 데이터 구조
 */
interface StudyPlan {
  id: string;
  subject: string;
  learningContent: string;
  targetGoal: string;
  projectGoalId?: string;
  resources: string;
  expectedHours: Date | string | null;
  confirmed: boolean;
}

/**
 * StudyPlanTable 컴포넌트 Props
 */
interface StudyPlanTableProps {
  data: StudyPlan[];
  projectGoals: ProjectGoal[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedPlan: Partial<StudyPlan>) => void;
  onDelete: (id: string) => void;
}

/**
 * 학습 계획 테이블 컴포넌트
 */
export default function StudyPlanTable({
  data,
  projectGoals,
  isEditMode,
  onUpdate,
  onDelete
}: StudyPlanTableProps) {

  /**
   * 항목 삭제 처리
   */
  const handleDelete = (id: string) => {
    onDelete(id);
    toast.success('학습 계획이 삭제되었습니다.');
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 border border-gray-200 rounded-lg">
        <colgroup><col className={isEditMode ? "w-[8%]" : "w-[10%]"} /><col className={isEditMode ? "w-[20%]" : "w-[22%]"} /><col className={isEditMode ? "w-[20%]" : "w-[22%]"} /><col className={isEditMode ? "w-[18%]" : "w-[20%]"} /><col className={isEditMode ? "w-[18%]" : "w-[14%]"} /><col className={isEditMode ? "w-[8%]" : "w-[10%]"} /><col className="w-[4%]" /><col className={isEditMode ? "w-[4%]" : "w-[0%]"} /></colgroup>
        <thead>
          <tr className="bg-gray-50">
            <th className="border-r border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-900 first:rounded-tl-lg">
              과목
            </th>
            <th className="border-r border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-900">
              학습 내용
            </th>
            <th className="border-r border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-900">
              도달 목표
            </th>
            <th className="border-r border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-900">
              활용 자원
            </th>
            <th className="border-r border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-900">
              연결된 목표
            </th>
            <th className="border-r border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-900">
              예상시간
            </th>
            <th className={`px-4 py-3 text-center text-sm font-semibold text-gray-900 ${isEditMode ? 'border-r border-gray-200' : 'rounded-tr-lg'}`}>
              확인
            </th>
            {isEditMode && (
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 rounded-tr-lg">
                액션
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((plan, index) => (
            <tr key={plan.id} className="hover:bg-gray-50">
              {/* 과목 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b first:border-l-0">
                {isEditMode ? (
                  <div className="flex h-full">
                    <Input
                      value={plan.subject || ''}
                      onChange={(e) => onUpdate(plan.id, { subject: e.target.value })}
                      className="w-full flex-1 border-gray-300 rounded-md"
                      placeholder="과목명"
                    />
                  </div>
                ) : (
                  <span className="text-sm text-gray-900 font-medium">
                    {plan.subject}
                  </span>
                )}
              </td>

              {/* 학습 내용 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <Textarea
                    value={plan.learningContent || ''}
                    onChange={(e) => onUpdate(plan.id, { learningContent: e.target.value })}
                    className="w-full min-h-[80px] resize-none border-gray-300 rounded-md"
                    placeholder="구체적인 학습 내용"
                  />
                ) : (
                  <span className="text-sm text-gray-700 whitespace-pre-wrap">
                    {plan.learningContent}
                  </span>
                )}
              </td>

              {/* 도달 목표 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <Textarea
                    value={plan.targetGoal || ''}
                    onChange={(e) => onUpdate(plan.id, { targetGoal: e.target.value })}
                    className="w-full min-h-[80px] resize-none border-gray-300 rounded-md"
                    placeholder="달성하고자 하는 목표"
                  />
                ) : (
                  <span className="text-sm text-gray-700 whitespace-pre-wrap">
                    {plan.targetGoal}
                  </span>
                )}
              </td>

              {/* 활용 자원 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <Textarea
                    value={plan.resources || ''}
                    onChange={(e) => onUpdate(plan.id, { resources: e.target.value })}
                    className="w-full min-h-[80px] resize-none border-gray-300 rounded-md"
                    placeholder="교재, 도구 등"
                  />
                ) : (
                  <span className="text-sm text-gray-700 whitespace-pre-wrap">
                    {plan.resources}
                  </span>
                )}
              </td>

              {/* 연결된 목표 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <Select
                    value={plan.projectGoalId || 'none'}
                    onValueChange={(value) => onUpdate(plan.id, { projectGoalId: value === 'none' ? undefined : value })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="목표 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">선택 안함</SelectItem>
                      {projectGoals.map((goal) => (
                        <SelectItem key={goal.id} value={goal.id}>
                          <div className="flex flex-col items-start">
                            <span className="font-medium text-xs text-gray-600">{goal.category}</span>
                            <span className="text-sm">{goal.goal}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <span className="text-sm text-gray-700">
                    {plan.projectGoalId ? (
                      (() => {
                        const linkedGoal = projectGoals.find(g => g.id === plan.projectGoalId);
                        return linkedGoal ? (
                          <div className="flex flex-col">
                            <span className="font-medium text-xs text-gray-600">{linkedGoal.category}</span>
                            <span className="text-sm">{linkedGoal.goal}</span>
                          </div>
                        ) : '목표 없음';
                      })()
                    ) : '연결 안함'}
                  </span>
                )}
              </td>

              {/* 예상시간 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <HoursTimePicker
                    date={parseTimeType(plan.expectedHours)}
                    setDate={(newDate) => onUpdate(plan.id, { expectedHours: formatTimeForApi(newDate) })}
                  />
                ) : (
                  <span className="text-sm text-gray-700">
                    {plan.expectedHours
                      ? (() => {
                          const time = parseTimeType(plan.expectedHours);
                          return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
                        })()
                      : '-'}
                  </span>
                )}
              </td>

              {/* 확인 */}
              <td className={`px-4 py-3 text-center border-b ${isEditMode ? 'border-r border-gray-200' : ''} ${index === data.length - 1 && !isEditMode ? 'rounded-br-lg' : ''}`}>
                {isEditMode ? (
                  <input
                    type="checkbox"
                    checked={plan.confirmed}
                    onChange={(e) => onUpdate(plan.id, { confirmed: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-2 border-gray-300 rounded focus:ring-blue-500"
                  />
                ) : (
                  <div className="flex justify-center">
                    {plan.confirmed ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <div className="w-4 h-4 border-2 border-gray-300 rounded" />
                    )}
                  </div>
                )}
              </td>

              {/* 액션 버튼 */}
              {isEditMode && (
                <td className={`px-4 py-3 border-b ${index === data.length - 1 ? 'rounded-br-lg' : ''}`}>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => handleDelete(plan.id)}
                      size="sm"
                      variant="destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {/* 데이터가 없을 때 표시할 메시지 */}
      {data.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>등록된 학습 계획이 없습니다.</p>
          {isEditMode && (
            <p className="text-sm mt-2">우상단의 &apos;학습 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>
          )}
        </div>
      )}
    </div>
  );
}