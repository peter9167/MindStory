'use client';

import { CheckCircle, Clock, AlertCircle, Save } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SaveStatusIndicatorProps {
  isAutoSaving: boolean;
  hasPendingChanges: boolean;
  lastSaveTime?: Date;
  pendingChanges: Record<string, any>;
  autoSaveCountdown?: number;
  className?: string;
}

/**
 * 🎯 저장 상태를 시각화하는 글로벌 인디케이터
 * 
 * 상태별 표시:
 * - 🟢 저장 완료: 모든 변경사항이 저장됨
 * - 🔵 저장 중: 자동저장 진행중
 * - 🟡 저장 대기: 변경사항 있음, 곧 저장될 예정
 */
export default function SaveStatusIndicator({
  isAutoSaving,
  hasPendingChanges,
  lastSaveTime,
  pendingChanges,
  autoSaveCountdown,
  className
}: SaveStatusIndicatorProps) {
  
  // 📊 변경된 섹션들 추출
  const changedSections = Object.keys(pendingChanges);
  const sectionNames = {
    studySubjects: '학습현황',
    projectPlanning: '프로젝트계획', 
    weeklySchedules: '고정일정',
    selfObservation: '자기관찰',
    strategicSubjects: '전략과목',
    learningRoadmap: '학습로드맵',
    monthlyPlans: '월간계획'
  };

  // 🎨 상태별 스타일 및 메시지
  const getStatusInfo = () => {
    if (isAutoSaving) {
      return {
        icon: <Save className="h-4 w-4 animate-pulse" />,
        color: 'bg-primary-50 border-primary-200 text-primary-700',
        dotColor: 'bg-primary-500',
        message: '저장 중...',
        detail: `${changedSections.length}개 섹션 저장 중`
      };
    }
    
    if (hasPendingChanges) {
      return {
        icon: <Clock className="h-4 w-4" />,
        color: 'bg-yellow-50 border-yellow-200 text-yellow-700', 
        dotColor: 'bg-yellow-500',
        message: autoSaveCountdown ? `${autoSaveCountdown}초 후 저장` : '저장 대기',
        detail: changedSections.map(key => sectionNames[key] || key).join(', ')
      };
    }

    return {
      icon: <CheckCircle className="h-4 w-4" />,
      color: 'bg-green-50 border-green-200 text-green-700',
      dotColor: 'bg-green-500', 
      message: '저장 완료',
      detail: lastSaveTime ? `${formatTime(lastSaveTime)}에 저장됨` : '모든 변경사항 저장됨'
    };
  };

  const status = getStatusInfo();
  
  return (
    <div className={cn(
      "flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium transition-all",
      status.color,
      className
    )}>
      {/* 🔴 상태 표시점 */}
      <div className={cn("h-2 w-2 rounded-full", status.dotColor)} />
      
      {/* 📱 아이콘 */}
      {status.icon}
      
      {/* 💬 메인 메시지 */}
      <span>{status.message}</span>
      
      {/* 📋 상세 정보 */}
      {status.detail && (
        <span className="text-xs opacity-75">
          {status.detail}
        </span>
      )}
    </div>
  );
}

/**
 * 🕐 시간 포매팅 유틸리티
 */
function formatTime(date: Date): string {
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diff < 60) return '방금 전';
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  
  return date.toLocaleString('ko-KR', {
    month: 'short',
    day: 'numeric', 
    hour: '2-digit',
    minute: '2-digit'
  });
}