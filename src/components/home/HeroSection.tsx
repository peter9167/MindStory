import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Calendar } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-12 sm:py-16 md:py-20">
        {/* 메인 히어로 - 2열 레이아웃 */}
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-center mb-16 sm:mb-24 md:mb-32">
          {/* 왼쪽 컬럼 - 텍스트 콘텐츠 */}
          <div className="space-y-6 sm:space-y-8">
            {/* 상단 배지 */}
            <Badge variant="secondary" className="text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5">
              체계적인 학습 관리 시스템
            </Badge>

            {/* 메인 타이틀 */}
            <div className="space-y-3 sm:space-y-4">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 leading-tight">
                학습 관리의
                <br />
                새로운 기준
              </h1>
              <p className="text-base sm:text-xl md:text-2xl text-muted-foreground leading-relaxed">
                MindStory와 함께 체계적으로 시간을 관리하고
                <br className="hidden sm:block" />
                학습 목표를 달성하세요
              </p>
            </div>

            {/* CTA 버튼 그룹 */}
            <div className="flex pt-4">
              <Link href="/time-management" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="bg-primary-600 hover:bg-primary-700 text-white px-8 h-12 w-full sm:w-auto sm:min-w-[280px]"
                >
                  시작하기
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>

            {/* 하단 인디케이터 */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 sm:pt-4">
              <div className="flex -space-x-3">
                {[
                  { id: 1, icon: '📚' },
                  { id: 2, icon: '📋' },
                  { id: 3, icon: '⏰' },
                  { id: 4, icon: '👁️' },
                  { id: 5, icon: '🎯' },
                  { id: 6, icon: '🗺️' },
                  { id: 7, icon: '✓' }
                ].map((item) => (
                  <div
                    key={item.id}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-primary-100 border-2 border-white flex items-center justify-center"
                  >
                    <span className="text-xs font-medium text-primary-600">
                      {item.icon}
                    </span>
                  </div>
                ))}
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground">
                <span className="font-semibold text-gray-900">7단계</span> 체계적 관리 시스템
              </div>
            </div>
          </div>

          {/* 오른쪽 컬럼 - 대시보드 스크린샷 */}
          <div className="relative mt-8 md:mt-0">
            <div className="aspect-[4/3] rounded-xl sm:rounded-2xl shadow-xl sm:shadow-2xl overflow-hidden border border-gray-200">
              <Image
                src="/monthPlanScren.png"
                alt="월간 계획 수립 대시보드 스크린샷"
                width={1200}
                height={900}
                className="w-full h-full object-cover object-top"
                priority
              />
            </div>
            {/* 장식용 요소 */}
            <div className="absolute -bottom-4 -right-4 sm:-bottom-6 sm:-right-6 w-24 h-24 sm:w-32 sm:h-32 bg-primary-100 rounded-xl sm:rounded-2xl -z-10" />
            <div className="absolute -top-4 -left-4 sm:-top-6 sm:-left-6 w-20 h-20 sm:w-24 sm:h-24 bg-secondary rounded-xl sm:rounded-2xl -z-10" />
          </div>
        </div>

      </div>
    </section>
  );
}