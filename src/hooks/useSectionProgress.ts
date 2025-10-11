'use client';

import { useState, useEffect, useCallback } from 'react';

export interface SectionStatus {
  isCompleted: boolean;
  isActive: boolean;
  isLocked: boolean;
  data?: any;
}

export interface SectionProgressState {
  timeManagement: SectionStatus;
  projectPlanning: SectionStatus;
  fixedSchedule: SectionStatus;
  monthlyPlanning: SectionStatus;
}

export type SectionName = keyof SectionProgressState;

interface UseSectionProgressReturn {
  sections: SectionProgressState;
  currentStep: number;
  completeSection: (sectionName: SectionName, data?: any) => void;
  activateSection: (sectionName: SectionName) => void;
  scrollToSection: (sectionName: SectionName) => void;
  isAllCompleted: boolean;
}

export function useSectionProgress(): UseSectionProgressReturn {
  const [sections, setSections] = useState<SectionProgressState>({
    timeManagement: { isCompleted: false, isActive: true, isLocked: false },
    projectPlanning: { isCompleted: false, isActive: false, isLocked: true },
    fixedSchedule: { isCompleted: false, isActive: false, isLocked: true },
    monthlyPlanning: { isCompleted: false, isActive: false, isLocked: true }
  });

  const [currentStep, setCurrentStep] = useState(1);

  // 스무스 스크롤 함수
  const scrollToSection = useCallback((sectionName: SectionName) => {
    const element = document.getElementById(`section-${sectionName}`);
    if (element) {
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start',
        inline: 'nearest'
      });
    }
  }, []);

  // 섹션 완료 처리
  const completeSection = useCallback((sectionName: SectionName, data?: any) => {
    setSections(prev => {
      const newSections = { ...prev };
      
      // 현재 섹션 완료 처리
      newSections[sectionName] = {
        ...prev[sectionName],
        isCompleted: true,
        isActive: false,  // 완료된 섹션은 비활성화
        data
      };

      // 다음 섹션 활성화
      const sectionOrder: SectionName[] = ['timeManagement', 'projectPlanning', 'fixedSchedule', 'monthlyPlanning'];
      const currentIndex = sectionOrder.indexOf(sectionName);
      
      if (currentIndex >= 0 && currentIndex < sectionOrder.length - 1) {
        const nextSection = sectionOrder[currentIndex + 1];
        if (nextSection) {
          newSections[nextSection] = {
            ...prev[nextSection],
            isActive: true,
            isLocked: false
          };

          // 다음 섹션으로 자동 스크롤 (지연 후)
          setTimeout(() => {
            scrollToSection(nextSection);
          }, 500);
        }
      }

      return newSections;
    });
  }, [scrollToSection]);

  // 섹션 활성화 (수동)
  const activateSection = useCallback((sectionName: SectionName) => {
    setSections(prev => ({
      ...prev,
      [sectionName]: {
        ...prev[sectionName],
        isActive: true
      }
    }));
  }, []);

  // 현재 단계 계산
  useEffect(() => {
    let step = 1;
    if (sections.timeManagement.isCompleted) step = 2;
    if (sections.projectPlanning.isCompleted) step = 3;
    if (sections.fixedSchedule.isCompleted) step = 4;
    if (sections.monthlyPlanning.isCompleted) step = 5;
    
    setCurrentStep(step);
  }, [sections]);

  // 로컬 스토리지에 진행 상태 저장
  useEffect(() => {
    localStorage.setItem('time-management-progress', JSON.stringify(sections));
  }, [sections]);

  // 초기 로드 시 진행 상태 복원
  useEffect(() => {
    const savedProgress = localStorage.getItem('time-management-progress');
    if (savedProgress) {
      try {
        const parsedProgress = JSON.parse(savedProgress);
        setSections(parsedProgress);
      } catch (error) {
        console.error('진행 상태 로드 실패:', error);
      }
    }
  }, []);

  const isAllCompleted = Object.values(sections).every(section => section.isCompleted);

  return {
    sections,
    currentStep,
    completeSection,
    activateSection,
    scrollToSection,
    isAllCompleted
  };
}