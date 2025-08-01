import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const steps = [
  {
    step: '01',
    title: '심리검사 및 분석',
    description: '과학적 심리검사를 통해 개인의 성격, 학습 스타일, 인지 패턴을 종합적으로 분석합니다.',
    icon: '🔍',
    color: 'bg-blue-500'
  },
  {
    step: '02',
    title: '맞춤형 전략 설계',
    description: 'AI가 분석 결과를 바탕으로 개인에게 최적화된 학습 전략과 성장 계획을 설계합니다.',
    icon: '🎯',
    color: 'bg-green-500'
  },
  {
    step: '03',
    title: '체계적 실행',
    description: '단계별 프로그램을 통해 설계된 전략을 체계적으로 실행하고 습관화합니다.',
    icon: '⚡',
    color: 'bg-purple-500'
  },
  {
    step: '04',
    title: '지속적 개선',
    description: '학습 과정과 성과를 지속적으로 모니터링하고 피드백을 통해 계속 개선해나갑니다.',
    icon: '📈',
    color: 'bg-orange-500'
  }
];

export default function HowItWorksSection() {
  return (
    <section className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            어떻게 작동하나요?
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            과학적 분석부터 실행까지, 체계적인 4단계 프로세스
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <Card className="h-full hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="text-center">
                  <div className={`inline-block ${step.color} text-white text-2xl font-bold rounded-full w-16 h-16 flex items-center justify-center mb-4 mx-auto`}>
                    {step.step}
                  </div>
                  <div className="text-4xl mb-4">{step.icon}</div>
                  <CardTitle className="text-xl font-bold">
                    {step.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-700 text-center">
                    {step.description}
                  </CardDescription>
                </CardContent>
              </Card>
              
              {/* 연결선 (마지막 항목 제외) */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-20 -right-4 w-8 h-0.5 bg-gray-300"></div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}