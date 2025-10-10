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
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">
              각 섹션을 클릭하여 이동할 수 있습니다
            </p>
          </div>
          <Badge variant={currentStep === 5 ? "default" : "outline"} className="text-sm">
            {currentStep === 5 ? '모든 단계 완료' : `${currentStep}/4 진행 중`}
          </Badge>
        </div>
        
        <div className="mt-6">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const section = sections[step.id];
              const stepNumber = index + 1;
              const isActive = section.isActive;
              const isCompleted = section.isCompleted;
              const isLocked = section.isLocked;
              
              return (
                <div key={step.id} className="flex items-center flex-1">
                  {/* 단계 아이콘 및 정보 */}
                  <div className="flex flex-col items-center">
                    <Button
                      onClick={() => !isLocked && onSectionClick(step.id)}
                      variant="ghost"
                      size="sm"
                      disabled={isLocked}
                      className={`
                        w-12 h-12 rounded-full border-2 p-0 mb-2 transition-all duration-200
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
                        <CheckCircle className="h-5 w-5" />
                      ) : isLocked ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <step.icon className="h-5 w-5" />
                      )}
                    </Button>
                    
                    <div className="text-center">
                      <div className={`text-sm font-medium mb-1 ${
                        isCompleted ? 'text-green-600' :
                        isActive ? 'text-primary-600' :
                        isLocked ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {step.title}
                      </div>
                      <div className="text-xs text-gray-500 max-w-[120px] leading-tight">
                        {step.description}
                      </div>
                    </div>
                  </div>
                  
                  {/* 연결선 */}
                  {index < STEPS.length - 1 && (
                    <div className="flex-1 px-4">
                      <div className={`h-0.5 transition-colors duration-200 ${
                        isCompleted ? 'bg-green-600' : 'bg-gray-300'
                      }`} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 현재 활성 섹션 정보 */}
        <div className="mt-6 p-4 bg-primary-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-primary-600 rounded-full animate-pulse" />
            <span className="text-sm font-medium text-primary-900">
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