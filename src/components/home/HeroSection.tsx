// import Link from 'next/link';
// import { Button } from '@/components/ui/button';

export default function HeroSection() {
  return (
    <section className="bg-white flex items-center" style={{minHeight: 'calc(100vh - 4rem)'}}>
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            AI와 함께하는
            <br />
            <span className="text-blue-600">스마트 시간관리</span>
          </h1>

          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
            인공지능 분석을 통한 개인맞춤형 학습 스케줄링 시스템
          </p>

          {/* Key features highlight */}
          <div className="mt-16 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div className="space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 text-xl">📊</span>
                </div>
                <h3 className="font-semibold text-gray-900">학습 현황 분석</h3>
                <p className="text-gray-600 text-sm">과목별 학습 시간과 진도를 체계적으로 관리</p>
              </div>
              
              <div className="space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 text-xl">🤖</span>
                </div>
                <h3 className="font-semibold text-gray-900">AI 자동 스케줄링</h3>
                <p className="text-gray-600 text-sm">개인 학습 패턴 분석을 통한 최적 시간표 생성</p>
              </div>
              
              <div className="space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 text-xl">📅</span>
                </div>
                <h3 className="font-semibold text-gray-900">월간 계획 수립</h3>
                <p className="text-gray-600 text-sm">체계적인 장기 학습 목표 설정과 관리</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}