'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  initialScores?: LearningTypeScores;
}

/**
 * 학습 유형 방사형 차트 컴포넌트 (원형 링 + 레이더 차트)
 */
export default function LearningTypeRadarChart({ initialScores }: LearningTypeRadarChartProps) {
  const [scores, setScores] = useState<LearningTypeScores>(initialScores || {
    행동: 68,
    경험: 39,
    성찰: 72,
    사고: 68
  });
  const [inputValues, setInputValues] = useState<LearningTypeScores>(scores);
  const [showInput, setShowInput] = useState(false);

  const centerX = 250;
  const centerY = 200;


  // 8개 노드의 위치와 라벨
  const nodes = [
    { angle: 0, label: '경험', x: 250, y: 50 },
    { angle: 45, label: '상상', x: 359, y: 97 },
    { angle: 90, label: '성찰', x: 400, y: 200 },
    { angle: 135, label: '분석', x: 358, y: 303 },
    { angle: 180, label: '사고', x: 250, y: 350 },
    { angle: 225, label: '결정', x: 141, y: 303 },
    { angle: 270, label: '행동', x: 100, y: 200 },
    { angle: 315, label: '개시', x: 138, y: 100 }
  ];

  // 점수를 좌표로 변환 (최대값 100 기준)
  const maxRadius = 80;

  const chartPoints = [
    { x: centerX, y: centerY - (scores.경험 / 100) * maxRadius }, // 상 (구체적 경험)
    { x: centerX + (scores.행동 / 100) * maxRadius, y: centerY }, // 우 (능동적 실험)
    { x: centerX, y: centerY + (scores.사고 / 100) * maxRadius }, // 하 (추상적 개념화)
    { x: centerX - (scores.성찰 / 100) * maxRadius, y: centerY }, // 좌 (수동적 관찰)
  ];

  const pointsString = chartPoints.map(p => `${p.x},${p.y}`).join(' ');

  const handleInputChange = (key: keyof LearningTypeScores, value: string) => {
    const numValue = parseInt(value) || 0;
    setInputValues({ ...inputValues, [key]: Math.min(100, Math.max(0, numValue)) });
  };

  const handleSubmit = () => {
    setScores(inputValues);
    setShowInput(false);
  };



  return (
    <Card className="w-full shadow-lg border-0 bg-white mt-8">
      <CardHeader className="text-center pb-4">
        <CardTitle className="text-xl font-bold mb-2 text-gray-800">
          학습 스타일 진단
        </CardTitle>
        <CardDescription className="text-sm text-gray-600">
          Kolb의 학습 사이클 모델
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col items-center">
        {/* 입력 폼 */}
        {showInput && (
          <div className="w-full max-w-md mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-semibold mb-4">점수 입력 (0-100)</h3>
            <div className="space-y-3">
              <div>
                <Label htmlFor="경험">경험 구간점수</Label>
                <Input
                  id="경험"
                  type="number"
                  min="0"
                  max="100"
                  value={inputValues.경험}
                  onChange={(e) => handleInputChange('경험', e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="행동">행동 구간점수</Label>
                <Input
                  id="행동"
                  type="number"
                  min="0"
                  max="100"
                  value={inputValues.행동}
                  onChange={(e) => handleInputChange('행동', e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="사고">사고 구간점수</Label>
                <Input
                  id="사고"
                  type="number"
                  min="0"
                  max="100"
                  value={inputValues.사고}
                  onChange={(e) => handleInputChange('사고', e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="성찰">성찰 구간점수</Label>
                <Input
                  id="성찰"
                  type="number"
                  min="0"
                  max="100"
                  value={inputValues.성찰}
                  onChange={(e) => handleInputChange('성찰', e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleSubmit} className="flex-1">적용</Button>
              <Button onClick={() => setShowInput(false)} variant="outline" className="flex-1">취소</Button>
            </div>
          </div>
        )}

        {/* 점수 수정 버튼 */}
        {!showInput && (
          <Button
            onClick={() => setShowInput(true)}
            variant="outline"
            className="mb-4"
          >
            점수 입력/수정
          </Button>
        )}
        {/* SVG 차트 */}
        <div className="relative">
          <svg width="500" height="450" viewBox="0 0 500 450">
            <defs>
              {/* 그라디언트 정의 */}
              <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="50%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>

              {/* 화살표 마커 정의 */}
              <marker id="arrow" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#047857" />
              </marker>
            </defs>

            {/* 외부 링 */}
            <circle
              cx="250"
              cy="200"
              r="150"
              fill="none"
              stroke="url(#ringGradient)"
              strokeWidth="40"
              opacity="0.8"
            />

            {/* 화살표들 (8개 위치) */}
            {nodes.map((node, index) => {
              const arrowAngle = node.angle + 22.5;
              const rad = (arrowAngle * Math.PI) / 180;
              const r = 150;
              const x1 = 250 + Math.cos(rad - 0.1) * r;
              const y1 = 200 + Math.sin(rad - 0.1) * r;
              const x2 = 250 + Math.cos(rad + 0.1) * r;
              const y2 = 200 + Math.sin(rad + 0.1) * r;

              return (
                <path
                  key={`arrow-${index}`}
                  d={`M ${x1} ${y1} A 150 150 0 0 1 ${x2} ${y2}`}
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2"
                  markerEnd="url(#arrow)"
                />
              );
            })}

            {/* 중앙 십자가 축 */}
            <line x1="250" y1="120" x2="250" y2="280" stroke="#9ca3af" strokeWidth="1" />
            <line x1="170" y1="200" x2="330" y2="200" stroke="#9ca3af" strokeWidth="1" />

            {/* 점수 표시 */}
            <text x="250" y="110" textAnchor="middle" className="text-sm fill-gray-600">
              {scores.경험}
            </text>
            <text x="340" y="205" textAnchor="middle" className="text-sm fill-gray-600">
              {scores.행동}
            </text>
            <text x="250" y="295" textAnchor="middle" className="text-sm fill-gray-600">
              {scores.사고}
            </text>
            <text x="160" y="205" textAnchor="middle" className="text-sm fill-gray-600">
              {scores.성찰}
            </text>

            {/* 연결된 사각형 */}
            <polygon
              points={pointsString}
              fill="none"
              stroke="#6b7280"
              strokeWidth="2"
            />

            {/* 4개 유형 라벨 */}
            <text x="320" y="140" textAnchor="middle" className="text-sm fill-gray-700">
              발산형
            </text>
            <text x="320" y="260" textAnchor="middle" className="text-sm fill-gray-700">
              동화형
            </text>
            <text x="180" y="260" textAnchor="middle" className="text-sm fill-gray-700">
              수렴형
            </text>
            <text x="180" y="140" textAnchor="middle" className="text-sm fill-gray-700">
              조절형
            </text>

            {/* 8개 노드 (흰색 원) - 크기 줄임: r="25" → r="18" */}
            {nodes.map((node, index) => (
              <g key={index}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="18"
                  fill="white"
                  stroke="#d1d5db"
                  strokeWidth="1"
                />
                <text
                  x={node.x}
                  y={node.y + 3}
                  textAnchor="middle"
                  className="text-xs font-medium fill-gray-800"
                >
                  {node.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* 상하 라벨 */}
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-4">
          <span className="text-blue-600 text-sm font-medium">구체적 경험</span>
        </div>
        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-4">
          <span className="text-blue-600 text-sm font-medium">추상적 개념화</span>
        </div>

        {/* 점수 요약 */}
        <div className="mt-6 w-full max-w-md">
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">경험 구간점수</div>
              <div className="text-2xl font-bold text-blue-600">{scores.경험}</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">행동 구간점수</div>
              <div className="text-2xl font-bold text-green-600">{scores.행동}</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">사고 구간점수</div>
              <div className="text-2xl font-bold text-purple-600">{scores.사고}</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">성찰 구간점수</div>
              <div className="text-2xl font-bold text-amber-600">{scores.성찰}</div>
            </div>
          </div>

          {/* 학습 유형 설명 */}
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h5 className="font-semibold text-gray-800 mb-2">학습 유형 분석</h5>
            <div className="text-sm text-gray-600 leading-relaxed">
              <p className="mb-2">• <strong>발산형</strong>: 구체적 경험 + 수동적 관찰 (상상력과 창의성)</p>
              <p className="mb-2">• <strong>동화형</strong>: 추상적 개념화 + 수동적 관찰 (이론적 모델 구축)</p>
              <p className="mb-2">• <strong>수렴형</strong>: 추상적 개념화 + 능동적 실험 (실용적 응용)</p>
              <p>• <strong>조절형</strong>: 구체적 경험 + 능동적 실험 (실행과 적응)</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}