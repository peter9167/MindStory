'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { TimePicker } from '@/components/ui/time-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { parseMinutesToDate } from '@/lib/time-utils';
import { CheckCircle, Trash2 } from 'lucide-react';
import { SubjectSelect } from '@/components/ui/subject-select';

/**
 * 학습 계획 데이터 구조
 */
interface StudyPlan {
  id: string;
  subject: string;
  learningContent: string;
  targetGoal: string;
  resources: string;
  expectedHours: number | null;
  confirmed: boolean;
}

/**
 * StudyPlanTable 컴포넌트 Props
 */
interface StudyPlanTableProps {
  data: StudyPlan[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedPlan: Partial<StudyPlan>) => void;
  onDelete: (id: string) => void;
}

// 학습 계획 행 컴포넌트
function PlanRow({
  plan,
  isEditMode,
  onUpdate,
  onDelete
}: {
  plan: StudyPlan;
  isEditMode: boolean;
  onUpdate: (id: string, updatedPlan: Partial<StudyPlan>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="hover">
      {/* 과목 */}
      <td className="px-2 py-3 text-center w-[100px]">
        {isEditMode ? (
          <SubjectSelect
            value={plan.subject}
            onChange={(value) => onUpdate(plan.id, { subject: value })}
            className="w-full text-center"
            placeholder="과목"
          />
        ) : (
          <span className="text-sm text-gray-900 font-medium">
            {plan.subject}
          </span>
        )}
      </td>

      {/* 학습 내용 */}
      <td className="px-4 py-3 text-center">
        {isEditMode ? (
          <Textarea
            value={plan.learningContent}
            onChange={(e) => onUpdate(plan.id, { learningContent: e.target.value })}
            className="w-full min-h-[80px] resize-none text-center"
            placeholder="구체적인 학습 내용"
          />
        ) : (
          <span className="text-sm text-gray-700 whitespace-pre-wrap">
            {plan.learningContent}
          </span>
        )}
      </td>

      {/* 도달 목표 */}
      <td className="px-4 py-3 text-center">
        {isEditMode ? (
          <Textarea
            value={plan.targetGoal}
            onChange={(e) => onUpdate(plan.id, { targetGoal: e.target.value })}
            className="w-full min-h-[80px] resize-none text-center"
            placeholder="달성하고자 하는 목표"
          />
        ) : (
          <span className="text-sm text-gray-700 whitespace-pre-wrap">
            {plan.targetGoal}
          </span>
        )}
      </td>

      {/* 활용 자원 */}
      <td className="px-4 py-3 text-center">
        {isEditMode ? (
          <Textarea
            value={plan.resources}
            onChange={(e) => onUpdate(plan.id, { resources: e.target.value })}
            className="w-full min-h-[80px] resize-none text-center"
            placeholder="교재, 도구 등"
          />
        ) : (
          <span className="text-sm text-gray-700 whitespace-pre-wrap">
            {plan.resources}
          </span>
        )}
      </td>

      {/* 예상시간 */}
      <td className="px-4 py-3 text-center">
        {isEditMode ? (
          <div className="flex justify-center">
            <TimePicker
              value={plan.expectedHours}
              onChange={(value) => onUpdate(plan.id, { expectedHours: value })}
              minuteStep={5}
              placeholder="시간 선택"
            />
          </div>
        ) : (
          <span className="text-sm text-gray-700">
            {plan.expectedHours
              ? (() => {
                const time = parseMinutesToDate(plan.expectedHours);
                return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
              })()
              : '-'}
          </span>
        )}
      </td>

      {/* 확인 */}
      <td className="px-4 py-3 text-center w-[80px]">
        {isEditMode ? (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={plan.confirmed}
              onCheckedChange={(checked) => onUpdate(plan.id, { confirmed: !!checked })}
              className="w-5 h-5"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center">
            {plan.confirmed ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <div className="w-5 h-5 border-2 border-gray-300 rounded" />
            )}
          </div>
        )}
      </td>

      {/* 액션 버튼 */}
      {isEditMode && (
        <td className="px-4 py-3 text-center w-[80px]">
          <Button
            onClick={() => onDelete(plan.id)}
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

/**
 * 학습 계획 테이블 컴포넌트
 */
export default function StudyPlanTable({
  data,
  isEditMode,
  onUpdate,
  onDelete
}: StudyPlanTableProps) {
  /**
   * 항목 삭제 처리 (useBatchDataHandler가 confirm과 toast 처리)
   */
  const handleDelete = (id: string) => {
    onDelete(id);
  };

  return (
    <div className="space-y-4 px-6 rounded-lg">
      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden lg:block overflow-hidden rounded-lg border border-border">
        <table className="w-full border-separate border-spacing-0">
          <colgroup>
            <col className="w-[12%]" />
            <col className="w-[28%]" />
            <col className="w-[28%]" />
            <col className="w-[20%]" />
            <col className="w-[10%]" />
            <col className="w-[4%]" />
            {isEditMode && <col className="w-[4%]" />}
          </colgroup>
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider rounded-tl-md">
                과목 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                학습 내용 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                도달 목표 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                활용 자원 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                예상시간 <span className="text-red-500">*</span>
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
                <td colSpan={isEditMode ? 7 : 6} className="px-4 py-8 text-center text-gray-500">
                  등록된 학습 계획이 없습니다.
                  {isEditMode && <p className="text-sm mt-2">우상단의 &apos;학습 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>}
                </td>
              </tr>
            ) : (
              data.map((plan) => (
                <PlanRow
                  key={plan.id}
                  plan={plan}
                  isEditMode={isEditMode}
                  onUpdate={onUpdate}
                  onDelete={handleDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block lg:hidden space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>등록된 학습 계획이 없습니다.</p>
            {isEditMode && (
              <p className="text-sm mt-2">우상단의 &apos;학습 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>
            )}
          </div>
        ) : (
          data.map((plan) => (
            <div key={plan.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
              {/* 과목 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  과목 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <SubjectSelect
                    value={plan.subject}
                    onChange={(value) => onUpdate(plan.id, { subject: value })}
                    className="text-sm"
                    placeholder="과목"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium">{plan.subject}</div>
                )}
              </div>

              {/* 학습 내용 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  학습 내용 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Textarea
                    value={plan.learningContent}
                    onChange={(e) => onUpdate(plan.id, { learningContent: e.target.value })}
                    className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
                    placeholder="구체적인 학습 내용"
                  />
                ) : (
                  <div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.learningContent}</div>
                )}
              </div>

              {/* 도달 목표 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  도달 목표 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Textarea
                    value={plan.targetGoal}
                    onChange={(e) => onUpdate(plan.id, { targetGoal: e.target.value })}
                    className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
                    placeholder="달성하고자 하는 목표"
                  />
                ) : (
                  <div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.targetGoal}</div>
                )}
              </div>

              {/* 활용 자원 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  활용 자원 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Textarea
                    value={plan.resources}
                    onChange={(e) => onUpdate(plan.id, { resources: e.target.value })}
                    className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
                    placeholder="교재, 도구 등"
                  />
                ) : (
                  <div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.resources}</div>
                )}
              </div>

{/* 예상시간 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  예상시간 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <TimePicker
                    value={plan.expectedHours}
                    onChange={(value) => onUpdate(plan.id, { expectedHours: value })}
                    minuteStep={5}
                    placeholder="시간 선택"
                    className="w-full"
                  />
                ) : (
                  <div className="text-sm text-gray-700">
                    {plan.expectedHours
                      ? (() => {
                        const time = parseMinutesToDate(plan.expectedHours);
                        return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
                      })()
                      : '-'}
                  </div>
                )}
              </div>

              {/* 확인 */}
              <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-md">
                <Label className="text-xs sm:text-sm font-medium text-gray-700">확인</Label>
                {isEditMode ? (
                  <Checkbox
                    checked={plan.confirmed}
                    onCheckedChange={(checked) => onUpdate(plan.id, { confirmed: !!checked })}
                    className="w-5 h-5"
                  />
                ) : (
                  plan.confirmed ? (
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
                    onClick={() => handleDelete(plan.id)}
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
    </div>
  );
}