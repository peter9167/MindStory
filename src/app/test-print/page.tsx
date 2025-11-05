'use client';

import React from 'react';
import WeeklyPlanPrintTable from '@/components/self-observation/components/WeeklyPlanPrintTable';
import type { WeeklyPlan } from '@/types/monthly-plan';

export default function TestPrintPage() {
  // 패턴 1: 현재 크기 (기준선)
  const pattern1: WeeklyPlan[] = [
    {
      id: '1',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-03',
      subject: '국어',
      textbook: '국어 교과서',
      publisher: '천재',
      learningContent: '1단원',
      allocatedDuration: 90, // 1시간 30분
    },
  ];

  // 패턴 2: 짧은 텍스트
  const pattern2: WeeklyPlan[] = [
    {
      id: '2',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-03',
      subject: '수학',
      textbook: '수학',
      publisher: '비상',
      learningContent: '1과',
      allocatedDuration: 60,
    },
  ];

  // 패턴 3: 중간 텍스트
  const pattern3: WeeklyPlan[] = [
    {
      id: '3',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-03',
      subject: '생명과학I',
      textbook: '생명과학 I',
      publisher: '천재교육',
      learningContent: '3단원 세포',
      allocatedDuration: 90,
    },
  ];

  // 패턴 4: 긴 텍스트 (오버플로우 테스트)
  const pattern4: WeeklyPlan[] = [
    {
      id: '4',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-03',
      subject: '확률과통계심화',
      textbook: '확률과 통계 심화 교재',
      publisher: '천재교육출판사',
      learningContent: '2단원 조합과확률분포',
      allocatedDuration: 180,
    },
  ];

  // 패턴 5: 실제 사용 케이스 (여러 항목)
  const pattern5: WeeklyPlan[] = [
    {
      id: '5-1',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-03',
      subject: '국어',
      textbook: '국어',
      publisher: '천재',
      learningContent: '문학 1단원',
      allocatedDuration: 90,
    },
    {
      id: '5-2',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-04',
      subject: '수학',
      textbook: '수학II',
      publisher: '비상',
      learningContent: '미분 3단원',
      allocatedDuration: 120,
    },
    {
      id: '5-3',
      userId: 'test',
      weekStartDate: '2025-11-03',
      weekEndDate: '2025-11-09',
      date: '2025-11-05',
      subject: '영어',
      textbook: '영어I',
      publisher: '능률',
      learningContent: 'Lesson 5',
      allocatedDuration: 60,
    },
  ];

  // 글자 수 제한 가이드
  const columnGuide = [
    { column: '순서', width: '40px', maxChars: '2글자', example: '1, 10' },
    { column: '과목', width: '81px', maxChars: '5글자', example: '국어, 생명과학I' },
    { column: '단원', width: '121px', maxChars: '8글자', example: '1단원, 3단원 세포' },
    { column: '쪽', width: '60.39px', maxChars: '3글자', example: '10쪽, 25p' },
    { column: '시간', width: '84px', maxChars: '5글자', example: '1시간, 90분' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-3xl font-bold mb-2">주간 계획 프린트 테이블 테스트</h1>
          <p className="text-gray-600 mb-6">
            다양한 텍스트 길이와 폰트 크기에 따른 테이블 렌더링을 비교합니다.
          </p>

          {/* 글자 수 제한 가이드 */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">📏 열별 권장 글자 수</h2>
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 p-3">열 이름</th>
                  <th className="border border-gray-300 p-3">너비</th>
                  <th className="border border-gray-300 p-3">최대 글자 수</th>
                  <th className="border border-gray-300 p-3">예시</th>
                </tr>
              </thead>
              <tbody>
                {columnGuide.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-gray-300 p-3 font-semibold">{row.column}</td>
                    <td className="border border-gray-300 p-3 text-center">{row.width}</td>
                    <td className="border border-gray-300 p-3 text-center font-medium text-blue-600">
                      {row.maxChars}
                    </td>
                    <td className="border border-gray-300 p-3 text-gray-600">{row.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 패턴 1: 기준선 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">
            📊 패턴 1: 현재 크기 (기준선)
          </h2>
          <p className="text-gray-600 mb-4">
            순서(1), 과목(국어), 단원(1단원), 시간(90분) - 가장 일반적인 케이스
          </p>
          <WeeklyPlanPrintTable
            weeklyPlans={pattern1}
            weekStartDate="2025-11-03"
            weekEndDate="2025-11-09"
          />
        </div>

        {/* 패턴 2: 짧은 텍스트 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">
            📏 패턴 2: 짧은 텍스트
          </h2>
          <p className="text-gray-600 mb-4">
            순서(2), 과목(수학), 단원(1과), 시간(60분) - 최소 텍스트
          </p>
          <WeeklyPlanPrintTable
            weeklyPlans={pattern2}
            weekStartDate="2025-11-03"
            weekEndDate="2025-11-09"
          />
        </div>

        {/* 패턴 3: 중간 텍스트 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">
            📐 패턴 3: 중간 텍스트
          </h2>
          <p className="text-gray-600 mb-4">
            과목(생명과학I), 단원(3단원 세포) - 중간 길이 텍스트
          </p>
          <WeeklyPlanPrintTable
            weeklyPlans={pattern3}
            weekStartDate="2025-11-03"
            weekEndDate="2025-11-09"
          />
        </div>

        {/* 패턴 4: 긴 텍스트 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">
            ⚠️ 패턴 4: 긴 텍스트 (오버플로우 테스트)
          </h2>
          <p className="text-gray-600 mb-4">
            과목(확률과통계심화), 단원(2단원 조합과확률분포) - 최대 길이 테스트
          </p>
          <WeeklyPlanPrintTable
            weeklyPlans={pattern4}
            weekStartDate="2025-11-03"
            weekEndDate="2025-11-09"
          />
        </div>

        {/* 패턴 5: 실제 사용 케이스 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">
            ✅ 패턴 5: 실제 사용 케이스
          </h2>
          <p className="text-gray-600 mb-4">
            여러 과목이 포함된 실제 주간 계획 예시
          </p>
          <WeeklyPlanPrintTable
            weeklyPlans={pattern5}
            weekStartDate="2025-11-03"
            weekEndDate="2025-11-09"
          />
        </div>

        {/* 결과 요약 */}
        <div className="bg-blue-50 border-l-4 border-blue-500 p-6 rounded">
          <h2 className="text-xl font-semibold mb-3">💡 권장사항</h2>
          <ul className="space-y-2 text-gray-700">
            <li>• <strong>순서:</strong> 1-2자리 숫자 권장 (최대 99까지)</li>
            <li>• <strong>과목:</strong> 5글자 이내 권장 (예: 국어, 수학, 생명과학I)</li>
            <li>• <strong>단원:</strong> 8글자 이내 권장 (예: 1단원, 3단원 세포)</li>
            <li>• <strong>쪽:</strong> 3글자 이내 권장 (예: 10쪽, 25p)</li>
            <li>• <strong>시간:</strong> 5글자 이내 권장 (예: 1시간, 90분)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
