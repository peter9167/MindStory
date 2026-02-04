'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { learningStyles } from '@/lib/data/cognitive-questions';

interface CognitiveLearningIntroProps {
  userName: string;
  userSchool: string;
  onNameChange: (name: string) => void;
  onSchoolChange: (school: string) => void;
  onStart: () => void;
}

export default function CognitiveLearningIntro({
  userName,
  userSchool,
  onNameChange,
  onSchoolChange,
  onStart,
}: CognitiveLearningIntroProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-fuchsia-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-10 right-10 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-10 left-10 w-80 h-80 bg-fuchsia-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-lg w-full">
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-8 shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 mb-6 shadow-lg shadow-violet-500/30">
              <span className="text-4xl">🧠</span>
            </div>
            <h1 className="text-3xl font-bold text-white mb-3">
              인지학습유형 검사
            </h1>
            <p className="text-violet-200 text-sm leading-relaxed">
              42개 문항을 통해 나만의 학습 스타일을 발견하세요.<br />
              약 10~15분 정도 소요됩니다.
            </p>
          </div>

          <div className="space-y-4 mb-8">
            <div>
              <label className="block text-violet-200 text-sm mb-2 ml-1">이름</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="이름을 입력하세요"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-violet-300/50 focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all"
              />
            </div>
            <div>
              <label className="block text-violet-200 text-sm mb-2 ml-1">학교</label>
              <input
                type="text"
                value={userSchool}
                onChange={(e) => onSchoolChange(e.target.value)}
                placeholder="학교를 입력하세요"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-violet-300/50 focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all"
              />
            </div>
          </div>

          <Button
            onClick={onStart}
            disabled={!userName || !userSchool}
            className={`w-full py-4 rounded-xl font-semibold text-lg transition-all duration-300 ${
              userName && userSchool
                ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/30 hover:shadow-xl hover:shadow-violet-500/40 hover:scale-[1.02] active:scale-[0.98]'
                : 'bg-white/10 text-white/40 cursor-not-allowed'
            }`}
          >
            검사 시작하기 →
          </Button>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {Object.entries(learningStyles).slice(0, 6).map(([key, style]) => (
              <div key={key} className="text-center p-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-xl">{style.icon}</span>
                <p className="text-xs text-violet-200 mt-1">{key}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
