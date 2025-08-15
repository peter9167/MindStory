import SessionBasedTimeManagement from '@/components/time-management/SessionBasedTimeManagement';

interface TimeManagementSessionPageProps {
  params: {
    sessionId: string;
  };
}

/**
 * 세션 기반 시간관리 페이지
 * 
 * URL: /time-management/{sessionId}
 * 
 * 기능:
 * - 특정 세션의 시간관리 진행 상황을 표시
 * - 섹션별 완료 상태 추적
 * - 새로고침 시에도 현재 진행 위치 유지
 */
export default async function TimeManagementSessionPage({ params }: TimeManagementSessionPageProps) {
  const { sessionId } = await params;
  return <SessionBasedTimeManagement sessionId={sessionId} />;
}