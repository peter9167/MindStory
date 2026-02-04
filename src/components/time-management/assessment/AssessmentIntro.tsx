'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { categoryInfo } from '@/lib/data/assessment-questions';

interface AssessmentIntroProps {
  initialName?: string;
  initialGrade?: string;
  onStart: (name: string, grade: string) => void;
}

export default function AssessmentIntro({ initialName = '', initialGrade = '', onStart }: AssessmentIntroProps) {
  const [userName, setUserName] = useState(initialName);
  const [userGrade, setUserGrade] = useState(initialGrade);

  const handleStart = () => {
    if (userName && userGrade) {
      onStart(userName, userGrade);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-lg w-full">
        <div className="backdrop-blur-xl bg-white/10 rounded-3xl p-8 shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 mb-6 shadow-lg shadow-purple-500/30">
              <span className="text-4xl">⏱️</span>
            </div>
            <h1 className="text-3xl font-bold text-white mb-3">
              시간관리 역량 검사
            </h1>
            <p className="text-purple-200 text-sm leading-relaxed">
              30개 문항을 통해 나의 시간관리 유형을 알아보세요.<br/>
              약 5~7분 정도 소요됩니다.
            </p>
          </div>

          <div className="space-y-4 mb-8">
            <div>
              <label className="block text-purple-200 text-sm mb-2 ml-1">이름</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="이름을 입력하세요"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-purple-200 text-sm mb-2 ml-1">학년</label>
              <select
                value={userGrade}
                onChange={(e) => setUserGrade(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all appearance-none cursor-pointer"
                style={{backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='white'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '20px'}}
              >
                <option value="" className="bg-slate-800">학년을 선택하세요</option>
                <option value="초등 4학년" className="bg-slate-800">초등 4학년</option>
                <option value="초등 5학년" className="bg-slate-800">초등 5학년</option>
                <option value="초등 6학년" className="bg-slate-800">초등 6학년</option>
                <option value="중학 1학년" className="bg-slate-800">중학 1학년</option>
                <option value="중학 2학년" className="bg-slate-800">중학 2학년</option>
                <option value="중학 3학년" className="bg-slate-800">중학 3학년</option>
                <option value="고등 1학년" className="bg-slate-800">고등 1학년</option>
                <option value="고등 2학년" className="bg-slate-800">고등 2학년</option>
                <option value="고등 3학년" className="bg-slate-800">고등 3학년</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleStart}
            disabled={!userName || !userGrade}
            className={`w-full py-4 rounded-xl font-semibold text-lg transition-all duration-300 ${
              userName && userGrade
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:scale-[1.02] active:scale-[0.98]'
                : 'bg-white/10 text-white/40 cursor-not-allowed'
            }`}
          >
            검사 시작하기 →
          </button>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {['timeAwareness', 'planDesign', 'executionControl'].map((cat) => {
              const key = cat as keyof typeof categoryInfo;
              return (
                <div key={cat} className="text-center p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="text-2xl">{categoryInfo[key].icon}</span>
                  <p className="text-xs text-purple-200 mt-1">{categoryInfo[key].name}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
