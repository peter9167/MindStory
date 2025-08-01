export default function MetacognitionPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">메타인지 탐구</h1>
        <p className="text-gray-600 mb-8">
          자신의 학습 과정을 인식하고 조절하는 능력을 기를 수 있는 체계적인 프로그램입니다.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">🧠</div>
            <h3 className="text-xl font-semibold mb-3">자기인식</h3>
            <p className="text-gray-600 mb-4">
              자신의 학습 스타일과 강점, 약점을 파악하는 과정
            </p>
            <button className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 transition-colors">
              시작하기
            </button>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">🎯</div>
            <h3 className="text-xl font-semibold mb-3">사고전략</h3>
            <p className="text-gray-600 mb-4">
              효과적인 문제 해결을 위한 다양한 사고 전략 학습
            </p>
            <button className="w-full bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600 transition-colors">
              탐구하기
            </button>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-3">학습모니터링</h3>
            <p className="text-gray-600 mb-4">
              학습 과정을 실시간으로 점검하고 조정하는 방법
            </p>
            <button className="w-full bg-purple-500 text-white py-2 px-4 rounded hover:bg-purple-600 transition-colors">
              모니터링
            </button>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">💭</div>
            <h3 className="text-xl font-semibold mb-3">성찰연습</h3>
            <p className="text-gray-600 mb-4">
              학습 경험에 대한 깊이 있는 성찰과 개선 방안 도출
            </p>
            <button className="w-full bg-orange-500 text-white py-2 px-4 rounded hover:bg-orange-600 transition-colors">
              성찰하기
            </button>
          </div>
        </div>
        
        <div className="mt-12 bg-gradient-to-r from-gray-50 to-blue-50 rounded-lg p-8">
          <h2 className="text-2xl font-semibold mb-4">메타인지 학습 프로세스</h2>
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0 md:space-x-4">
            <div className="text-center">
              <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">1</span>
              </div>
              <p className="font-medium">자기 파악</p>
            </div>
            <div className="text-gray-400 text-2xl">→</div>
            <div className="text-center">
              <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">2</span>
              </div>
              <p className="font-medium">전략 선택</p>
            </div>
            <div className="text-gray-400 text-2xl">→</div>
            <div className="text-center">
              <div className="bg-purple-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">3</span>
              </div>
              <p className="font-medium">실행 모니터링</p>
            </div>
            <div className="text-gray-400 text-2xl">→</div>
            <div className="text-center">
              <div className="bg-orange-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">4</span>
              </div>
              <p className="font-medium">성찰 및 조정</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}