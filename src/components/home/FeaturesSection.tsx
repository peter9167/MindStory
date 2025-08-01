import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  {
    icon: '🤖',
    title: 'AI 기반 개인맞춤',
    description: '인공지능이 분석한 개인의 학습 패턴과 성향에 맞는 최적의 학습 전략을 제공합니다.',
    color: 'text-blue-600'
  },
  {
    icon: '🔍',
    title: '체계적 자기분석',
    description: '과학적 심리검사와 다차원적 분석을 통해 자신의 강점과 개선점을 명확히 파악합니다.',
    color: 'text-green-600'
  },
  {
    icon: '📈',
    title: '단계별 성장추적',
    description: '학습 과정과 성과를 실시간으로 추적하여 지속적인 개선과 성장을 지원합니다.',
    color: 'text-purple-600'
  },
  {
    icon: '🎯',
    title: '목표중심 코칭',
    description: '개인의 목표와 상황에 맞는 구체적이고 실행 가능한 학습 계획을 제시합니다.',
    color: 'text-orange-600'
  },
  {
    icon: '⚡',
    title: '효율적 학습법',
    description: '메타인지 기반의 효과적인 학습 전략으로 더 짧은 시간에 더 큰 성과를 달성합니다.',
    color: 'text-indigo-600'
  },
  {
    icon: '🧠',
    title: '메타인지 개발',
    description: '자기 학습을 관찰하고 조절하는 능력을 개발하여 평생 학습 역량을 기릅니다.',
    color: 'text-pink-600'
  }
];

export default function FeaturesSection() {
  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            왜 MindStory를 선택해야 할까요?
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            과학적 접근과 AI 기술을 바탕으로 한 체계적인 자기계발 솔루션
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="text-center">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <CardTitle className={`text-xl font-bold ${feature.color}`}>
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-gray-700 text-center">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}