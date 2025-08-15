'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * DEPRECATED: 기존 시간관리 페이지 → 통합 시간관리로 리다이렉트
 * 
 * 이 페이지는 더 이상 사용되지 않으며,
 * 사용자를 새로운 통합 시간관리 페이지로 자동 리다이렉트합니다.
 */
export default function DeprecatedTimeManagementPage() {
  const router = useRouter();

  useEffect(() => {
    // 즉시 리다이렉트
    router.replace('/unified-time-management');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">새로운 통합 시간관리 페이지로 이동 중...</p>
      </div>
    </div>
  );
}