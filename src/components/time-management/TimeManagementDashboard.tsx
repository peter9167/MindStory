'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Clock, CheckCircle, Calendar, Trash2, Edit3 } from 'lucide-react';
import { toast } from 'sonner';
import { timeManagementSessionsApi, type TimeManagementSessionData } from '@/lib/api/time-management';

export default function TimeManagementDashboard() {
  const router = useRouter();
  const [sessions, setSessions] = useState<TimeManagementSessionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionDescription, setNewSessionDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // 세션 목록 로드
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setIsLoading(true);
      const sessionList = await timeManagementSessionsApi.getAll(); // object function ... ;;
                        // await 해서 나가서 promise 객체 없어질걸? 아마? 
      // 최신 순으로 정렬 [0, 1, 2] -> [2, 1, 0] => a - b 가 아닌 b - a 을 한 이유.
      const sortedSessions = sessionList.sort((a, b) => 
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      setSessions(sortedSessions);
    } catch (error) {
      console.error('세션 목록 로드 실패:', error);
      toast.error('세션 목록을 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 새 세션 생성
  const handleCreateSession = async () => {
    if (!newSessionName.trim()) {
      toast.error('세션명을 입력해주세요.');
      return;
    }

    try {
      setIsCreating(true);
      const newSession = await timeManagementSessionsApi.create({
        sessionName: newSessionName.trim(),
        description: newSessionDescription.trim() || undefined,
      });

      // 세션 목록 새로고침
      await loadSessions();
      
      // 다이얼로그 닫기
      setIsCreateDialogOpen(false);
      setNewSessionName('');
      setNewSessionDescription('');
      
      toast.success('새 세션이 생성되었습니다!');
      
      // 새로 생성된 세션으로 이동
      router.push(`/time-management/${newSession.id}`);
    } catch (error) {
      console.error('세션 생성 실패:', error);
      toast.error('세션 생성에 실패했습니다.');
    } finally {
      setIsCreating(false);
    }
  };

  // 세션 삭제
  const handleDeleteSession = async (sessionId: string, sessionName: string) => {
    if (!confirm(`"${sessionName}" 세션을 삭제하시겠습니까?`)) {
      return;
    }

    try {
      await timeManagementSessionsApi.delete(sessionId);
      await loadSessions();
      toast.success('세션이 삭제되었습니다.');
    } catch (error) {
      console.error('세션 삭제 실패:', error);
      toast.error('세션 삭제에 실패했습니다.');
    }
  };

  // 세션 진행률 계산
  const getSessionProgress = (session: TimeManagementSessionData) => {
    const completedSections = [
      session.timeManagementCompleted,
      session.projectPlanningCompleted,
      session.fixedScheduleCompleted,
      session.selfObservationCompleted,
      session.strategicSubjectsCompleted,
      session.learningRoadmapCompleted,
      session.monthlyPlanningCompleted,
    ].filter(Boolean).length;
    return Math.round((completedSections / 7) * 100);
  };

  // 세션 상태 텍스트 
  const getSessionStatusText = (session: TimeManagementSessionData) => {
    if (session.isCompleted) return '완료';
    const progress = getSessionProgress(session);
    if (progress === 0) return '시작 전';
    return `진행 중 (${progress}%)`;
  };

  // 세션 상태별 색상
  const getSessionStatusColor = (session: TimeManagementSessionData) => {
    if (session.isCompleted) return 'bg-green-100 text-green-800';
    const progress = getSessionProgress(session);
    if (progress === 0) return 'bg-gray-100 text-gray-800';
    return 'bg-blue-100 text-blue-800';
  };

  // 마지막 업데이트 시간 포맷팅
  const formatLastUpdated = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return '방금 전';
    if (diffInHours < 24) return `${diffInHours}시간 전`;
    if (diffInHours < 48) return '어제';
    return date.toLocaleDateString('ko-KR');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">세션 목록을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 페이지 헤더 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            시간관리 대시보드
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            체계적인 시간관리를 위한 세션을 생성하고 관리하세요
          </p>
          
          {/* 새 세션 생성 버튼 - 세션이 있을 때만 표시 */}
          {sessions.length > 0 && (
            <Button 
              size="lg" 
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => setIsCreateDialogOpen(true)}
            >
              <Plus className="h-5 w-5 mr-2" />
              새 세션 시작하기
            </Button>
          )}
        </div>

        {/* 세션 목록 */}
        <div className="max-w-4xl mx-auto">
          {sessions.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  아직 생성된 세션이 없습니다
                </h3>
                <p className="text-gray-500 mb-6">
                  첫 번째 시간관리 세션을 시작해보세요!
                </p>
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  새 세션 시작하기
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {sessions.map((session) => (
                <Card key={session.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{session.sessionName}</CardTitle>
                      {session.description && (
                        <CardDescription className="mt-1">
                          {session.description}
                        </CardDescription>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getSessionStatusColor(session)}>
                        {getSessionStatusText(session)}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteSession(session.id, session.sessionName)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      {/* 진행률 */}
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          진행률: {getSessionProgress(session)}%
                        </span>
                      </div>
                      
                      {/* 완료된 섹션 수 */}
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          완료: {[
                            session.timeManagementCompleted,
                            session.projectPlanningCompleted,
                            session.fixedScheduleCompleted,
                            session.selfObservationCompleted,
                            session.strategicSubjectsCompleted,
                            session.learningRoadmapCompleted,
                            session.monthlyPlanningCompleted,
                          ].filter(Boolean).length}/7 섹션
                        </span>
                      </div>

                      {/* 마지막 업데이트 */}
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {formatLastUpdated(session.updatedAt)}
                        </span>
                      </div>
                    </div>

                    {/* 섹션별 완료 상태 */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-2 mb-4">
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.timeManagementCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        학습 현황 {session.timeManagementCompleted ? '✓' : '○'}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.projectPlanningCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        프로젝트 계획 {session.projectPlanningCompleted ? '✓' : '○'}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.fixedScheduleCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        고정 시간표 {session.fixedScheduleCompleted ? '✓' : '○'}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.selfObservationCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        자기 관찰 {session.selfObservationCompleted ? '✓' : '○'}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.strategicSubjectsCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        전략과목 {session.strategicSubjectsCompleted ? '✓' : '○'}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.learningRoadmapCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        학습 로드맵 {session.learningRoadmapCompleted ? '✓' : '○'}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        session.monthlyPlanningCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        월간 계획 {session.monthlyPlanningCompleted ? '✓' : '○'}
                      </div>
                    </div>

                    {/* 액션 버튼 */}
                    <div className="flex justify-end">
                      <Button 
                        onClick={() => router.push(`/time-management/${session.id}`)}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Edit3 className="h-4 w-4 mr-2" />
                        {session.isCompleted ? '세션 보기' : '계속하기'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 새 세션 생성 Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>새 시간관리 세션 생성</DialogTitle>
            <DialogDescription>
              새로운 시간관리 세션을 시작합니다. 세션명과 설명을 입력해주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="sessionName" className="text-right">
                세션명 *
              </Label>
              <Input
                id="sessionName"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                className="col-span-3"
                placeholder="예: 2024년 2학기 시간관리"
                maxLength={200}
              />
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="description" className="text-right mt-2">
                설명
              </Label>
              <Textarea
                id="description"
                value={newSessionDescription}
                onChange={(e) => setNewSessionDescription(e.target.value)}
                className="col-span-3"
                placeholder="세션에 대한 간단한 설명을 입력하세요 (선택사항)"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsCreateDialogOpen(false)}
            >
              취소
            </Button>
            <Button 
              type="submit" 
              onClick={handleCreateSession}
              disabled={isCreating || !newSessionName.trim()}
            >
              {isCreating ? '생성 중...' : '세션 생성'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}