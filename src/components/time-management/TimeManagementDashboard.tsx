'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import DatePicker from '@/components/ui/date-picker';
import { SectionLoading } from '@/components/ui/section-loading';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { timeManagementSessionsApi, type TimeManagementSessionData } from '@/lib/api/time-management';
import { Calendar, CheckCircle, Edit3, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

// 섹션 목록 정의
const SECTION_LIST = [
  { id: 'timeManagement', name: '1. 개인 학습자의 공부 현황' },
  { id: 'projectPlanning', name: '2. 프로젝트 계획 수립' },
  { id: 'fixedSchedule', name: '3. 고정 시간표 관리' },
  { id: 'selfObservation', name: '4. 자기 관찰 분석 활동' },
  { id: 'strategicSubjects', name: '5. 전략과목 선정' },
  { id: 'learningRoadmap', name: '6. 학습 로드맵' },
  { id: 'monthlyPlanning', name: '7. 월간 계획 수립' },
] as const;

export default function TimeManagementDashboard() {
  const router = useRouter();
  const [sessions, setSessions] = useState<TimeManagementSessionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionDescription, setNewSessionDescription] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [enabledSections, setEnabledSections] = useState<string[]>(
    SECTION_LIST.map(s => s.id)
  );
  const [isCreating, setIsCreating] = useState(false);

  // 편집 관련 state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<TimeManagementSessionData | null>(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editSessionDescription, setEditSessionDescription] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [isEditing, setIsEditing] = useState(false);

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
    // 필수 필드 검증
    if (!newSessionName.trim()) {
      toast.error('세션명을 입력해주세요.');
      return;
    }

    if (!newSessionDescription.trim()) {
      toast.error('목표를 입력해주세요.');
      return;
    }

    if (!newStartDate) {
      toast.error('시작일을 선택해주세요.');
      return;
    }

    if (!newEndDate) {
      toast.error('종료일을 선택해주세요.');
      return;
    }

    // 활성화할 섹션 최소 1개 이상 체크
    if (enabledSections.length === 0) {
      toast.error('활성화할 섹션을 최소 1개 이상 선택해주세요.');
      return;
    }

    try {
      setIsCreating(true);

      // 활성화되지 않은 섹션들을 disabledSections로 변환
      const allSectionIds = SECTION_LIST.map(s => s.id);
      const disabledSections = allSectionIds.filter(id => !enabledSections.includes(id));

      const newSession = await timeManagementSessionsApi.create({
        sessionName: newSessionName.trim(),
        description: newSessionDescription.trim(),
        startDate: newStartDate,
        endDate: newEndDate,
        disabledSections: disabledSections.length > 0 ? disabledSections : undefined,
      });

      // 세션 목록 새로고침
      await loadSessions();

      // 다이얼로그 닫기
      setIsCreateDialogOpen(false);
      setNewSessionName('');
      setNewSessionDescription('');
      setNewStartDate('');
      setNewEndDate('');
      setEnabledSections(SECTION_LIST.map(s => s.id));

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

  // 세션 편집
  const handleEditSession = async () => {
    if (!editSessionName.trim()) {
      toast.error('세션명을 입력해주세요.');
      return;
    }

    if (!editingSession) return;

    try {
      setIsEditing(true);
      await timeManagementSessionsApi.update(editingSession.id, {
        sessionName: editSessionName.trim(),
        description: editSessionDescription.trim() || undefined,
        startDate: editStartDate || undefined,
        endDate: editEndDate || undefined,
      });

      // 세션 목록 새로고침
      await loadSessions();

      // 다이얼로그 닫기
      setIsEditDialogOpen(false);
      setEditingSession(null);
      setEditSessionName('');
      setEditSessionDescription('');
      setEditStartDate('');
      setEditEndDate('');

      toast.success('세션이 수정되었습니다!');
    } catch (error) {
      console.error('세션 수정 실패:', error);
      toast.error('세션 수정에 실패했습니다.');
    } finally {
      setIsEditing(false);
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
    const allSections = [
      { id: 'timeManagement', completed: session.timeManagementCompleted },
      { id: 'projectPlanning', completed: session.projectPlanningCompleted },
      { id: 'fixedSchedule', completed: session.fixedScheduleCompleted },
      { id: 'selfObservation', completed: session.selfObservationCompleted },
      { id: 'strategicSubjects', completed: session.strategicSubjectsCompleted },
      { id: 'learningRoadmap', completed: session.learningRoadmapCompleted },
      { id: 'monthlyPlanning', completed: session.monthlyPlanningCompleted },
    ];

    // 비활성화된 섹션 제외
    const disabledSections = session.disabledSections || [];
    const activeSections = allSections.filter(s => !disabledSections.includes(s.id));
    const completedCount = activeSections.filter(s => s.completed).length;

    return activeSections.length > 0
      ? Math.round((completedCount / activeSections.length) * 100)
      : 0;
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
    return 'bg-primary-100 text-primary-800';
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
        <SectionLoading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-6 md:py-8 pb-16">
        {/* 페이지 헤더 */}
        <div className="text-center mb-6 md:mb-8">
          <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">
            시간관리 대시보드
          </h1>
          <p className="text-sm md:text-lg text-gray-600 mb-4 md:mb-6">
            체계적인 시간관리를 위한 세션을 생성하고 관리하세요
          </p>

          {/* 새 세션 생성 버튼 - 세션이 있을 때만 표시 */}
          {sessions.length > 0 && (
            <Button
              size="lg"
              className="bg-primary-600 hover:bg-primary-600 text-white w-full md:w-auto"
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
                <h3 className="text-base md:text-lg font-medium text-gray-900 mb-2">
                  아직 생성된 세션이 없습니다
                </h3>
                <p className="text-sm md:text-base text-gray-500 mb-6">
                  첫 번째 시간관리 세션을 시작해보세요!
                </p>
                <Button
                  onClick={() => setIsCreateDialogOpen(true)}
                  className="bg-primary-600 hover:bg-primary-600 text-white w-full md:w-auto"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  새 세션 시작하기
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:gap-6">
              {sessions.map((session) => (
                <Card key={session.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between space-y-3 md:space-y-0 pb-3">
                    <div className="flex-1">
                      <CardTitle className="text-lg md:text-xl">{session.sessionName}</CardTitle>
                      {session.description && (
                        <CardDescription className="mt-1 text-sm">
                          {session.description}
                        </CardDescription>
                      )}
                      {(session.startDate || session.endDate) && (
                        <div className="mt-2 text-xs md:text-sm text-gray-500">
                          {session.startDate && session.endDate
                            ? `${session.startDate} ~ ${session.endDate}`
                            : session.startDate || session.endDate}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={getSessionStatusColor(session)}>
                        {getSessionStatusText(session)}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingSession(session);
                          setEditSessionName(session.sessionName);
                          setEditSessionDescription(session.description || '');
                          setEditStartDate(session.startDate || '');
                          setEditEndDate(session.endDate || '');
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                        title="삭제"
                        onClick={() => handleDeleteSession(session.id, session.sessionName)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* 진행률 바 */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs md:text-sm font-medium text-gray-700">
                          진행 단계: {(() => {
                            const allSections = [
                              { id: 'timeManagement', completed: session.timeManagementCompleted },
                              { id: 'projectPlanning', completed: session.projectPlanningCompleted },
                              { id: 'fixedSchedule', completed: session.fixedScheduleCompleted },
                              { id: 'selfObservation', completed: session.selfObservationCompleted },
                              { id: 'strategicSubjects', completed: session.strategicSubjectsCompleted },
                              { id: 'learningRoadmap', completed: session.learningRoadmapCompleted },
                              { id: 'monthlyPlanning', completed: session.monthlyPlanningCompleted },
                            ];
                            const disabledSections = session.disabledSections || [];
                            const activeSections = allSections.filter(s => !disabledSections.includes(s.id));
                            const completedCount = activeSections.filter(s => s.completed).length;
                            return `${completedCount}/${activeSections.length}`;
                          })()}
                        </span>
                        <span className="text-xs md:text-sm text-gray-500">
                          {getSessionProgress(session)}%
                        </span>
                      </div>
                      <Progress value={getSessionProgress(session)} className="h-2" />
                    </div>

                    {/* 마지막 업데이트 */}
                    <div className="flex items-center text-xs md:text-sm text-gray-500 mb-4">
                      <Calendar className="h-4 w-4 mr-1.5" />
                      {formatLastUpdated(session.updatedAt)}
                    </div>

                    {/* 섹션별 완료 상태 - 간단한 체크리스트 */}
                    <div className="space-y-1.5 mb-4">
                      {[
                        { id: 'timeManagement', name: '학습 현황', completed: session.timeManagementCompleted },
                        { id: 'projectPlanning', name: '프로젝트 계획', completed: session.projectPlanningCompleted },
                        { id: 'fixedSchedule', name: '고정 시간표', completed: session.fixedScheduleCompleted },
                        { id: 'selfObservation', name: '자기 관찰', completed: session.selfObservationCompleted },
                        { id: 'strategicSubjects', name: '전략과목', completed: session.strategicSubjectsCompleted },
                        { id: 'learningRoadmap', name: '학습 로드맵', completed: session.learningRoadmapCompleted },
                        { id: 'monthlyPlanning', name: '월간 계획', completed: session.monthlyPlanningCompleted },
                      ].map((section, idx) => {
                        const isDisabled = (session.disabledSections || []).includes(section.id);
                        return (
                          <div key={idx} className="flex items-center text-sm">
                            {isDisabled ? (
                              <div className="h-4 w-4 mr-2 flex-shrink-0 flex items-center justify-center">
                                <div className="h-2 w-2 bg-gray-400 rounded-full" />
                              </div>
                            ) : section.completed ? (
                              <CheckCircle className="h-4 w-4 text-green-600 mr-2 flex-shrink-0" />
                            ) : (
                              <div className="h-4 w-4 rounded-full border-2 border-gray-300 mr-2 flex-shrink-0" />
                            )}
                            <span className={isDisabled ? 'text-gray-400 line-through' : section.completed ? 'text-gray-700' : 'text-gray-500'}>
                              {section.name}
                              {isDisabled && <span className="ml-2 text-xs">(비활성화)</span>}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* 작업 버튼 */}
                    <div className="flex justify-end pt-2 border-t">
                      <Button
                        onClick={() => router.push(`/time-management/${session.id}`)}
                        className="bg-primary-600 hover:bg-primary-600 text-white w-full md:w-auto"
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
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] p-2 sm:p-4 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">새 시간관리 세션 생성</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              새로운 시간관리 세션을 시작합니다. 세션명과 설명을 입력해주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 sm:gap-4 py-2 sm:py-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="sessionName" className="text-xs sm:text-sm font-semibold sm:text-right">
                세션명 *
              </Label>
              <Input
                id="sessionName"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                className="sm:col-span-3 !h-7 sm:!h-8 !min-h-7 !max-h-7 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                placeholder="예: 2024년 2학기 시간관리"
                maxLength={200}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 sm:items-start gap-2 sm:gap-4">
              <Label htmlFor="description" className="text-xs sm:text-sm font-semibold sm:text-right sm:mt-2">
                목표 *
              </Label>
              <Input
                id="description"
                value={newSessionDescription}
                onChange={(e) => setNewSessionDescription(e.target.value)}
                className="sm:col-span-3 !h-7 sm:!h-8 !min-h-7 !max-h-7 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                placeholder="세션에 대한 간단한 목표를 입력하세요."
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 sm:items-center gap-2 sm:gap-4">
              <Label className="text-xs sm:text-sm font-semibold sm:text-right">
                해당 기간 *
              </Label>
              <div className="sm:col-span-3 flex flex-col sm:flex-row gap-2">
                <DatePicker
                  value={newStartDate}
                  onChange={setNewStartDate}
                  placeholder="시작일"
                  className="w-full sm:flex-1 !h-7 sm:!h-8 !min-h-7 !max-h-7 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm"
                />
                <span className="hidden sm:inline self-center text-gray-500 text-xs sm:text-sm">~</span>
                <DatePicker
                  value={newEndDate}
                  onChange={setNewEndDate}
                  placeholder="종료일"
                  className="w-full sm:flex-1 !h-7 sm:!h-8 !min-h-7 !max-h-7 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm"
                  minDate={newStartDate ? new Date(newStartDate) : undefined}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 sm:items-start gap-2 sm:gap-4">
              <Label className="text-xs sm:text-sm font-semibold sm:text-right sm:mt-2">
                활성화할 섹션 *
              </Label>
              <div className="sm:col-span-3 space-y-1 sm:space-y-2">
                <p className="text-[10px] sm:text-xs text-gray-500 mb-1 sm:mb-2">
                  진행할 섹션을 최소 1개 이상 선택하세요 (기본: 모두 선택)
                </p>
                {SECTION_LIST.map((section) => (
                  <div key={section.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`enable-${section.id}`}
                      checked={enabledSections.includes(section.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setEnabledSections([...enabledSections, section.id]);
                        } else {
                          setEnabledSections(enabledSections.filter(id => id !== section.id));
                        }
                      }}
                    />
                    <label
                      htmlFor={`enable-${section.id}`}
                      className="text-xs sm:text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {section.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-1 sm:gap-2 pt-2 sm:pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateDialogOpen(false)}
              className="w-full sm:w-auto !h-7 sm:!h-8 !min-h-7 !max-h-7 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm"
            >
              취소
            </Button>
            <Button
              type="submit"
              onClick={handleCreateSession}
              disabled={
                isCreating ||
                !newSessionName.trim() ||
                !newSessionDescription.trim() ||
                !newStartDate ||
                !newEndDate ||
                enabledSections.length === 0
              }
              className="w-full sm:w-auto !h-7 sm:!h-8 !min-h-7 !max-h-7 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm bg-secondary-600 hover:bg-secondary-700"
            >
              {isCreating ? '생성 중...' : '세션 생성'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 세션 편집 Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>세션 편집</DialogTitle>
            <DialogDescription>
              세션명과 목표를 수정할 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="editSessionName" className="text-right">
                세션명 *
              </Label>
              <Input
                id="editSessionName"
                value={editSessionName}
                onChange={(e) => setEditSessionName(e.target.value)}
                className="col-span-3"
                placeholder="예: 2024년 2학기 시간관리"
                maxLength={200}
              />
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="editDescription" className="text-right mt-2">
                목표
              </Label>
              <Input
                id="editDescription"
                value={editSessionDescription}
                onChange={(e) => setEditSessionDescription(e.target.value)}
                className="col-span-3"
                placeholder="세션에 대한 간단한 목표를 입력하세요."
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">
                해당 기간
              </Label>
              <div className="col-span-3 flex gap-2">
                <DatePicker
                  value={editStartDate}
                  onChange={setEditStartDate}
                  placeholder="시작일"
                  className="flex-1"
                />
                <span className="self-center text-gray-500">~</span>
                <DatePicker
                  value={editEndDate}
                  onChange={setEditEndDate}
                  placeholder="종료일"
                  className="flex-1"
                  minDate={editStartDate ? new Date(editStartDate) : undefined}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              취소
            </Button>
            <Button
              type="submit"
              onClick={handleEditSession}
              disabled={isEditing || !editSessionName.trim()}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              {isEditing ? '저장 중...' : '저장'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
