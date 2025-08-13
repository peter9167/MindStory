// 전략과목 선정 메인 페이지
import { StrategicSubjectSelection } from '@/components/self-observation';

/**
 * 전략과목 선정 페이지 컴포넌트
 * 
 * 목적:
 * - 학생이 집중해야 할 전략과목을 선정하고 계획 수립
 * - 현재 내신 성적 분석과 전략과목별 우선순위 결정
 * - 예상 시험 범위 및 활용 자료 계획 수립
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 StrategicSubjectSelection 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function StrategicSubjectSelectionPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 퍼플-핑크 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      {/* 전략과목 선정 메인 컴포넌트 렌더링 */}
      <StrategicSubjectSelection />
    </div>
  );
}