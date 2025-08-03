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
            <span className="text-blue-600">체계적인 자기계발</span>
          </h1>

          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
            심리검사, 학습전략, 메타인지 개발을 통한 개인맞춤형 교육 플랫폼
          </p>

          {/* Key features highlight */}
          <div className="mt-16 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div className="space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 text-xl">🧠</span>
                </div>
                <h3 className="font-semibold text-gray-900">과학적 심리분석</h3>
                <p className="text-gray-600 text-sm">검증된 심리검사로 개인 특성을 정확히 파악</p>
              </div>
              
              <div className="space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 text-xl">🎯</span>
                </div>
                <h3 className="font-semibold text-gray-900">맞춤형 학습설계</h3>
                <p className="text-gray-600 text-sm">AI 분석을 통한 개별 최적화 학습 경로 제공</p>
              </div>
              
              <div className="space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 text-xl">📈</span>
                </div>
                <h3 className="font-semibold text-gray-900">체계적 성장관리</h3>
                <p className="text-gray-600 text-sm">단계별 진행상황 추적과 지속적인 개선</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}