// 자기역량강화 - 자기유형 탐구 Ⅰ 메인 페이지
import SelfTypeExploration from '@/components/self-improvement/SelfTypeExploration';

/**
 * 자기유형 탐구 페이지 컴포넌트
 * 
 * 목적:
 * - 자기역량강화 카테고리의 메인 페이지 역할
 * - 사용자의 다양한 유형(진로성격, 학습유형, 역량유형, 일반성격)을 탐구하는 활동 제공
 * - Next.js App Router 구조를 따른 페이지 컴포넌트
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 SelfTypeExploration 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function SelfImprovementPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 블루-인디고 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* 자기유형 탐구 메인 컴포넌트 렌더링 */}
      <SelfTypeExploration />
    </div>
  );
}