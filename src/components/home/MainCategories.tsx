import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const categories = [
  {
    id: 'self-improvement',
    title: '자기역량 강화',
    description: '심리검사 기반 개인 맞춤 성장 프로그램',
    icon: '🧠',
    href: '/self-improvement',
    features: ['심리검사 분석', '자기유형 탐구', '행동 개선']
  },
  {
    id: 'ai-learning',
    title: 'AI 학습 캠프',
    description: 'AI 기반 학습전략과 효율적 시간관리',
    icon: '🤖',
    href: '/ai-learning',
    features: ['학습전략 설계', '시간관리 최적화', '집중력 강화']
  },
  {
    id: 'ai-clinic',
    title: 'AI 학습 클리닉',
    description: '1:1 맞춤 진단과 전문적 학습 코칭',
    icon: '⚕️',
    href: '/ai-clinic',
    features: ['개별 진단', '맞춤 전략', '메타인지 개발']
  }
];

export default function MainCategories() {
  return (
    <section className="min-h-[calc(100vh-64px)] flex flex-col justify-center bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            교육 프로그램
          </h2>
          <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
            개인의 특성과 목표에 맞는 최적의 학습 경로를 선택하세요
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {categories.map((category) => (
            <Link key={category.id} href={category.href} className="block">
              <Card className="h-full hover:shadow-md transition-shadow duration-200 border border-gray-200 hover:border-blue-300">
                <CardHeader className="text-center pb-4">
                  <div className="text-3xl mb-3">{category.icon}</div>
                  <CardTitle className="text-lg font-semibold text-gray-900">
                    {category.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <CardDescription className="text-gray-600 mb-4 text-center">
                    {category.description}
                  </CardDescription>
                  <ul className="space-y-1 text-sm text-gray-600">
                    {category.features.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}