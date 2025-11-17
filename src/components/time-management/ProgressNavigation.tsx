'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BookOpen, 
  Target, 
  Calendar, 
  BarChart3,
  CheckCircle,
  Lock
} from 'lucide-react';
import { SectionProgressState, SectionName } from '@/hooks/useSectionProgress';

interface ProgressNavigationProps {
  currentStep: number;
  sections: SectionProgressState;
  onSectionClick: (sectionName: SectionName) => void;
}

const STEPS = [
  { 
    id: 'timeManagement' as SectionName, 
    title: '학습 현황', 
    icon: BookOpen,
    description: '개인 학습자의 공부 현황'
  },
  { 
    id: 'projectPlanning' as SectionName, 
    title: '프로젝트 계획', 
    icon: Target,
    description: '학습 계획 및 목표 설정'
  },
  { 
    id: 'fixedSchedule' as SectionName, 
    title: '고정 시간표', 
    icon: Calendar,
    description: '고정 시간 관리 계획'
  },
  { 
    id: 'selfObservation' as SectionName, 
    title: '자기 관찰', 
    icon: BarChart3,
    description: '자기 관찰 분석'
  }
];

export default function ProgressNavigation({
  currentStep,
  sections,
  onSectionClick
}: ProgressNavigationProps) {
  return (
    <div className="sticky top-4 z-20 bg-white/95 backdrop-blur-sm border rounded-lg shadow-sm mb-8">
      <div className="p-4 md:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
          <div>
            <p className="text-xs sm:text-sm text-gray-600">
              각 섹션을 클릭하여 이동할 수 있습니다
            </p>
          </div>
          <Badge variant={currentStep === 5 ? "default" : "outline"} className="text-xs sm:text-sm">
            {currentStep === 5 ? '모든 단계 완료' : `${currentStep}/4 진행 중`}
          </Badge>
        </div>

        <div className="mt-6">
          {/* 모바일: 세로 레이아웃 / 데스크탑: 가로 레이아웃 */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-0 md:gap-0">
            {STEPS.map((step, index) => {
              const section = sections[step.id];
              const isActive = section.isActive;
              const isCompleted = section.isCompleted;
              const isLocked = section.isLocked;

              return (
                <React.Fragment key={step.id}>
                  {/* 섹션 아이템 */}
                  <div className="w-full md:flex-1">
                    {/* 모바일: 가로 레이아웃 / 데스크탑: 세로 레이아웃 */}
                    <div className="flex md:flex-col items-center gap-3 md:gap-0 w-full">
                      <Button
                        onClick={() => !isLocked && onSectionClick(step.id)}
                        variant="ghost"
                        size="sm"
                        disabled={isLocked}
                        className={`
                          w-14 h-14 md:w-12 md:h-12 rounded-full border-2 p-0 md:mb-2 transition-all duration-200 flex-shrink-0
                          ${isCompleted
                            ? 'bg-green-600 border-green-600 text-white hover:bg-green-700'
                            : isActive
                              ? 'bg-primary-600 border-primary-600 text-white hover:bg-primary-700'
                              : isLocked
                                ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                                : 'border-gray-300 text-gray-500 hover:border-gray-400 hover:text-gray-600'
                          }
                        `}
                      >
                        {isCompleted ? (
                          <CheckCircle className="h-6 w-6 md:h-5 md:w-5" />
                        ) : isLocked ? (
                          <Lock className="h-5 w-5 md:h-4 md:w-4" />
                        ) : (
                          <step.icon className="h-6 w-6 md:h-5 md:w-5" />
                        )}
                      </Button>

                      <div className="text-left md:text-center flex-1 md:flex-none">
                        <div className={`text-sm font-medium mb-0.5 md:mb-1 ${
                          isCompleted ? 'text-green-600' :
                          isActive ? 'text-primary-600' :
                          isLocked ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {step.title}
                        </div>
                        <div className="text-xs text-gray-500 md:max-w-[120px] leading-tight">
                          {step.description}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 연결선 - 모바일: 세로 / 데스크탑: 가로 */}
                  {index < STEPS.length - 1 && (
                    <>
                      {/* 모바일: 세로 연결선 */}
                      <div className="md:hidden w-0.5 h-6 ml-7 my-2">
                        <div className={`w-full h-full transition-colors duration-200 ${
                          isCompleted ? 'bg-green-600' : 'bg-gray-300'
                        }`} />
                      </div>

                      {/* 데스크탑: 가로 연결선 */}
                      <div className="hidden md:block flex-1 px-4">
                        <div className={`h-0.5 transition-colors duration-200 ${
                          isCompleted ? 'bg-green-600' : 'bg-gray-300'
                        }`} />
                      </div>
                    </>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 현재 활성 섹션 정보 */}
        <div className="mt-6 p-3 md:p-4 bg-primary-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-primary-600 rounded-full animate-pulse flex-shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-primary-900">
              현재: {STEPS.find(step => sections[step.id].isActive && !sections[step.id].isCompleted)?.title || '모든 단계 완료'}
            </span>
          </div>
          {currentStep < 5 && (
            <p className="text-xs text-primary-700 mt-1">
              {STEPS.find(step => sections[step.id].isActive && !sections[step.id].isCompleted)?.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}