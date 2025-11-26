'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { SubjectSelect } from '@/components/ui/subject-select';
import { TimePicker } from '@/components/ui/time-picker';
import { parseMinutesToDate } from '@/lib/time-utils';
import { CheckCircle, Trash2 } from 'lucide-react';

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
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      {/* 과목 */}
      <td className="px-2 py-3 text-center w-[100px] bg-white">
        {isEditMode ? (
          <SubjectSelect
            value={plan.subject}
            onChange={(value) => onUpdate(plan.id, { subject: value })}
            className="w-full text-center text-[11px] min-[1325px]:text-sm"
            placeholder="과목"
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800 break-all">
            {plan.subject}
          </span>
        )}
      </td>

      {/* 학습 내용 */}
      <td className="px-4 py-3 text-center bg-white">
        {isEditMode ? (
          <DebouncedInput
            value={plan.learningContent}
            onChange={(value) => onUpdate(plan.id, { learningContent: value })}
            className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm focus-visible:ring-0"
            placeholder="구체적인 학습 내용"
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800 break-all">
            {plan.learningContent}
          </span>
        )}
      </td>

      {/* 도달 목표 */}
      <td className="px-4 py-3 text-center bg-white">
        {isEditMode ? (
          <DebouncedInput
            value={plan.targetGoal}
            onChange={(value) => onUpdate(plan.id, { targetGoal: value })}
            className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm focus-visible:ring-0"
            placeholder="달성하고자 하는 목표"
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800 break-all">
            {plan.targetGoal}
          </span>
        )}
      </td>

      {/* 활용 자원 */}
      <td className="px-4 py-3 text-center bg-white">
        {isEditMode ? (
          <DebouncedInput
            value={plan.resources}
            onChange={(value) => onUpdate(plan.id, { resources: value })}
            className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm focus-visible:ring-0"
            placeholder="교재, 도구 등"
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800 break-all">
            {plan.resources}
          </span>
        )}
      </td>

      {/* 예상시간 */}
      <td className="px-4 py-3 text-center bg-white">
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
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800">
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
      <td className="px-4 py-3 text-center w-[80px] bg-white">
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

      {/* 작업 버튼 */}
      {isEditMode && (
        <td className="px-4 py-3 text-center w-[80px] bg-white">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
              onDelete(plan.id);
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
    if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
    onDelete(id);
  };

  return (
    <div className="space-y-4 px-6 rounded-lg">
      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden lg:block overflow-hidden rounded-lg border border-gray-300">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#3d7a5e] border-b border-gray-300">
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300 rounded-tl-md">
                과목 <span className="text-yellow-400">*</span>
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300">
                학습 내용 <span className="text-yellow-400">*</span>
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300">
                도달 목표 <span className="text-yellow-400">*</span>
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300">
                활용 자원 <span className="text-yellow-400">*</span>
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300 w-[120px]">
                예상시간 <span className="text-yellow-400">*</span>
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
      <div className="block lg:hidden max-h-[500px] overflow-y-auto space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>등록된 학습 계획이 없습니다.</p>
            {isEditMode && (
              <p className="text-sm mt-2">우상단의 &apos;학습 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>
            )}
          </div>
        ) : (
          data.map((plan) => (
            <div key={plan.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
              {/* 과목 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  과목 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <SubjectSelect
                    value={plan.subject}
                    onChange={(value) => onUpdate(plan.id, { subject: value })}
                    className="w-full text-sm text-left justify-start"
                    placeholder="과목"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium break-all">{plan.subject}</div>
                )}
              </div>

              {/* 학습 내용 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  학습 내용 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <DebouncedInput
                    value={plan.learningContent}
                    onChange={(value) => onUpdate(plan.id, { learningContent: value })}
                    className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                    placeholder="구체적인 학습 내용"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium break-all">{plan.learningContent}</div>
                )}
              </div>

              {/* 도달 목표 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  도달 목표 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <DebouncedInput
                    value={plan.targetGoal}
                    onChange={(value) => onUpdate(plan.id, { targetGoal: value })}
                    className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                    placeholder="달성하고자 하는 목표"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium break-all">{plan.targetGoal}</div>
                )}
              </div>

              {/* 활용 자원 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  활용 자원 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <DebouncedInput
                    value={plan.resources}
                    onChange={(value) => onUpdate(plan.id, { resources: value })}
                    className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                    placeholder="교재, 도구 등"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium break-all">{plan.resources}</div>
                )}
              </div>

              {/* 예상시간 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  예상시간 <span className="text-yellow-400">*</span>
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
                  <div className="text-sm text-gray-900 font-medium">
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
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">확인</Label>
                <div className="flex items-center justify-start">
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
              </div>

              {/* 삭제 버튼 (편집 모드에서만 표시) */}
              {isEditMode && (
                <div className="pt-1.5 sm:pt-2 border-t border-gray-300">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(plan.id)}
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
    </div>
  );
}