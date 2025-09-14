import TimeManagementDashboard from '@/components/time-management/TimeManagementDashboard';

/**
 * 시간관리 대시보드 페이지
 * 
 * URL: /time-management
 * 
 * 그냥 Next.js 에서 export default 로 선언된 함수를 바로 실행함.
 * then go to TimeManageMentDashboard
 */
export default function TimeManagementPage() {
  return <TimeManagementDashboard />;
}