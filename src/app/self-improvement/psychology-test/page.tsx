export default function PsychologyTestPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">심리검사</h1>
        <p className="text-gray-600 mb-8">
          개인의 성격 유형과 학습 스타일을 파악하여 맞춤형 학습 전략을 제공합니다.
        </p>
        
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">검사 진행 단계</h2>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="bg-blue-100 rounded-full w-8 h-8 flex items-center justify-center">
                <span className="text-sm font-medium">1</span>
              </div>
              <div>
                <h3 className="font-medium">기본 정보 입력</h3>
                <p className="text-gray-600 text-sm">나이, 학년, 관심 분야 등</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="bg-green-100 rounded-full w-8 h-8 flex items-center justify-center">
                <span className="text-sm font-medium">2</span>
              </div>
              <div>
                <h3 className="font-medium">성격 유형 검사</h3>
                <p className="text-gray-600 text-sm">MBTI 기반 성격 유형 분석</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="bg-purple-100 rounded-full w-8 h-8 flex items-center justify-center">
                <span className="text-sm font-medium">3</span>
              </div>
              <div>
                <h3 className="font-medium">학습 스타일 분석</h3>
                <p className="text-gray-600 text-sm">개인 맞춤형 학습 방법 제안</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="bg-orange-100 rounded-full w-8 h-8 flex items-center justify-center">
                <span className="text-sm font-medium">4</span>
              </div>
              <div>
                <h3 className="font-medium">결과 분석 및 제안</h3>
                <p className="text-gray-600 text-sm">AI 기반 학습 전략 추천</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="text-center">
          <button className="bg-blue-500 text-white px-8 py-3 rounded-lg hover:bg-blue-600 transition-colors">
            검사 시작하기
          </button>
        </div>
      </div>
    </div>
  );
}