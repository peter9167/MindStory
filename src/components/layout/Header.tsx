'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Clock, Brain, Calendar, Target, BookOpen, Users, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function Header() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const handleMouseEnter = (menu: string) => {
    setActiveMenu(menu);
  };

  const handleMouseLeave = () => {
    setActiveMenu(null);
  };

  return (
    <>
      <header 
        className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50"
        onMouseLeave={handleMouseLeave}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">M</span>
                </div>
                <span className="text-xl font-bold text-gray-900">
                  MindStory
                </span>
              </Link>
              <nav className="hidden md:flex space-x-6">
                <Link 
                  href="/onboarding" 
                  className="text-gray-600 hover:text-blue-600 transition-colors font-medium py-5"
                >
                  플랫폼 안내
                </Link>
                <Link 
                  href="/self-improvement" 
                  className="text-gray-600 hover:text-blue-600 transition-colors font-medium py-5"
                >
                  자기역량강화
                </Link>
                <div 
                  className="relative"
                  onMouseEnter={() => handleMouseEnter('ai-learning')}
                >
                  <button className="flex items-center space-x-1 text-gray-600 hover:text-blue-600 transition-colors font-medium py-5">
                    <span>AI학습캠프</span>
                    <ChevronDown className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      activeMenu === 'ai-learning' && "rotate-180"
                    )} />
                  </button>
                </div>
                <Link 
                  href="/ai-clinic" 
                  className="text-gray-600 hover:text-blue-600 transition-colors font-medium py-5"
                >
                  AI클리닉
                </Link>
              </nav>
            </div>
            
            <div className="flex items-center space-x-4">
              <Link href="/dashboard" className="hidden sm:block text-gray-600 hover:text-blue-600 transition-colors font-medium">
                대시보드
              </Link>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-medium">
                로그인
              </Button>
            </div>
          </div>
        </div>
        
        {/* 확장 네비게이션 */}
        <div className={cn(
          "absolute left-0 right-0 top-16 bg-white border-b border-gray-200 shadow-lg transition-all duration-300 overflow-hidden",
          activeMenu === 'ai-learning' ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        )}>
          <div className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-4 gap-8">
              {/* 시간 관리 섹션 */}
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <Clock className="h-5 w-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">시간 관리</h3>
                </div>
                <ul className="space-y-2">
                  <li>
                    <Link 
                      href="/ai-learning/time-management/pomodoro" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors flex items-center space-x-2 py-1"
                    >
                      <Calendar className="h-4 w-4" />
                      <span>포모도로 테크닉</span>
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/time-management/schedule" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors flex items-center space-x-2 py-1"
                    >
                      <Target className="h-4 w-4" />
                      <span>일정 관리 시스템</span>
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/time-management/priority" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      우선순위 설정법
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/time-management/tracking" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      시간 추적 도구
                    </Link>
                  </li>
                </ul>
              </div>
              
              {/* 학습 전략 섹션 */}
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <Brain className="h-5 w-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">학습 전략</h3>
                </div>
                <ul className="space-y-2">
                  <li>
                    <Link 
                      href="/ai-learning/study-strategy/active-learning" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors flex items-center space-x-2 py-1"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>능동적 학습법</span>
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/study-strategy/collaboration" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors flex items-center space-x-2 py-1"
                    >
                      <Users className="h-4 w-4" />
                      <span>협력 학습 전략</span>
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/study-strategy/memory" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      기억력 향상법
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/study-strategy/review" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      복습 시스템
                    </Link>
                  </li>
                </ul>
              </div>
              
              {/* 추가 메뉴 섹션 1 */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">학습 도구</h3>
                <ul className="space-y-2">
                  <li>
                    <Link 
                      href="/ai-learning/tools/note-taking" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      노트 필기법
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/tools/mind-map" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      마인드맵 활용
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/tools/flashcards" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      플래시카드
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/tools/quiz" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      퀴즈 생성기
                    </Link>
                  </li>
                </ul>
              </div>
              
              {/* 추가 메뉴 섹션 2 */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">학습 분석</h3>
                <ul className="space-y-2">
                  <li>
                    <Link 
                      href="/ai-learning/analytics/progress" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      진도 추적
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/analytics/performance" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      성과 분석
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/analytics/habits" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      학습 습관 진단
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="/ai-learning/analytics/recommendations" 
                      className="text-sm text-gray-600 hover:text-blue-600 transition-colors py-1 block"
                    >
                      맞춤 추천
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