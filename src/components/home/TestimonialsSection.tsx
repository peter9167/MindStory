import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const testimonials = [
  {
    name: '김민수',
    role: '고등학생',
    content: '심리검사를 통해 제 학습 스타일을 정확히 알게 되었어요. 맞춤형 전략으로 성적이 30% 향상되었습니다!',
    rating: 5,
    improvement: '성적 30% 향상'
  },
  {
    name: '박지영',
    role: '직장인',
    content: 'AI 코칭으로 시간 관리 능력이 크게 개선됐어요. 업무 효율성이 높아지고 스트레스도 줄었습니다.',
    rating: 5,
    improvement: '업무 효율성 향상'
  },
  {
    name: '이서준',
    role: '대학생',
    content: '메타인지 프로그램 덕분에 스스로 학습을 관리하는 능력이 생겼어요. 자기주도 학습의 진정한 의미를 깨달았습니다.',
    rating: 5,
    improvement: '자기주도 학습 능력 향상'
  }
];

const stats = [
  {
    number: '95%',
    label: '사용자 만족도',
    color: 'text-blue-600'
  },
  {
    number: '87%',
    label: '학습 효과 개선',
    color: 'text-green-600'
  },
  {
    number: '92%',
    label: '지속 이용률',
    color: 'text-purple-600'
  }
];

export default function TestimonialsSection() {
  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            실제 사용자들의 이야기
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            MindStory와 함께 성장한 사용자들의 생생한 후기를 확인해보세요
          </p>
        </div>

        {/* 통계 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className={`text-4xl md:text-5xl font-bold ${stat.color} mb-2`}>
                {stat.number}
              </div>
              <div className="text-gray-600 text-lg">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* 후기 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="font-semibold text-lg">{testimonial.name}</h4>
                    <p className="text-gray-600">{testimonial.role}</p>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    {testimonial.improvement}
                  </Badge>
                </div>
                <div className="flex text-yellow-400">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i}>⭐</span>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-gray-700 text-base leading-relaxed">
                  &ldquo;{testimonial.content}&rdquo;
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}