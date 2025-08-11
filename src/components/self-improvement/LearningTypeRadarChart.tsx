'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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
 * 학습 유형 방사형 차트 컴포넌트 (순수 SVG)
 */
export default function LearningTypeRadarChart({ scores }: LearningTypeRadarChartProps) {
  
  const centerX = 300;
  const centerY = 200;
  const maxRadius = 100;
  const outerRadius = 180; // 외곽 레이블들을 위한 반지름

  // 8개 외곽 레이블 데이터 (45도씩 균등 배치)
  const outerLabels = [
    { name: '경험', angle: 0 },    // 위
    { name: '상상', angle: 45 },   // 오른쪽 위
    { name: '성찰', angle: 90 },   // 오른쪽
    { name: '분석', angle: 135 },  // 오른쪽 아래
    { name: '사고', angle: 180 },  // 아래
    { name: '결정', angle: 225 },  // 왼쪽 아래
    { name: '행동', angle: 270 },  // 왼쪽
    { name: '개시', angle: 315 }   // 왼쪽 위
  ];

  // 4개 주축 데이터 (90도씩 배치)
  const mainAxes = [
    { name: '구체적 경험', angle: 0, value: scores.경험 },
    { name: '수동적 관찰', angle: 90, value: scores.성찰 },
    { name: '추상적 개념화', angle: 180, value: scores.사고 },
    { name: '능동적 실험', angle: 270, value: scores.행동 }
  ];

  // 각도를 라디안으로 변환
  const toRadian = (angle: number) => (angle - 90) * Math.PI / 180;

  // 점수에 따른 좌표 계산
  const getCoordinates = (angle: number, value: number) => {
    const radius = (value / 100) * maxRadius;
    const radian = toRadian(angle);
    return {
      x: centerX + radius * Math.cos(radian),
      y: centerY + radius * Math.sin(radian)
    };
  };

  // 외곽 레이블 좌표 계산
  const getOuterLabelCoordinates = (angle: number) => {
    const radian = toRadian(angle);
    return {
      x: centerX + outerRadius * Math.cos(radian),
      y: centerY + outerRadius * Math.sin(radian)
    };
  };

  // 데이터 포인트들
  const dataPoints = mainAxes.map(axis => getCoordinates(axis.angle, axis.value));
  
  // 다각형 패스 생성
  const polygonPath = `M ${dataPoints.map(point => `${point.x},${point.y}`).join(' L ')} Z`;

  // 학습 유형 판단
  const getLearningStyle = () => {
    const { 행동, 경험, 성찰, 사고 } = scores;
    
    if (경험 >= 사고 && 행동 >= 성찰) {
      return { type: '적응자형', description: '구체적 경험 + 능동적 실험', color: '#22c55e' };
    } else if (경험 >= 사고 && 성찰 >= 행동) {
      return { type: '발산자형', description: '구체적 경험 + 수동적 관찰', color: '#3b82f6' };
    } else if (사고 >= 경험 && 성찰 >= 행동) {
      return { type: '동화자형', description: '추상적 개념화 + 수동적 관찰', color: '#8b5cf6' };
    } else {
      return { type: '수렴자형', description: '추상적 개념화 + 능동적 실험', color: '#f59e0b' };
    }
  };

  const learningStyle = getLearningStyle();

  return (
    <Card className="w-full shadow-lg border-0 bg-white mt-8">
      <CardHeader className="text-center pb-6">
        <CardTitle className="text-xl font-bold mb-2 text-gray-800">
          구체적 경험
        </CardTitle>
        <CardDescription className="text-right text-sm text-gray-600">
          단위 : 백분율
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col items-center">
        {/* SVG 레이더 차트 */}
        <div className="relative">
          <svg width="600" height="500" className="overflow-visible">
            {/* 그리드 라인들 (동심원) */}
            {[20, 40, 60, 80, 100].map(percent => (
              <circle
                key={percent}
                cx={centerX}
                cy={centerY}
                r={(percent / 100) * maxRadius}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            ))}

            {/* 주축 라인들 (4개) */}
            {mainAxes.map(axis => {
              const endPoint = getCoordinates(axis.angle, 100);
              return (
                <line
                  key={axis.name}
                  x1={centerX}
                  y1={centerY}
                  x2={endPoint.x}
                  y2={endPoint.y}
                  stroke="#e5e7eb"
                  strokeWidth="1"
                />
              );
            })}

            {/* 데이터 다각형 */}
            <path
              d={polygonPath}
              fill={learningStyle.color}
              fillOpacity="0.3"
              stroke={learningStyle.color}
              strokeWidth="3"
            />

            {/* 데이터 포인트들 */}
            {dataPoints.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r="6"
                fill={learningStyle.color}
                stroke="#ffffff"
                strokeWidth="2"
              />
            ))}

            {/* 4개 주축 레이블 */}
            {mainAxes.map(axis => {
              const labelPoint = getCoordinates(axis.angle, 115);
              return (
                <text
                  key={axis.name}
                  x={labelPoint.x}
                  y={labelPoint.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="text-sm font-semibold fill-gray-700"
                  style={{ fontSize: '13px' }}
                >
                  {axis.name}
                </text>
              );
            })}

            {/* 8개 외곽 레이블들 */}
            {outerLabels.map((label, index) => {
              const position = getOuterLabelCoordinates(label.angle);
              return (
                <g key={index}>
                  <circle
                    cx={position.x}
                    cy={position.y}
                    r="25"
                    fill="white"
                    stroke="#22c55e"
                    strokeWidth="2"
                  />
                  <text
                    x={position.x}
                    y={position.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="text-sm font-medium fill-gray-700"
                    style={{ fontSize: '13px' }}
                  >
                    {label.name}
                  </text>
                </g>
              );
            })}

            {/* 퍼센트 표시 */}
            {[20, 40, 60, 80, 100].map(percent => (
              <text
                key={percent}
                x={centerX + 5}
                y={centerY - (percent / 100) * maxRadius}
                className="text-xs fill-gray-400"
                style={{ fontSize: '10px' }}
              >
                {percent}%
              </text>
            ))}
          </svg>
        </div>

        {/* 결과 요약 */}
        <div className="mt-6 w-full max-w-md">
          <div className="text-center p-6 bg-gradient-to-r from-green-50 to-yellow-50 rounded-xl border border-green-200">
            <h4 className="text-xl font-bold text-gray-800 mb-2">
              나의 학습유형: <span style={{ color: learningStyle.color }}>{learningStyle.type}</span>
            </h4>
            <p className="text-gray-600 text-sm">
              {learningStyle.description}
            </p>
          </div>
          
          {/* 점수 요약 */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">행동 구간점수</div>
              <div className="text-2xl font-bold text-green-600">{scores.행동}</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">경험 구간점수</div>
              <div className="text-2xl font-bold text-blue-600">{scores.경험}</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">성찰 구간점수</div>
              <div className="text-2xl font-bold text-purple-600">{scores.성찰}</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="text-sm text-gray-600">사고 구간점수</div>
              <div className="text-2xl font-bold text-amber-600">{scores.사고}</div>
            </div>
          </div>

          {/* 학습 스타일 설명 */}
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h5 className="font-semibold text-gray-800 mb-2">{learningStyle.type} 특징</h5>
            <div className="text-sm text-gray-600 leading-relaxed">
              {learningStyle.type === '적응자형' && (
                <p>• 구체적인 경험을 통해 학습하며, 즉시 실행에 옮기는 것을 선호합니다.<br/>
                   • 새로운 경험에 개방적이고, 직관적 문제해결을 잘합니다.</p>
              )}
              {learningStyle.type === '발산자형' && (
                <p>• 구체적 상황을 다양한 관점에서 관찰하고 분석하는 것을 선호합니다.<br/>
                   • 브레인스토밍과 아이디어 생성에 뛰어나며, 사람들과의 협력을 중시합니다.</p>
              )}
              {learningStyle.type === '동화자형' && (
                <p>• 이론적 모델과 추상적 개념을 통해 학습하는 것을 선호합니다.<br/>
                   • 논리적 분석과 체계적 접근을 중시하며, 깊이 있는 사고를 추구합니다.</p>
              )}
              {learningStyle.type === '수렴자형' && (
                <p>• 이론을 실제 문제 해결에 응용하는 것을 선호합니다.<br/>
                   • 기술적 과제와 실무적 응용에 뛰어나며, 효율적인 해결책을 찾습니다.</p>
              )}
            </div>
          </div>
        </div>

        {/* 하단 제목 */}
        <div className="mt-6 text-center">
          <div className="inline-block px-4 py-2 bg-green-100 border-2 border-green-500 rounded-full">
            <span className="text-lg font-bold text-gray-800">추상적 개념화</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}