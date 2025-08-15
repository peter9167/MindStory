import TimeManagementDashboard from '@/components/time-management/TimeManagementDashboard';

/**
 * 시간관리 대시보드 페이지
 * 
 * URL: /time-management
 * 
 * 기능:
 * - 사용자의 모든 시간관리 세션 목록 표시
 * - 새로운 세션 생성
 * - 기존 세션 선택하여 계속하기
 * - 완료된 세션과 진행 중인 세션 구분 표시
 */
export default function TimeManagementPage() {
  return <TimeManagementDashboard />;
}