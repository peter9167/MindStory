'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell } from 'recharts';
import { abilityInfo, learningStyles, type AbilityKey, type LearningStyleKey } from '@/lib/data/cognitive-questions';
import { toast } from 'sonner';

interface AbilityScores {
  vocabulary: number;
  comprehension: number;
  perceptualRepresentation: number;
  numeracy: number;
  spatialPerception: number;
  spatialReasoning: number;
  academicAttitude: number;
}

interface CognitiveAssessment {
  id: string;
  userId: string;
  userName: string;
  userSchool: string;
  userEmail: string;
  groupName: string;
  abilityScores: AbilityScores;
  learningStyle: LearningStyleKey;
  answers: number[];
  createdAt: string;
}

export default function TeacherCognitiveAssessmentsPage() {
  const [assessments, setAssessments] = useState<CognitiveAssessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState<CognitiveAssessment | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    try {
      const response = await fetch('/api/teacher/cognitive-assessments', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setAssessments(data.assessments);
      } else {
        toast.error('인지학습 검사 결과를 불러오는데 실패했습니다.');
      }
    } catch (error) {
      console.error('Error fetching cognitive assessments:', error);
      toast.error('오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAssessments = assessments.filter(
    (a) =>
      a.userName.toLowerCase().includes(search.toLowerCase()) ||
      a.userEmail.toLowerCase().includes(search.toLowerCase()) ||
      a.userSchool.toLowerCase().includes(search.toLowerCase())
  );

  const handleViewDetail = (assessment: CognitiveAssessment) => {
    setSelectedAssessment(assessment);
    setShowDetail(true);
  };

  const abilities: AbilityKey[] = [
    'vocabulary',
    'comprehension',
    'perceptualRepresentation',
    'numeracy',
    'spatialPerception',
    'spatialReasoning',
    'academicAttitude',
  ];

  const radarData = selectedAssessment
    ? abilities.map((ability) => ({
        ability: abilityInfo[ability].name,
        score: selectedAssessment.abilityScores[ability],
        fullMark: 72,
      }))
    : [];

  const barData = selectedAssessment
    ? abilities.map((ability) => ({
        name: abilityInfo[ability].name,
        score: selectedAssessment.abilityScores[ability],
        percentage: Math.round((selectedAssessment.abilityScores[ability] / 72) * 100),
        color: abilityInfo[ability].color,
      }))
    : [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">인지학습유형 검사 결과</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>검색</CardTitle>
        </CardHeader>
        <CardContent>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이름, 학교 또는 이메일로 검색..."
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>검사 결과 목록</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredAssessments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              검사 결과가 없습니다.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#3d7a5e] text-white">
                    <th className="py-3.5 px-4 text-left border-r border-gray-300">이름</th>
                    <th className="py-3.5 px-4 text-left border-r border-gray-300">학교</th>
                    <th className="py-3.5 px-4 text-left border-r border-gray-300">그룹</th>
                    <th className="py-3.5 px-4 text-center border-r border-gray-300">학습유형</th>
                    <th className="py-3.5 px-4 text-center border-r border-gray-300">검사일</th>
                    <th className="py-3.5 px-4 text-center">상세보기</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssessments.map((assessment) => (
                    <tr
                      key={assessment.id}
                      className="border-b border-gray-300 hover:bg-primary-50/30"
                    >
                      <td className="py-4 px-4 bg-white text-gray-800">{assessment.userName}</td>
                      <td className="py-4 px-4 bg-white text-gray-800">{assessment.userSchool}</td>
                      <td className="py-4 px-4 bg-white text-gray-800">{assessment.groupName}</td>
                      <td className="py-4 px-4 bg-white text-gray-800 text-center">
                        <span
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium"
                          style={{
                            backgroundColor: learningStyles[assessment.learningStyle].color + '20',
                            color: learningStyles[assessment.learningStyle].color,
                          }}
                        >
                          <span>{learningStyles[assessment.learningStyle].icon}</span>
                          <span>{assessment.learningStyle}</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 bg-white text-gray-800 text-center">
                        {new Date(assessment.createdAt).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="py-4 px-4 bg-white text-gray-800 text-center">
                        <Button
                          size="sm"
                          onClick={() => handleViewDetail(assessment)}
                        >
                          보기
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Modal */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedAssessment?.userName}님의 인지학습유형 검사 결과
            </DialogTitle>
          </DialogHeader>
          {selectedAssessment && (
            <div className="space-y-6">
              {/* 기본 정보 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">이메일</p>
                  <p className="font-medium">{selectedAssessment.userEmail}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">학교</p>
                  <p className="font-medium">{selectedAssessment.userSchool}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">학습유형</p>
                  <div className="flex items-center gap-2">
                    <span className="text-3xl">{learningStyles[selectedAssessment.learningStyle].icon}</span>
                    <div>
                      <p className="font-bold text-lg">{selectedAssessment.learningStyle}</p>
                      <p className="text-sm text-gray-600">
                        {learningStyles[selectedAssessment.learningStyle].subtitle}
                      </p>
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">검사일</p>
                  <p className="font-medium">
                    {new Date(selectedAssessment.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
              </div>

              {/* 학습유형 설명 */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-bold mb-2">학습유형 특징</h3>
                <p className="text-sm text-gray-700 mb-3">
                  {learningStyles[selectedAssessment.learningStyle].description}
                </p>
                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <h4 className="font-semibold text-sm mb-1">주요 특징</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {learningStyles[selectedAssessment.learningStyle].features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-1">
                          <span>•</span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-1">추천 전략</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {learningStyles[selectedAssessment.learningStyle].strategies.map((strategy, idx) => (
                        <li key={idx} className="flex items-start gap-1">
                          <span>→</span>
                          <span>{strategy}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* 레이더 차트 */}
              <div>
                <h3 className="font-bold mb-3">인지능력 프로필</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#cccccc" />
                      <PolarAngleAxis dataKey="ability" tick={{ fill: '#666', fontSize: 11 }} />
                      <PolarRadiusAxis angle={90} domain={[0, 72]} tick={{ fill: '#999', fontSize: 9 }} />
                      <Radar name="점수" dataKey="score" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.4} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 바 차트 */}
              <div>
                <h3 className="font-bold mb-3">인지능력별 점수</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} layout="vertical">
                      <XAxis type="number" domain={[0, 72]} tick={{ fill: '#666', fontSize: 10 }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: '#666', fontSize: 11 }}
                        width={70}
                      />
                      <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                        {barData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 인지능력 카드 */}
              <div className="grid md:grid-cols-2 gap-3">
                {abilities.map((ability) => {
                  const score = selectedAssessment.abilityScores[ability];
                  const percentage = Math.round((score / 72) * 100);
                  const info = abilityInfo[ability];

                  return (
                    <div key={ability} className="p-4 border rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{info.icon}</span>
                        <div className="flex-1">
                          <span className="font-semibold">{info.name}</span>
                          <p className="text-xs text-gray-600">{info.description}</p>
                        </div>
                        <span className="text-xl font-bold" style={{ color: info.color }}>
                          {percentage}%
                        </span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all duration-500"
                          style={{ width: `${percentage}%`, backgroundColor: info.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
