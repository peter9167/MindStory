// 월간 계획 세우기 메인 페이지
import { Suspense } from 'react';
import { MonthlyPlanning } from '@/components/self-observation';

/**
 * 월간 계획 세우기 페이지 컴포넌트
 *
 * 목적:
 * - 월간 학습 계획 수립 및 관리
 * - 주간별 계획 세분화 및 체계적 관리
 * - 월별 목표 설정 및 진도 추적
 *
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 MonthlyPlanning 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function MonthlyPlanningPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 퍼플-핑크 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      {/* 월간 계획 세우기 메인 컴포넌트 렌더링 */}
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen">로딩 중...</div>}>
        <MonthlyPlanning />
      </Suspense>
    </div>
  );
}