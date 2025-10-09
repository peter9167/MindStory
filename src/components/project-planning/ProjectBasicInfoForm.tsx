'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface ProjectBasicInfo {
  id: string;
  projectName: string;
  strategy: string;
}

interface ProjectBasicInfoFormProps {
  data: ProjectBasicInfo[];
  isEditMode: boolean;
  onUpdate: (id: string, updates: Partial<ProjectBasicInfo>) => void;
}

export default function ProjectBasicInfoForm({
  data,
  isEditMode,
  onUpdate
}: ProjectBasicInfoFormProps) {
  const basicInfo = data[0] || { id: 'basic-1', projectName: '', strategy: '' };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 프로젝트명 */}
      <div className="space-y-2 sm:space-y-3">
        <h4 className="text-sm sm:text-base font-medium text-gray-800">
          프로젝트명 <span className="text-red-500">*</span>
        </h4>
        {isEditMode ? (
          <Input
            placeholder="예: 수학 실력 향상 프로젝트"
            value={basicInfo.projectName || ''}
            onChange={(e) => onUpdate(basicInfo.id, { projectName: e.target.value })}
            className={cn(
              !basicInfo.projectName?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
            )}
          />
        ) : (
          <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
            {basicInfo.projectName || '입력되지 않았습니다.'}
          </div>
        )}
      </div>

      {/* 이번 계획의 전략 */}
      <div className="space-y-2 sm:space-y-3">
        <h4 className="text-sm sm:text-base font-medium text-gray-800">
          이번 계획의 전략 <span className="text-red-500">*</span>
        </h4>
        {isEditMode ? (
          <Textarea
            placeholder="목표 달성을 위한 구체적인 전략과 접근 방법을 작성하세요..."
            value={basicInfo.strategy || ''}
            onChange={(e) => onUpdate(basicInfo.id, { strategy: e.target.value })}
            className={cn(
              "min-h-[100px] resize-none",
              !basicInfo.strategy?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
            )}
          />
        ) : (
          <div className="min-h-[100px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
            {basicInfo.strategy || '입력되지 않았습니다.'}
          </div>
        )}
      </div>
    </div>
  );
}