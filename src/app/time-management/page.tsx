import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import TimeManagementDashboard from '@/components/time-management/TimeManagementDashboard';

/**
 * 시간관리 대시보드 페이지
 *
 * URL: /time-management
 *
 * 인증된 사용자이며 프로필이 완료된 사용자만 접근 가능
 */
export default async function TimeManagementPage() {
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

  // 시간관리 역량 진단 완료 여부 확인
  const timeManagementAssessment = await prisma.timeManagementAssessment.findUnique({
    where: { userId: payload.userId }
  });

  if (!timeManagementAssessment) {
    redirect('/time-management/assessment');
  }

  // 인지학습유형 검사 완료 여부 확인
  const cognitiveLearningAssessment = await prisma.cognitiveLearningAssessment.findUnique({
    where: { userId: payload.userId }
  });

  if (!cognitiveLearningAssessment) {
    redirect('/cognitive-learning/assessment');
  }

  return <TimeManagementDashboard />;
}