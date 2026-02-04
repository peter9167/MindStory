'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { Building2, LayoutDashboard, ClipboardList, Brain } from 'lucide-react';

const teacherNavItems = [
  { href: '/teacher', label: '대시보드', icon: LayoutDashboard },
  { href: '/teacher/groups', label: '담당 그룹', icon: Building2 },
  { href: '/teacher/assessments', label: '시간관리 진단 결과', icon: ClipboardList },
  { href: '/teacher/cognitive-assessments', label: '인지학습 검사 결과', icon: Brain },
];

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // 학생 세션 상세 페이지인지 확인 (사이드바 숨김)
  const isStudentSessionPage = /\/teacher\/groups\/[^/]+\/students\/[^/]+\/sessions\/[^/]+/.test(pathname);

  useEffect(() => {
    if (!isLoading && (!user || (user.role !== 'teacher' && user.role !== 'admin'))) {
      router.push('/');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
    return null;
  }

  // 학생 세션 페이지에서는 사이드바 없이 전체 화면으로 표시
  if (isStudentSessionPage) {
    return (
      <div className="min-h-screen bg-gray-50">
        <main className="p-6">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-64px)]">
          <div className="p-4">
            <h2 className="text-lg font-bold text-gray-900 mb-4">선생님</h2>
            <nav className="space-y-1">
              {teacherNavItems.map((item) => {
                const isActive = pathname === item.href ||
                  (item.href !== '/teacher' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
