import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const categories = [
  {
    id: 'time-management',
    title: 'AI 시간관리',
    description: 'AI 기반 개인맞춤형 시간관리 시스템',
    icon: '🕐',
    href: '/time-management',
    features: ['학습 현황 분석', '고정 시간표 관리', '월간 계획 수립', 'AI 자동 스케줄링']
  }
];

export default function MainCategories() {
  return (
    <section className="min-h-[calc(100vh-64px)] flex flex-col justify-center bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            AI 기반 시간관리 시스템
          </h2>
          <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
            인공지능이 분석하는 개인맞춤형 학습 스케줄링
          </p>
        </div>
        
        <div className="flex justify-center max-w-lg mx-auto">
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
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2" />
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