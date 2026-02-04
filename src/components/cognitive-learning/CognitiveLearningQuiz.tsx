'use client';

import { useState } from 'react';
import { cognitiveQuestions, cycleInfo, abilityInfo } from '@/lib/data/cognitive-questions';

interface CognitiveLearningQuizProps {
  answers: number[];
  onAnswerChange: (questionIndex: number, value: number) => void;
  onComplete: () => void;
}

export default function CognitiveLearningQuiz({
  answers,
  onAnswerChange,
  onComplete,
}: CognitiveLearningQuizProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const question = cognitiveQuestions[currentQuestion];
  const cycle = cycleInfo[question.cycle as keyof typeof cycleInfo];
  const ability = abilityInfo[question.ability];
  const progress = ((currentQuestion + 1) / cognitiveQuestions.length) * 100;

  const handleAnswer = (value: number) => {
    setSelectedAnswer(value);
    setTimeout(() => {
      onAnswerChange(currentQuestion, value);
      setSelectedAnswer(null);

      if (currentQuestion < cognitiveQuestions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        onComplete();
      }
    }, 250);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-fuchsia-900 flex flex-col p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-72 h-72 bg-violet-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-20 w-80 h-80 bg-fuchsia-500/20 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-2xl w-full mx-auto flex-1 flex flex-col">
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-violet-300 text-sm font-medium">
              {currentQuestion + 1} / {cognitiveQuestions.length}
            </span>
            <div className="flex gap-2">
              <span
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{ backgroundColor: cycle.color + '40', color: cycle.color }}
              >
                {cycle.icon} {cycle.name}
              </span>
              <span
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{ backgroundColor: ability.color + '40', color: ability.color }}
              >
                {ability.icon} {ability.name}
              </span>
            </div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #8b5cf6 0%, #d946ef 100%)',
              }}
            />
          </div>
        </div>

        <div className="flex-1 flex items-center">
          <div className="w-full backdrop-blur-xl bg-white/10 rounded-3xl p-6 shadow-2xl border border-white/20">
            <div className="text-center mb-6">
              <span className="text-5xl mb-3 block">{ability.icon}</span>
              <h2 className="text-lg md:text-xl font-medium text-white leading-relaxed px-2">
                {question.text}
              </h2>
            </div>

            <div className="space-y-2">
              {question.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAnswer(idx + 1)}
                  className={`w-full p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                    selectedAnswer === idx + 1
                      ? 'border-violet-500 bg-violet-500/30 scale-[0.98]'
                      : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-violet-200 font-bold text-sm shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-white text-sm md:text-base">{option}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-center">
          <div className="flex gap-0.5">
            {Array.from({ length: 6 }).map((_, cycleIdx) => (
              <div key={cycleIdx} className="flex gap-0.5">
                {Array.from({ length: 7 }).map((_, qIdx) => {
                  const idx = cycleIdx * 7 + qIdx;
                  return (
                    <div
                      key={idx}
                      className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                        idx < currentQuestion
                          ? 'bg-violet-500'
                          : idx === currentQuestion
                          ? 'bg-white'
                          : 'bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
