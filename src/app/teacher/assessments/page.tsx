'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer } from 'recharts';
import { categoryInfo, type CategoryKey } from '@/lib/data/assessment-questions';
import { toast } from 'sonner';

interface CategoryScores {
  timeAwareness: number;
  timeAllocation: number;
  gapTime: number;
  planDesign: number;
  selfCheck: number;
  executionControl: number;
}

interface Assessment {
  id: string;
  userId: string;
  userName: string;
  userGrade: string;
  userEmail: string;
  totalScore: number;
  categoryScores: CategoryScores;
  createdAt: string;
}

export default function TeacherAssessmentsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    try {
      const response = await fetch('/api/teacher/assessments', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setAssessments(data.assessments);
      } else {
        toast.error('진단 결과를 불러오는데 실패했습니다.');
      }
    } catch (error) {
      console.error('Error fetching assessments:', error);
      toast.error('오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAssessments = assessments.filter(
    (a) =>
      a.userName.toLowerCase().includes(search.toLowerCase()) ||
      a.userEmail.toLowerCase().includes(search.toLowerCase())
  );

  const handleViewDetail = (assessment: Assessment) => {
    setSelectedAssessment(assessment);
    setShowDetail(true);
  };

  const categories: CategoryKey[] = [
    'timeAwareness',
    'timeAllocation',
    'gapTime',
    'planDesign',
    'selfCheck',
    'executionControl',
  ];

  const radarData = selectedAssessment
    ? categories.map((cat) => ({
        category: categoryInfo[cat].name,
        score: selectedAssessment.categoryScores[cat],
        fullMark: 20,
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
      <h1 className="text-2xl font-bold text-gray-900 mb-6">학습자 진단 결과</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>검색</CardTitle>
        </CardHeader>
        <CardContent>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이름 또는 이메일로 검색..."
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>진단 결과 목록</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredAssessments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              진단 결과가 없습니다.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#3d7a5e] text-white">
                    <th className="py-3.5 px-4 text-left border-r border-gray-300">이름</th>
                    <th className="py-3.5 px-4 text-left border-r border-gray-300">이메일</th>
                    <th className="py-3.5 px-4 text-left border-r border-gray-300">학년</th>
                    <th className="py-3.5 px-4 text-center border-r border-gray-300">총점</th>
                    <th className="py-3.5 px-4 text-center border-r border-gray-300">진단일</th>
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
                      <td className="py-4 px-4 bg-white text-gray-800">{assessment.userEmail}</td>
                      <td className="py-4 px-4 bg-white text-gray-800">{assessment.userGrade}</td>
                      <td className="py-4 px-4 bg-white text-gray-800 text-center font-semibold">
                        {assessment.totalScore}/120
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedAssessment?.userName}님의 진단 결과
            </DialogTitle>
          </DialogHeader>
          {selectedAssessment && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">이메일</p>
                  <p className="font-medium">{selectedAssessment.userEmail}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">학년</p>
                  <p className="font-medium">{selectedAssessment.userGrade}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">총점</p>
                  <p className="text-2xl font-bold text-primary-600">
                    {selectedAssessment.totalScore}/120
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">진단일</p>
                  <p className="font-medium">
                    {new Date(selectedAssessment.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#cccccc" />
                    <PolarAngleAxis dataKey="category" tick={{ fill: '#666', fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 20]} tick={{ fill: '#999', fontSize: 10 }} />
                    <Radar name="점수" dataKey="score" stroke="#16a34a" fill="#16a34a" fillOpacity={0.4} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {categories.map((cat) => (
                  <div key={cat} className="p-4 border rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{categoryInfo[cat].icon}</span>
                      <span className="font-semibold">{categoryInfo[cat].name}</span>
                    </div>
                    <p className="text-2xl font-bold text-primary-600">
                      {selectedAssessment.categoryScores[cat]}/20
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
