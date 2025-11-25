'use client';

import { LoginButton } from '@/components/ui/login-button';
import { cn } from '@/lib/utils';
import { Brain, ChevronDown, Shield, GraduationCap } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function Header() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const { user } = useAuth();

  const handleMouseEnter = (menu: string) => {
    setActiveMenu(menu);
  };

  const handleMouseLeave = () => {
    setActiveMenu(null);
  };

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin';

  return (
    <>
      <header
        id="main-header"
        className="bg-white shadow-sm border-b border-gray-200"
        onMouseLeave={handleMouseLeave}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <Link href="/" className="flex items-center space-x-3">
                <div className="relative w-10 h-10">
                  <Image
                    src="/logo.jpeg"
                    alt="MindStory Logo"
                    width={40}
                    height={40}
                    className="rounded-lg object-cover"
                    priority
                  />
                </div>
                <span className="text-xl font-bold text-gray-900">
                  MindStory
                </span>
              </Link>
              <nav className="hidden md:flex space-x-6">
                <div
                  className="relative"
                  onMouseEnter={() => handleMouseEnter('ai-learning')}
                >
                  <button className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors font-medium py-5">
                    <span>AI학습캠프</span>
                    <ChevronDown className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      activeMenu === 'ai-learning' && "rotate-180"
                    )} />
                  </button>
                </div>
                {isTeacher && (
                  <Link
                    href="/teacher"
                    className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors font-medium py-5"
                  >
                    <GraduationCap className="h-4 w-4" />
                    <span>선생님</span>
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors font-medium py-5"
                  >
                    <Shield className="h-4 w-4" />
                    <span>관리자</span>
                  </Link>
                )}
              </nav>
            </div>

            <div className="flex items-center space-x-4">
              <LoginButton />
            </div>
          </div>
        </div>

        {/* 확장 네비게이션 - AI 학습캠프 */}
        <div className={cn(
          "absolute left-0 right-0 top-16 bg-white border-b border-gray-200 shadow-lg transition-all duration-300 overflow-hidden",
          activeMenu === 'ai-learning' ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        )}>
          <div className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-1 gap-8 max-w-xl">
              {/* 시간 관리 섹션 */}
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <Brain className="h-5 w-5 text-primary-600" />
                  <h3 className="font-semibold text-gray-900">시간 관리</h3>
                </div>
                <ul className="space-y-2">
                  <li>
                    <Link
                      href="/time-management"
                      className="text-sm text-gray-600 hover:text-primary-600 transition-colors py-1 block"
                    >
                      시간관리 시스템
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}