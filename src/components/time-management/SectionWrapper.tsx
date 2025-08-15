'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Edit, 
  Eye, 
  CheckCircle, 
  Lock, 
  ArrowDown,
  Lightbulb
} from 'lucide-react';
import AutoSaveIndicator from './AutoSaveIndicator';
import { SectionStatus } from '@/hooks/useSectionProgress';

interface SectionWrapperProps {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
  section: SectionStatus;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onComplete: (data?: any) => void;
  autoSaveStatus?: {
    isSaving: boolean;
    lastSaved: Date | null;
    hasUnsavedChanges: boolean;
  };
  completionTip?: string;
  className?: string;
}

export default function SectionWrapper({
  id,
  title,
  description,
  children,
  section,
  isEditMode,
  onToggleEditMode,
  onComplete,
  autoSaveStatus,
  completionTip,
  className = ""
}: SectionWrapperProps) {
  // 완료된 섹션은 기본적으로 접혀있고, 활성/미완료 섹션은 펼쳐져 있음
  const [isExpanded, setIsExpanded] = useState(!section.isLocked && !section.isCompleted);

  const handleToggleExpand = () => {
    if (!section.isLocked) {
      setIsExpanded(!isExpanded);
    }
  };

  return (
    <Card 
      id={`section-${id}`}
      className={`
        transition-all duration-300 scroll-mt-32
        ${section.isLocked ? 'opacity-60' : ''}
        ${section.isActive && !section.isCompleted ? 'ring-2 ring-blue-500 shadow-lg' : ''}
        ${section.isCompleted ? 'border-green-500 bg-green-50/30' : ''}
        ${className}
      `}
    >
      <CardHeader className="cursor-pointer" onClick={handleToggleExpand}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
              <ArrowDown className={`
                h-5 w-5 text-gray-400 transition-transform duration-200
                ${isExpanded ? 'rotate-180' : ''}
              `} />
            </div>
            
            {/* 상태 배지들 */}
            <div className="flex items-center space-x-2">
              {section.isCompleted && (
                <Badge className="bg-green-600 hover:bg-green-700">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  완료됨
                </Badge>
              )}
              
              {section.isLocked && (
                <Badge variant="outline" className="border-gray-400 text-gray-600">
                  <Lock className="h-3 w-3 mr-1" />
                  잠김
                </Badge>
              )}
              
              {section.isActive && !section.isCompleted && (
                <Badge variant="outline" className="border-blue-500 text-blue-700">
                  진행 중
                </Badge>
              )}
            </div>
          </div>

          {/* 오른쪽 컨트롤들 */}
          {!section.isLocked && isExpanded && (
            <div className="flex items-center space-x-3">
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
                className="flex items-center space-x-2"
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
        <p className="text-gray-600 mt-2">{description}</p>
      </CardHeader>

      {isExpanded && (
        <CardContent>
          {section.isLocked ? (
            <div className="text-center py-16 text-gray-500">
              <Lock className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium mb-2">이 섹션은 잠겨있습니다</h3>
              <p className="text-sm">이전 섹션을 완료하면 잠금이 해제됩니다.</p>
            </div>
          ) : (
            <>
              {children}
              
              {/* 완료 팁 */}
              {!section.isCompleted && completionTip && (
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Lightbulb className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-sm font-medium text-blue-900 mb-1">완료 가이드</h4>
                      <p className="text-sm text-blue-800">{completionTip}</p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* 완료 버튼 */}
              {!section.isCompleted && section.isActive && (
                <div className="mt-6 flex justify-center">
                  <Button 
                    onClick={() => onComplete(section.data)}
                    className="bg-green-600 hover:bg-green-700 text-white px-8 py-2"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    이 섹션 완료하기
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