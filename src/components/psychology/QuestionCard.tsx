interface QuestionCardProps {
  question: string;
  options: string[];
  currentQuestion: number;
  totalQuestions: number;
  onAnswer: (answer: string) => void;
}

export default function QuestionCard({
  question,
  options,
  currentQuestion,
  totalQuestions,
  onAnswer
}: QuestionCardProps) {
  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
          <span>질문 {currentQuestion}</span>
          <span>{totalQuestions}개 중</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentQuestion / totalQuestions) * 100}%` }}
          />
        </div>
      </div>
      
      <h2 className="text-xl font-semibold mb-8 text-gray-800">
        {question}
      </h2>
      
      <div className="space-y-3">
        {options.map((option, index) => (
          <button
            key={index}
            onClick={() => onAnswer(option)}
            className="w-full p-4 text-left bg-gray-50 rounded-lg border border-gray-200 hover:bg-blue-50 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-center">
              <div className="w-6 h-6 border-2 border-gray-300 rounded-full mr-3 flex items-center justify-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full opacity-0 hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-gray-700">{option}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}