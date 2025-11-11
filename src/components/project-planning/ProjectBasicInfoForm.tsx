'use client';

import { DebouncedInput } from '@/components/ui/debounced-input';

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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      {/* 프로젝트명 */}
      <div className="space-y-2 sm:space-y-3">
        <h4 className="text-sm sm:text-base font-medium text-gray-800">
          프로젝트명 <span className="text-red-500">*</span>
        </h4>
        {isEditMode ? (
          <DebouncedInput
            placeholder="예: 수학 실력 향상 프로젝트"
            value={basicInfo.projectName || ''}
            onChange={(value) => onUpdate(basicInfo.id, { projectName: value })}
            className="placeholder:text-gray-500 focus-visible:ring-0"
          />
        ) : (
          <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-800">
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
          <DebouncedInput
            placeholder="목표 달성을 위한 구체적인 전략과 접근 방법을 작성하세요..."
            value={basicInfo.strategy || ''}
            onChange={(value) => onUpdate(basicInfo.id, { strategy: value })}
            className="placeholder:text-gray-500 focus-visible:ring-0"
          />
        ) : (
          <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-800">
            {basicInfo.strategy || '입력되지 않았습니다.'}
          </div>
        )}
      </div>
    </div>
  );
}