export default function BusinessPhilosophyPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">경영기법 및 철학</h1>
        
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4">우리의 교육 철학</h2>
          <p className="text-gray-700 leading-relaxed">
            개인의 고유한 특성을 존중하고, AI 기술을 활용하여 
            맞춤형 학습 경험을 제공하는 것이 우리의 핵심 철학입니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-white rounded-lg shadow-md">
            <div className="text-3xl mb-4">🎯</div>
            <h3 className="text-lg font-semibold mb-2">개인 맞춤형</h3>
            <p className="text-gray-600">각자의 학습 스타일에 맞는 최적화된 경험</p>
          </div>
          
          <div className="text-center p-6 bg-white rounded-lg shadow-md">
            <div className="text-3xl mb-4">🤖</div>
            <h3 className="text-lg font-semibold mb-2">AI 기술</h3>
            <p className="text-gray-600">첨단 AI 기술을 활용한 지능형 학습 시스템</p>
          </div>
          
          <div className="text-center p-6 bg-white rounded-lg shadow-md">
            <div className="text-3xl mb-4">📈</div>
            <h3 className="text-lg font-semibold mb-2">지속 성장</h3>
            <p className="text-gray-600">체계적이고 지속적인 학습 성장 지원</p>
          </div>
        </div>
      </div>
    </div>
  );
}