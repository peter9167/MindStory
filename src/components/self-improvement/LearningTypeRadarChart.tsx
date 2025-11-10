'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';

/**
 * 학습 유형별 점수 데이터 타입 (4축)
 */
export interface LearningTypeScores {
  /** 행동 구간점수 */
  행동: number;
  /** 경험 구간점수 */
  경험: number;
  /** 성찰 구간점수 */
  성찰: number;
  /** 사고 구간점수 */
  사고: number;
}

interface LearningTypeRadarChartProps {
  scores: LearningTypeScores;
}

/**
 * 학습 유형 방사형 차트 컴포넌트 (원형 링 + 레이더 차트)
 */
export default function LearningTypeRadarChart({ scores }: LearningTypeRadarChartProps) {
  // T점수 상태 관리
  const [tScores, setTScores] = useState({
    환경정리: 0,
    읽기전략: 0,
    필기전략: 0,
    시간전략: 0,
    수업전략: 0,
    기억전략: 0,
    집중전략: 0,
    시험전략: 0
  });

  // 해석과 솔루션 상태 관리
  const [userInputs, setUserInputs] = useState({
    환경정리: { interpretation: '', solution: '', implemented: '', reason: '' },
    읽기전략: { interpretation: '', solution: '', implemented: '', reason: '' },
    필기전략: { interpretation: '', solution: '', implemented: '', reason: '' },
    시간전략: { interpretation: '', solution: '', implemented: '', reason: '' },
    수업전략: { interpretation: '', solution: '', implemented: '', reason: '' },
    기억전략: { interpretation: '', solution: '', implemented: '', reason: '' },
    집중전략: { interpretation: '', solution: '', implemented: '', reason: '' },
    시험전략: { interpretation: '', solution: '', implemented: '', reason: '' }
  });

  const centerX = 300;
  const centerY = 250;


  // 8개 노드의 위치와 라벨 (크기 확대)
  const nodes = [
    { angle: 0, label: '경험', x: 300, y: 70 },
    { angle: 45, label: '상상', x: 427, y: 123 },
    { angle: 90, label: '성찰', x: 480, y: 250 },
    { angle: 135, label: '분석', x: 427, y: 377 },
    { angle: 180, label: '사고', x: 300, y: 430 },
    { angle: 225, label: '결정', x: 173, y: 377 },
    { angle: 270, label: '행동', x: 120, y: 250 },
    { angle: 315, label: '개시', x: 173, y: 123 }
  ];

  // 점수를 좌표로 변환 (최대값 100 기준) - 크기 확대
  const maxRadius = 120;

  const chartPoints = [
    { x: centerX, y: centerY - (scores.경험 / 100) * maxRadius }, // 상 (구체적 경험)
    { x: centerX + (scores.행동 / 100) * maxRadius, y: centerY }, // 우 (능동적 실험)
    { x: centerX, y: centerY + (scores.사고 / 100) * maxRadius }, // 하 (추상적 개념화)
    { x: centerX - (scores.성찰 / 100) * maxRadius, y: centerY }, // 좌 (수동적 관찰)
  ];

  const pointsString = chartPoints.map(p => `${p.x},${p.y}`).join(' ');

  // 모든 점수가 입력되었는지 확인
  const isAllScoresEntered = scores.행동 > 0 && scores.경험 > 0 && scores.성찰 > 0 && scores.사고 > 0;



  return (
    <>
      <Card className="w-full shadow-lg border-0 bg-white mt-8">
        <CardContent className="flex flex-col items-center">
          {!isAllScoresEntered && (
            <div className="text-center p-8 text-gray-500">
              <p className="text-lg mb-2">📊 학습 유형 분석을 위해</p>
              <p>모든 점수를 입력해주세요</p>
              <p className="text-sm mt-2 text-gray-400">
                행동({scores.행동}), 경험({scores.경험}), 성찰({scores.성찰}), 사고({scores.사고})
              </p>
            </div>
          )}

          {isAllScoresEntered && (
            <>
              {/* SVG 차트 */}
              <div className="relative">
                <svg width="600" height="550" viewBox="0 0 600 550">
                  <defs>
                    {/* 그라디언트 정의 - MindStory 디자인 시스템 사용 */}
                    <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--color-primary-500)" />
                      <stop offset="50%" stopColor="var(--color-primary-300)" />
                      <stop offset="100%" stopColor="var(--color-primary-500)" />
                    </linearGradient>

                    {/* 화살표 마커 정의 */}
                    <marker id="arrow" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-primary-600)" />
                    </marker>
                  </defs>

                  {/* 외부 링 */}
                  <circle
                    cx="300"
                    cy="250"
                    r="180"
                    fill="none"
                    stroke="url(#ringGradient)"
                    strokeWidth="45"
                    opacity="0.8"
                  />

                  {/* 화살표들 (8개 위치) */}
                  {nodes.map((node, index) => {
                    const arrowAngle = node.angle + 22.5;
                    const rad = (arrowAngle * Math.PI) / 180;
                    const r = 180;
                    const x1 = 300 + Math.cos(rad - 0.1) * r;
                    const y1 = 250 + Math.sin(rad - 0.1) * r;
                    const x2 = 300 + Math.cos(rad + 0.1) * r;
                    const y2 = 250 + Math.sin(rad + 0.1) * r;

                    return (
                      <path
                        key={`arrow-${index}`}
                        d={`M ${x1} ${y1} A 180 180 0 0 1 ${x2} ${y2}`}
                        fill="none"
                        stroke="var(--color-primary-600)"
                        strokeWidth="2"
                        markerEnd="url(#arrow)"
                      />
                    );
                  })}

                  {/* 중앙 십자가 축 */}
                  <line x1="300" y1="130" x2="300" y2="370" stroke="rgb(156 163 175)" strokeWidth="2" />
                  <line x1="180" y1="250" x2="420" y2="250" stroke="rgb(156 163 175)" strokeWidth="2" />

                  {/* 점수 표시 */}
                  <text x="300" y="120" textAnchor="middle" className="text-base fill-gray-600">
                    {scores.경험}
                  </text>
                  <text x="430" y="255" textAnchor="middle" className="text-base fill-gray-600">
                    {scores.행동}
                  </text>
                  <text x="300" y="390" textAnchor="middle" className="text-base fill-gray-600">
                    {scores.사고}
                  </text>
                  <text x="170" y="255" textAnchor="middle" className="text-base fill-gray-600">
                    {scores.성찰}
                  </text>

                  {/* 연결된 사각형 */}
                  <polygon
                    points={pointsString}
                    fill="var(--color-primary-200)"
                    stroke="var(--color-primary-500)"
                    strokeWidth="2"
                    opacity="0.6"
                  />

                  {/* 4개 유형 라벨 */}
                  <text x="380" y="170" textAnchor="middle" className="text-base font-medium fill-gray-700">
                    발산형
                  </text>
                  <text x="380" y="330" textAnchor="middle" className="text-base font-medium fill-gray-700">
                    동화형
                  </text>
                  <text x="220" y="330" textAnchor="middle" className="text-base font-medium fill-gray-700">
                    수렴형
                  </text>
                  <text x="220" y="170" textAnchor="middle" className="text-base font-medium fill-gray-700">
                    조절형
                  </text>

                  {/* 8개 노드 (흰색 원) - 크기 확대 */}
                  {nodes.map((node, index) => (
                    <g key={index}>
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="22"
                        fill="white"
                        stroke="rgb(209 213 219)"
                        strokeWidth="2"
                      />
                      <text
                        x={node.x}
                        y={node.y + 4}
                        textAnchor="middle"
                        className="text-sm font-medium fill-gray-800"
                      >
                        {node.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

            </>
          )}
        </CardContent>
      </Card>

      {/* 종합 프로파일 */}
      {isAllScoresEntered && (
        <Card className="w-full shadow-lg border-0 bg-white mt-4">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">📝 종합 프로파일</h3>
            <Textarea
              placeholder="학습 스타일 분석 결과를 바탕으로 종합 프로파일을 작성해주세요."
              className="min-h-[120px]"
            />
          </CardContent>
        </Card>
      )}

      {/* 학습 전략 분석 테이블 */}
      {isAllScoresEntered && (
        <Card className="w-full shadow-lg border-0 bg-white mt-4">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 학습 전략 분석</h3>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {/* 테이블 헤더 */}
              <div className="bg-green-100 grid gap-2 p-3 font-semibold text-gray-800 text-sm" style={{ gridTemplateColumns: '80px 70px 120px 1fr 1fr 120px 1fr' }}>
                <div>전략</div>
                <div>T점수</div>
                <div>그래프</div>
                <div>해석</div>
                <div>솔루션</div>
                <div>실행여부</div>
                <div>이유/결과</div>
              </div>

              {/* 각 학습 전략별 행 */}
              {[
                { key: '환경정리', name: '환경정리' },
                { key: '읽기전략', name: '읽기전략' },
                { key: '필기전략', name: '필기전략' },
                { key: '시간전략', name: '시간전략' },
                { key: '수업전략', name: '수업전략' },
                { key: '기억전략', name: '기억전략' },
                { key: '집중전략', name: '집중전략' },
                { key: '시험전략', name: '시험전략' }
              ].map((item, index) => {
                const tScore = tScores[item.key as keyof typeof tScores] || 0;
                const userInput = userInputs[item.key as keyof typeof userInputs];

                return (
                  <div key={index} className="grid gap-2 p-3 border-b border-gray-100 text-sm" style={{ gridTemplateColumns: '80px 70px 120px 1fr 1fr 120px 1fr' }}>
                    <div className="font-medium text-gray-800">{item.name}</div>

                    {/* T점수 입력 */}
                    <div>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={tScore === 0 ? '' : tScore}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 0;
                          setTScores(prev => ({ ...prev, [item.key]: Math.min(100, Math.max(0, value)) }));
                        }}
                        className="w-16 h-8 text-center font-bold"
                        placeholder="점수"
                      />
                    </div>

                    {/* 그래프 */}
                    <div className="flex items-center">
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-green-500 h-3 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(tScore, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* 해석 입력 */}
                    <div>
                      <Textarea
                        value={userInput?.interpretation || ''}
                        onChange={(e) => {
                          setUserInputs(prev => ({
                            ...prev,
                            [item.key]: { ...prev[item.key as keyof typeof prev], interpretation: e.target.value }
                          }));
                        }}
                        placeholder="해석을 입력하세요..."
                        className="min-h-[60px] text-xs resize-none"
                      />
                    </div>

                    {/* 솔루션 입력 */}
                    <div>
                      <Textarea
                        value={userInput?.solution || ''}
                        onChange={(e) => {
                          setUserInputs(prev => ({
                            ...prev,
                            [item.key]: { ...prev[item.key as keyof typeof prev], solution: e.target.value }
                          }));
                        }}
                        placeholder="솔루션을 입력하세요..."
                        className="min-h-[60px] text-xs resize-none"
                      />
                    </div>

                    {/* 실행여부 선택 */}
                    <div>
                      <Select
                        value={userInput.implemented}
                        onValueChange={(value) => {
                          setUserInputs(prev => ({
                            ...prev,
                            [item.key]: { ...prev[item.key], implemented: value }
                          }));
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs w-[120px]">
                          <SelectValue placeholder="❌ 못함" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="잘함">✅ 잘함</SelectItem>
                          <SelectItem value="못함">❌ 못함</SelectItem>
                          <SelectItem value="보통">⚪ 보통</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* 이유/결과 입력 */}
                    <div>
                      <Textarea
                        value={userInput.reason}
                        onChange={(e) => {
                          setUserInputs(prev => ({
                            ...prev,
                            [item.key]: { ...prev[item.key], reason: e.target.value }
                          }));
                        }}
                        placeholder={userInput.implemented === '잘함' ? '어떤 점이 좋았는지...' :
                          userInput.implemented === '못함' ? '왜 못했는지 이유를...' :
                            '구체적인 상황을...'}
                        className="min-h-[60px] text-xs resize-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}