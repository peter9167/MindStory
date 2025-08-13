// 자기 관찰 분석 활동 메인 페이지
import { SelfObservationManager } from '@/components/self-observation';

/**
 * 자기 관찰 분석 활동 페이지 컴포넌트
 * 
 * 목적:
 * - 개인 학습자의 일상 활동을 체계적으로 관찰하고 분석
 * - 시간별, 장소별, 활동별 분석을 통한 자기 이해 증진
 * - 개선점 도출을 위한 체계적인 관찰 도구 제공
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 SelfObservationManager 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function SelfObservationPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 퍼플-핑크 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      {/* 자기 관찰 분석 활동 메인 컴포넌트 렌더링 */}
      <SelfObservationManager />
    </div>
  );
}