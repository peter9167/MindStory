import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const ctaOptions = [
  {
    title: '무료 심리검사',
    description: '5분 만에 완성하는 AI 심리검사로 나만의 학습 스타일을 발견하세요',
    icon: '🧠',
    href: '/self-improvement/psychology-test',
    buttonText: '검사 시작하기',
    variant: 'default' as const,
    popular: true
  },
  {
    title: '프로그램 둘러보기',
    description: '4가지 맞춤형 교육 프로그램을 자세히 살펴보고 나에게 맞는 것을 찾아보세요',
    icon: '📚',
    href: '/onboarding',
    buttonText: '프로그램 보기',
    variant: 'outline' as const,
    popular: false
  },
  {
    title: '전문 상담 신청',
    description: '전문가와 1:1 상담을 통해 개인맞춤형 학습 계획을 세워보세요',
    icon: '💬',
    href: '/contact',
    buttonText: '상담 신청하기',
    variant: 'secondary' as const,
    popular: false
  }
];

export default function CTASection() {
  return (
    <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            지금 바로 시작해보세요
          </h2>
          <p className="text-blue-100 text-lg max-w-2xl mx-auto">
            당신의 잠재력을 발견하고 체계적인 성장을 시작하는 첫 걸음
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {ctaOptions.map((option, index) => (
            <Card key={index} className="relative bg-white/95 backdrop-blur-sm hover:bg-white transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
              {option.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-yellow-400 text-black px-4 py-1 rounded-full text-sm font-semibold">
                    인기
                  </span>
                </div>
              )}
              
              <CardHeader className="text-center">
                <div className="text-4xl mb-4">{option.icon}</div>
                <CardTitle className="text-xl font-bold text-gray-900">
                  {option.title}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="text-center">
                <CardDescription className="text-gray-700 mb-6">
                  {option.description}
                </CardDescription>
                
                <Button 
                  asChild 
                  variant={option.variant} 
                  size="lg" 
                  className="w-full font-semibold"
                >
                  <Link href={option.href}>
                    {option.buttonText}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-16">
          <p className="text-blue-100 mb-4">
            궁금한 점이 있으신가요?
          </p>
          <Button asChild variant="ghost" className="text-white hover:bg-white/10">
            <Link href="/faq">
              자주 묻는 질문 보기 →
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}