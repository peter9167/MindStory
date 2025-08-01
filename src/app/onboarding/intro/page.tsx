export default function IntroPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">안내 메인</h1>
        <p className="text-gray-600 mb-8">
          AI 교육 플랫폼에 오신 것을 환영합니다. 
          개인 맞춤형 학습 솔루션을 통해 효과적인 학습을 시작하세요.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">학습 시스템 소개</h3>
            <p className="text-gray-600">
              AI 기술을 활용한 개인 맞춤형 학습 시스템입니다.
            </p>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">주요 기능</h3>
            <ul className="text-gray-600 space-y-2">
              <li>• 심리 검사 기반 학습 유형 분석</li>
              <li>• 개인 맞춤형 학습 전략 제공</li>
              <li>• AI 학습 클리닉 서비스</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}