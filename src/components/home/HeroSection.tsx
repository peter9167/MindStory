import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Calendar } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-20">
        {/* 메인 히어로 - 2열 레이아웃 */}
        <div className="grid md:grid-cols-2 gap-12 items-center mb-32">
          {/* 왼쪽 컬럼 - 텍스트 콘텐츠 */}
          <div className="space-y-8">
            {/* 상단 배지 */}
            <Badge variant="secondary" className="text-sm px-4 py-1.5">
              체계적인 학습 관리 시스템
            </Badge>

            {/* 메인 타이틀 */}
            <div className="space-y-4">
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 leading-tight">
                학습 관리의
                <br />
                새로운 기준
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed">
                MindStory와 함께 체계적으로 시간을 관리하고
                <br />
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
            <div className="flex items-center gap-3 pt-4">
              <div className="flex -space-x-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-full bg-primary-100 border-2 border-white flex items-center justify-center"
                  >
                    <span className="text-xs font-medium text-primary-600">
                      {i === 1 && '📚'}
                      {i === 2 && '⏰'}
                      {i === 3 && '✓'}
                    </span>
                  </div>
                ))}
              </div>
              <div className="text-sm text-muted-foreground">
                <span className="font-semibold text-gray-900">7단계</span> 체계적 관리 시스템
              </div>
            </div>
          </div>

          {/* 오른쪽 컬럼 - 대시보드 스크린샷 */}
          <div className="relative">
            <div className="aspect-[4/3] rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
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
            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-primary-100 rounded-2xl -z-10" />
            <div className="absolute -top-6 -left-6 w-24 h-24 bg-secondary rounded-2xl -z-10" />
          </div>
        </div>

      </div>
    </section>
  );
}