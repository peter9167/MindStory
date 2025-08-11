// 프로젝트 계획 메인 페이지
import ProjectPlanning from '@/components/project-planning/ProjectPlanning';

/**
 * 프로젝트 계획 페이지 컴포넌트
 * 
 * 목적:
 * - 개인 학습자의 프로젝트 계획을 체계적으로 수립
 * - 학습 목표와 전략을 구체화하고 계획 수립
 * - 시간관리 다음 단계로서 더 상세한 계획 수립 지원
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 ProjectPlanning 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function ProjectPlanningPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 퍼플-핑크 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      {/* 프로젝트 계획 메인 컴포넌트 렌더링 */}
      <ProjectPlanning />
    </div>
  );
}