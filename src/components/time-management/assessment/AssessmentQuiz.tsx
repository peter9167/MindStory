'use client';

import { useState } from 'react';
import { assessmentQuestions, answerOptions, categoryInfo } from '@/lib/data/assessment-questions';

interface AssessmentQuizProps {
  onComplete: (answers: number[]) => void;
}

export default function AssessmentQuiz({ onComplete }: AssessmentQuizProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(30).fill(0));
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const question = assessmentQuestions[currentQuestion];
  const progress = ((currentQuestion + 1) / assessmentQuestions.length) * 100;
  const categoryColor = categoryInfo[question.category].color;

  const handleAnswer = (value: number) => {
    setSelectedAnswer(value);

    setTimeout(() => {
      const newAnswers = [...answers];
      newAnswers[currentQuestion] = value;
      setAnswers(newAnswers);
      setSelectedAnswer(null);

      if (currentQuestion < assessmentQuestions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        onComplete(newAnswers);
      }
    }, 300);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-2xl w-full mx-auto flex-1 flex flex-col">
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-purple-300 text-sm font-medium">
              {currentQuestion + 1} / {assessmentQuestions.length}
            </span>
            <span
              className="px-3 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: categoryColor + '40', color: categoryColor }}
            >
              {categoryInfo[question.category].icon} {categoryInfo[question.category].name}
            </span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${progress}%`,
                background: `linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%)`
              }}
            />
          </div>
        </div>

        <div className="flex-1 flex items-center">
          <div className="w-full backdrop-blur-xl bg-white/10 rounded-3xl p-8 shadow-2xl border border-white/20">
            <div className="text-center mb-8">
              <span className="text-6xl mb-4 block">{categoryInfo[question.category].icon}</span>
              <h2 className="text-xl md:text-2xl font-medium text-white leading-relaxed">
                {question.question}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {answerOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleAnswer(option.value)}
                  className={`p-4 rounded-2xl border-2 transition-all duration-200 ${
                    selectedAnswer === option.value
                      ? 'border-purple-500 bg-purple-500/30 scale-95'
                      : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40 hover:scale-[1.02]'
                  }`}
                >
                  <span className="text-3xl mb-2 block">{option.emoji}</span>
                  <span className="text-white font-medium">{option.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-center gap-1">
          {assessmentQuestions.map((_, idx) => (
            <div
              key={idx}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                idx < currentQuestion
                  ? 'bg-purple-500'
                  : idx === currentQuestion
                  ? 'bg-white w-6'
                  : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
