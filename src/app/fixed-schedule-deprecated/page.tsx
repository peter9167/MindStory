// 고정 시간 관리 메인 페이지
import { FixedScheduleManager } from '@/components/schedule';

/**
 * 고정 시간 관리 페이지 컴포넌트
 * 
 * 목적:
 * - 개인 학습자의 주간 고정 시간을 체계적으로 관리
 * - 시간표 형태의 직관적인 인터페이스 제공
 * - 반복적인 일정과 활동을 효율적으로 계획
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 FixedScheduleManager 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function FixedSchedulePage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 퍼플-핑크 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      {/* 고정 시간 관리 메인 컴포넌트 렌더링 */}
      <FixedScheduleManager />
    </div>
  );
}