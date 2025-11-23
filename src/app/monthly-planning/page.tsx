'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SectionLoading } from '@/components/ui/section-loading';

/**
 * 개별 월간 계획 페이지 → 통합 시간관리로 리다이렉트
 */
export default function MonthlyPlanningRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/unified-time-management');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <SectionLoading />
    </div>
  );
}