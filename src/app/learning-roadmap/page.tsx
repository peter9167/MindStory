// 학습 로드맵 메인 페이지
import { LearningRoadmap } from '@/components/self-observation';

/**
 * 학습 로드맵 페이지 컴포넌트
 * 
 * 목적:
 * - 학습자의 공부 가능 기간과 과목별 학습 계획 수립
 * - 시간대별 학습 스케줄과 구체적 학습 내용 관리
 * - 체계적인 학습 로드맵 작성 및 관리
 * 
 * 구조:
 * - 단순한 래퍼(wrapper) 페이지로 실제 기능은 LearningRoadmap 컴포넌트에서 구현
 * - 전체 페이지 배경에 그라데이션을 적용하여 시각적 통일성 제공
 */
export default function LearningRoadmapPage() {
  return (
    // 전체 페이지 컨테이너 - 최소 화면 높이와 블루-그린 그라데이션 배경
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-100">
      {/* 학습 로드맵 메인 컴포넌트 렌더링 */}
      <LearningRoadmap />
    </div>
  );
}