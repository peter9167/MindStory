import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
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
 * 인증된 사용자이며 프로필이 완료된 사용자만 접근 가능
 *
 * 기능:
 * - 특정 세션의 시간관리 진행 상황을 표시
 * - 섹션별 완료 상태 추적
 * - 새로고침 시에도 현재 진행 위치 유지
 */
export default async function TimeManagementSessionPage({ params }: TimeManagementSessionPageProps) {
  // 쿠키에서 토큰 추출
  const cookieStore = await cookies();
  const token = cookieStore.get('access_token')?.value;

  // 토큰이 없으면 로그인 페이지로 리다이렉트
  if (!token) {
    redirect('/login');
  }

  // JWT 토큰 검증
  const payload = verifyToken(token);
  if (!payload || payload.type !== 'access') {
    redirect('/login');
  }

  // 사용자 정보 조회
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      profileCompleted: true
    }
  });

  // 사용자가 없으면 로그인 페이지로 리다이렉트
  if (!user) {
    redirect('/login');
  }

  // 프로필이 완료되지 않았으면 추가 정보 입력 페이지로 리다이렉트
  if (!user.profileCompleted) {
    redirect('/signup/complete');
  }

  const { sessionId } = await params;
  return <SessionBasedTimeManagement sessionId={sessionId} />;
}