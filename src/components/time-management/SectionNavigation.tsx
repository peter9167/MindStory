'use client';

import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CheckCircle, Lock } from 'lucide-react';

interface SectionStatus {
  isCompleted: boolean;
  isActive: boolean;
  isLocked: boolean;
  data?: any;
}

interface SessionProgressState {
  timeManagement: SectionStatus;
  projectPlanning: SectionStatus;
  fixedSchedule: SectionStatus;
  selfObservation: SectionStatus;
  strategicSubjects: SectionStatus;
  learningRoadmap: SectionStatus;
  monthlyPlanning: SectionStatus;
}

interface SectionNavigationProps {
  currentSectionId: keyof SessionProgressState;
  sections: SessionProgressState;
  sectionOrder: (keyof SessionProgressState)[];
  onNavigate: (sectionId: keyof SessionProgressState) => void;
  disabledSections?: string[];
}

const SECTION_TITLES: Record<keyof SessionProgressState, string> = {
  timeManagement: '학습 현황',
  projectPlanning: '프로젝트 계획',
  fixedSchedule: '고정 시간표',
  selfObservation: '자기 관찰',
  strategicSubjects: '전략과목 선정',
  learningRoadmap: '학습 로드맵',
  monthlyPlanning: '월간 계획'
};

export function SectionNavigation({
  currentSectionId,
  sections,
  sectionOrder,
  onNavigate,
  disabledSections = []
}: SectionNavigationProps) {
  // 활성화된 섹션만 필터링
  const activeSectionOrder = sectionOrder.filter(
    id => !disabledSections.includes(id)
  );

  const currentIndex = activeSectionOrder.indexOf(currentSectionId);
  const previousSection = currentIndex > 0 ? activeSectionOrder[currentIndex - 1] : null;
  const nextSection = currentIndex < activeSectionOrder.length - 1 ? activeSectionOrder[currentIndex + 1] : null;

  // 완료된 섹션 수 계산
  const completedCount = activeSectionOrder.filter(
    id => sections[id].isCompleted
  ).length;
  const totalCount = activeSectionOrder.length;

  // 현재 섹션 번호 (1-based)
  const currentNumber = currentIndex + 1;

  return (
    <div className="sticky top-4 z-50 mb-6 flex justify-center">
      <div className="bg-gradient-to-r from-primary-50 via-white to-primary-50 border-2 border-primary-600 shadow-2xl rounded-3xl px-6 py-3 max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          {/* 이전 섹션 버튼 */}
          {previousSection ? (
            <Button
              variant="outline"
              onClick={() => onNavigate(previousSection)}
              className="group flex items-center gap-1.5 border-2 border-primary-600 text-primary-700 hover:bg-primary-600 hover:text-white transition-all duration-300 shadow-md hover:shadow-lg px-3 py-1.5 rounded-full h-9"
            >
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              {sections[previousSection].isCompleted && (
                <CheckCircle className="h-3.5 w-3.5 text-green-600 group-hover:text-green-200" />
              )}
            </Button>
          ) : (
            <div className="w-9" />
          )}

          {/* 현재 섹션 정보 */}
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-full shadow-lg border-2 border-primary-300">
            <div className="w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-xs">
              {currentNumber}
            </div>
            <h2 className="text-sm font-bold text-gray-900">
              {SECTION_TITLES[currentSectionId]}
            </h2>
            {sections[currentSectionId].isCompleted && (
              <CheckCircle className="h-4 w-4 text-green-600" />
            )}
            {sections[currentSectionId].isLocked && (
              <Lock className="h-4 w-4 text-gray-400" />
            )}
            <div className="flex items-center gap-2 ml-2 pl-2 border-l border-gray-300">
              <div className="h-1.5 bg-gray-200 rounded-full w-20 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all duration-500"
                  style={{ width: `${(completedCount / totalCount) * 100}%` }}
                />
              </div>
              <p className="text-xs font-semibold text-gray-600">
                {completedCount}/{totalCount}
              </p>
            </div>
          </div>

          {/* 다음 섹션 버튼 */}
          {nextSection ? (
            <Button
              variant="outline"
              onClick={() => onNavigate(nextSection)}
              disabled={sections[nextSection].isLocked}
              className="group flex items-center gap-1.5 border-2 border-primary-600 text-primary-700 hover:bg-primary-600 hover:text-white transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-primary-700 px-3 py-1.5 rounded-full h-9"
            >
              {sections[nextSection].isLocked && (
                <Lock className="h-3.5 w-3.5" />
              )}
              {sections[nextSection].isCompleted && (
                <CheckCircle className="h-3.5 w-3.5 text-green-600 group-hover:text-green-200" />
              )}
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          ) : (
            <div className="w-9" />
          )}
        </div>
      </div>
    </div>
  );
}
