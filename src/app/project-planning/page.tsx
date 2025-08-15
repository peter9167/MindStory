'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * 개별 프로젝트 계획 페이지 → 통합 시간관리로 리다이렉트
 */
export default function ProjectPlanningRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/unified-time-management');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">통합 시간관리 페이지로 이동 중...</p>
      </div>
    </div>
  );
}