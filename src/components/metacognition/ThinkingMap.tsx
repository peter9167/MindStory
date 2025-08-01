interface ThinkingMapProps {
  strategies: Array<{
    id: string;
    name: string;
    description: string;
    level: 'beginner' | 'intermediate' | 'advanced';
    category: string;
  }>;
  selectedStrategy?: string;
  onStrategySelect: (strategyId: string) => void;
}

export default function ThinkingMap({
  strategies,
  selectedStrategy,
  onStrategySelect
}: ThinkingMapProps) {
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'beginner':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'advanced':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const categories = Array.from(new Set(strategies.map(s => s.category)));

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold mb-2">사고 전략 맵</h2>
        <p className="text-gray-600">
          자신에게 맞는 사고 전략을 선택하고 연습해보세요
        </p>
      </div>

      {categories.map(category => (
        <div key={category} className="mb-8">
          <h3 className="text-lg font-semibold mb-4 text-gray-800">
            {category}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {strategies
              .filter(strategy => strategy.category === category)
              .map(strategy => (
                <div
                  key={strategy.id}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                    selectedStrategy === strategy.id
                      ? 'border-blue-500 bg-blue-50 shadow-md'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                  }`}
                  onClick={() => onStrategySelect(strategy.id)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-gray-800">
                      {strategy.name}
                    </h4>
                    <span className={`px-2 py-1 text-xs rounded-full border ${getLevelColor(strategy.level)}`}>
                      {strategy.level}
                    </span>
                  </div>
                  
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {strategy.description}
                  </p>
                  
                  {selectedStrategy === strategy.id && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <button className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 transition-colors">
                        연습하기
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}