// 시간관리 메인 페이지
import TimeManagement from '@/components/time-management/TimeManagement';

/**
 * 시간관리 페이지 컴포넌트
 * 
 * 목적:
 * - 개인 학습자의 공부 현황을 관리하는 시간관리 시스템 제공
 * - 과목별 학습 계획과 진행 상황을 체계적으로 관리
 * - 효율적인 시간 배분과 우선순위 설정 지원
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 TimeManagement 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function TimeManagementPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 그린-블루 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-100">
      {/* 시간관리 메인 컴포넌트 렌더링 */}
      <TimeManagement />
    </div>
  );
}