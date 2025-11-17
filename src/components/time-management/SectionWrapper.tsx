'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { SectionStatus } from '@/hooks/useSectionProgress';
import {
  ArrowDown,
  CheckCircle,
  Edit,
  Eye,
  Lightbulb,
  Lock,
  Save
} from 'lucide-react';
import React, { useState, useEffect } from 'react';
import AutoSaveIndicator from './AutoSaveIndicator';

interface SectionWrapperProps {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
  section: SectionStatus;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onToggleSection?: () => void; // 헤더 클릭 시 섹션 펼침/접힘 (선택사항)
  onComplete: (data?: any) => void;
  autoSaveStatus?: {
    isSaving: boolean;
    lastSaved: Date | null;
    hasUnsavedChanges: boolean;
  };
  completionTip?: string;
  className?: string;
  isSaving?: boolean;
  isDisabled?: boolean;
  isExpanded?: boolean; // 외부에서 제어하는 펼침 상태
}

export default function SectionWrapper({
  id,
  title,
  description,
  children,
  section,
  isEditMode,
  onToggleEditMode,
  onToggleSection,
  onComplete,
  autoSaveStatus,
  completionTip,
  className = "",
  isSaving = false,
  isDisabled = false,
  isExpanded: externalIsExpanded
}: SectionWrapperProps) {
  // 외부에서 제어되는 경우와 내부 상태 분리
  const [internalIsExpanded, setInternalIsExpanded] = useState(!section.isLocked && !section.isCompleted && !isDisabled);

  // 외부에서 isExpanded가 전달되면 그것을 사용, 아니면 내부 상태 사용
  const isExpanded = externalIsExpanded !== undefined ? externalIsExpanded : internalIsExpanded;

  // 섹션 상태가 변경될 때 자동으로 접힘 처리 (내부 제어인 경우에만)
  useEffect(() => {
    if (externalIsExpanded === undefined) {
      if ((section.isCompleted || isDisabled) && internalIsExpanded) {
        // 완료되거나 비활성화된 섹션은 자동으로 접기
        setInternalIsExpanded(false);
      } else if (!section.isLocked && !section.isCompleted && !isDisabled && !internalIsExpanded) {
        // 활성화된 미완료 섹션은 자동으로 펼치기
        setInternalIsExpanded(true);
      }
    }
  }, [section.isCompleted, section.isLocked, isDisabled, externalIsExpanded]);

  const handleToggleExpand = () => {
    // 비활성화되거나 잠긴 섹션은 펼칠 수 없음
    if (!section.isLocked && !isDisabled) {
      // 외부에서 섹션 토글 함수를 제공한 경우 (SessionBasedTimeManagement)
      if (onToggleSection) {
        onToggleSection();
      }
      // 외부 제어인 경우 onToggleEditMode 호출, 내부 제어인 경우 상태 변경
      else if (externalIsExpanded !== undefined) {
        onToggleEditMode();
      } else {
        setInternalIsExpanded(!internalIsExpanded);
      }
    }
  };

  return (
    <Card
      id={`section-${id}`}
      className={`
        transition-all duration-500 ease-in-out scroll-mt-32 transform
        ${section.isLocked || isDisabled ? 'opacity-60' : ''}
        ${section.isActive && !section.isCompleted && !isDisabled ? 'ring-2 ring-primary-600 shadow-lg scale-[1.01]' : 'scale-100'}
        ${section.isCompleted ? 'border-green-500 bg-green-50/30' : ''}
        ${isExpanded ? 'shadow-xl' : 'shadow-md'}
        ${className}
      `}
    >
      <CardHeader className="cursor-pointer transition-colors duration-200 hover:bg-gray-50/50" onClick={handleToggleExpand}>
        {/* 모바일: 세로 레이아웃 / 데스크탑: 가로 레이아웃 */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-0">
          {/* 첫 번째 줄: 제목 + 화살표 + 상태 배지 */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-2xl font-bold text-gray-900 transition-colors duration-200">{title}</h2>
              <ArrowDown className={`
                h-4 w-4 md:h-5 md:w-5 text-gray-400 transition-all duration-300 ease-in-out flex-shrink-0
                ${isExpanded ? 'rotate-180 text-primary-600' : 'rotate-0'}
              `} />
            </div>

            {/* 상태 배지들 */}
            <div className="flex items-center gap-2 flex-wrap">
              {isDisabled ? (
                <Badge variant="outline" className="border-gray-400 text-gray-600 text-xs">
                  비활성화됨
                </Badge>
              ) : (
                <>
                  {section.isCompleted && (
                    <Badge className="bg-green-600 hover:bg-green-700 text-xs">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      완료됨
                    </Badge>
                  )}

                  {section.isLocked && (
                    <Badge variant="outline" className="border-gray-400 text-gray-600 text-xs">
                      <Lock className="h-3 w-3 mr-1" />
                      잠김
                    </Badge>
                  )}

                  {section.isActive && !section.isCompleted && (
                    <Badge variant="outline" className="border-primary-600 text-primary-700 text-xs">
                      진행 중
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>

          {/* 두 번째 줄 (모바일) / 오른쪽 (데스크탑): 컨트롤 버튼들 */}
          {!section.isLocked && !isDisabled && isExpanded && (
            <div className="flex items-center gap-2 md:gap-3 flex-wrap">
              {/* 자동 저장 상태 */}
              {autoSaveStatus && (
                <AutoSaveIndicator
                  isSaving={autoSaveStatus.isSaving}
                  lastSaved={autoSaveStatus.lastSaved}
                  hasUnsavedChanges={autoSaveStatus.hasUnsavedChanges}
                />
              )}

              {/* Edit/View 토글 버튼 */}
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleEditMode();
                }}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                {isEditMode ? (
                  <>
                    <Eye className="h-4 w-4" />
                    <span>보기</span>
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4" />
                    <span>편집</span>
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* 설명 */}
        <p className="text-sm md:text-base text-gray-600 mt-3">{description}</p>
      </CardHeader>

      {isExpanded && (
        <CardContent className="animate-fadeInSlide">
          {isDisabled ? (
            <div className="text-center py-16 text-gray-500">
              <Lock className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium mb-2">이 섹션은 비활성화되었습니다</h3>
              <p className="text-sm">세션 생성 시 선택한 비활성화 섹션입니다.</p>
            </div>
          ) : section.isLocked ? (
            <div className="text-center py-16 text-gray-500">
              <Lock className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium mb-2">이 섹션은 잠겨있습니다</h3>
              <p className="text-sm">이전 섹션을 완료하면 잠금이 해제됩니다.</p>
            </div>
          ) : (
            <>
              {children}

              {/* 완료 팁 */}
              {!section.isCompleted && !isDisabled && completionTip && (
                <div className="mt-6 p-4 bg-primary-50 border border-primary-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Lightbulb className="h-5 w-5 text-primary-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-sm font-medium text-primary-900 mb-1">완료 가이드</h4>
                      <p className="text-sm text-primary-800">{completionTip}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 완료 버튼 영역 */}
              {section.isActive && !section.isCompleted && !isDisabled && isEditMode && (
                <div className="mt-6 flex justify-center">
                  <Button
                    onClick={() => onComplete(section.data)}
                    disabled={isSaving}
                    className="bg-secondary-600 hover:bg-secondary-700 text-white px-8 py-2 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                        완료 처리 중...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        완료하기
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      )}
    </Card>
  );
}