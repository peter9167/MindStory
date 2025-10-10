'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { studySubjectsApi, monthlyPlansApi } from '@/lib/api/time-management';
import type { StudySubject, MonthlyPlan } from '@/types/time-management';

export default function TestTimeManagement() {
  const [studySubjects, setStudySubjects] = useState<StudySubject[]>([]);
  const [monthlyPlans, setMonthlyPlans] = useState<MonthlyPlan[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // 테스트 데이터
  const [newSubject, setNewSubject] = useState('');
  const [newTextbook, setNewTextbook] = useState('');

  // 학습 현황 로드
  const loadStudySubjects = async () => {
    try {
      setIsLoading(true);
      const data = await studySubjectsApi.getAll();
      setStudySubjects(data);
      toast.success('학습 현황을 불러왔습니다.');
    } catch (error) {
      console.error('Error loading study subjects:', error);
      toast.error('로그인이 필요하거나 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 월간 계획 로드
  const loadMonthlyPlans = async () => {
    try {
      setIsLoading(true);
      const data = await monthlyPlansApi.getAll();
      setMonthlyPlans(data);
      toast.success('월간 계획을 불러왔습니다.');
    } catch (error) {
      console.error('Error loading monthly plans:', error);
      toast.error('로그인이 필요하거나 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 새 학습 현황 추가
  const addStudySubject = async () => {
    if (!newSubject.trim() || !newTextbook.trim()) {
      toast.error('과목명과 교재명을 입력해주세요.');
      return;
    }

    try {
      setIsLoading(true);
      const newData = await studySubjectsApi.create({
        subject: newSubject,
        textbook: newTextbook,
        purpose: 'API 테스트용 학습 목적',
        priority: 'MEDIUM',
        weeklyHours: 5,
        periodStartDate: new Date('2024-01-01'),
        periodEndDate: new Date('2024-12-31'),
        rolePerformance: '테스트 중',
      });
      
      setStudySubjects(prev => [...prev, newData]);
      setNewSubject('');
      setNewTextbook('');
      toast.success('학습 현황이 추가되었습니다.');
    } catch (error) {
      console.error('Error adding study subject:', error);
      toast.error('추가에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 새 월간 계획 추가
  const addMonthlyPlan = async () => {
    try {
      setIsLoading(true);
      const newData = await monthlyPlansApi.create({
        title: `테스트 계획 ${new Date().getTime()}`,
        date: new Date().toISOString().split('T')[0],
        description: 'API 테스트용 월간 계획',
        backgroundColor: 'var(--color-primary-200)',
        borderColor: 'var(--color-primary-500)',
      });
      
      setMonthlyPlans(prev => [...prev, newData]);
      toast.success('월간 계획이 추가되었습니다.');
    } catch (error) {
      console.error('Error adding monthly plan:', error);
      toast.error('추가에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 학습 현황 삭제
  const deleteStudySubject = async (id: string) => {
    try {
      setIsLoading(true);
      await studySubjectsApi.delete(id);
      setStudySubjects(prev => prev.filter(item => item.id !== id));
      toast.success('학습 현황이 삭제되었습니다.');
    } catch (error) {
      console.error('Error deleting study subject:', error);
      toast.error('삭제에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">시간관리 API 테스트</h1>
        <p className="text-gray-600">데이터베이스 연결 및 API 동작을 테스트합니다.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* 학습 현황 테스트 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>학습 현황 API 테스트</span>
              <Button 
                onClick={loadStudySubjects}
                disabled={isLoading}
                variant="outline"
                size="sm"
              >
                새로고침
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 새 항목 추가 폼 */}
            <div className="border-b pb-4">
              <div className="grid grid-cols-2 gap-2 mb-2">
                <Input
                  placeholder="과목명"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                />
                <Input
                  placeholder="교재명"
                  value={newTextbook}
                  onChange={(e) => setNewTextbook(e.target.value)}
                />
              </div>
              <Button 
                onClick={addStudySubject}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? '추가 중...' : '학습 현황 추가'}
              </Button>
            </div>

            {/* 기존 데이터 목록 */}
            <div>
              <h4 className="font-medium mb-2">현재 데이터 ({studySubjects.length}개)</h4>
              {studySubjects.length === 0 ? (
                <p className="text-gray-500 text-sm">데이터가 없습니다.</p>
              ) : (
                <div className="space-y-2">
                  {studySubjects.map((subject) => (
                    <div key={subject.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{subject.subject}</span>
                        <span className="text-gray-500 text-sm ml-2">({subject.textbook})</span>
                      </div>
                      <Button
                        onClick={() => deleteStudySubject(subject.id)}
                        disabled={isLoading}
                        variant="destructive"
                        size="sm"
                      >
                        삭제
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 월간 계획 테스트 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>월간 계획 API 테스트</span>
              <Button 
                onClick={loadMonthlyPlans}
                disabled={isLoading}
                variant="outline"
                size="sm"
              >
                새로고침
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 새 계획 추가 */}
            <div className="border-b pb-4">
              <Button 
                onClick={addMonthlyPlan}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? '추가 중...' : '월간 계획 추가'}
              </Button>
            </div>

            {/* 기존 계획 목록 */}
            <div>
              <h4 className="font-medium mb-2">현재 계획 ({monthlyPlans.length}개)</h4>
              {monthlyPlans.length === 0 ? (
                <p className="text-gray-500 text-sm">계획이 없습니다.</p>
              ) : (
                <div className="space-y-2">
                  {monthlyPlans.map((plan) => (
                    <div key={plan.id} className="p-2 bg-gray-50 rounded">
                      <div className="font-medium">{plan.title}</div>
                      <div className="text-gray-500 text-sm">
                        날짜: {new Date(plan.date).toLocaleDateString()}
                      </div>
                      {plan.dailyStudyPlan && (
                        <div className="text-blue-600 text-sm">
                          ✓ 일일 학습 계획 포함
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 로딩 오버레이 */}
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded-lg flex items-center space-x-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
            <span>처리 중...</span>
          </div>
        </div>
      )}
    </div>
  );
}