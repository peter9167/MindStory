'use client';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SectionLoading } from '@/components/ui/section-loading';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  createDefaultStudySubject,
  loadAllStudyStatusData,
  studySubjectApi,
  validateStudySubjects
} from '@/lib/api/study-subjects';
import { timeManagementSessionsApi, TimeManagementSessionData } from '@/lib/api/sessions';
import { Download, Loader2, Plus } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import StudyStatusTable from '../StudyStatusTable';
import { SchoolTimetableSection } from './SchoolTimetableSection';

interface StudyStatusSectionProps {
  isEditMode: boolean;
  sessionId: string;
  isCompleted?: boolean;
  onHandlerReady?: (handler: ReturnType<typeof useAutoSave>) => void;
}

export default function StudyStatusSection({
  isEditMode,
  sessionId,
  isCompleted = false,
  onHandlerReady,
}: StudyStatusSectionProps) {
  // 초기 로딩 상태
  const [isInitializing, setIsInitializing] = useState(true);

  const studyHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultStudySubject,
    validate: validateStudySubjects,
    loadData: studySubjectApi.getAll,
    saveData: studySubjectApi.saveAll,
    skipInitialLoad: true
  });

  // 세션 불러오기 상태
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [availableSessions, setAvailableSessions] = useState<TimeManagementSessionData[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // 학교 시간표 저장 상태
  const [isSchoolTimetableSaving, setIsSchoolTimetableSaving] = useState(false);

  // 학교 시간표 헤더 버튼
  const [schoolTimetableHeaderButtons, setSchoolTimetableHeaderButtons] = useState<React.ReactNode>(null);

  // useCallback으로 감싸서 참조 안정화
  const handleRenderHeaderButtons = useCallback((buttons: React.ReactNode) => {
    setSchoolTimetableHeaderButtons(buttons);
  }, []);

  React.useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(studyHandler);
    }
  }, [onHandlerReady, studyHandler]);

  // 통합 데이터 로드
  useEffect(() => {
    const loadAllData = async () => {
      console.log('[StudyStatusSection] 통합 데이터 로드 시작:', {
        sessionId,
        timestamp: new Date().toISOString()
      });

      try {
        setIsInitializing(true);

        // 한 번의 API 호출로 모든 데이터 로드
        const allData = await loadAllStudyStatusData(sessionId);
        console.log('[StudyStatusSection] 통합 데이터 로드 완료:', allData);

        // handler에 데이터 주입
        studyHandler.setInitialData(allData.studySubjects);

      } catch (error) {
        console.error('[StudyStatusSection] 데이터 로드 실패:', error);
        toast.error('학습 현황 데이터를 불러오는데 실패했습니다.');
      } finally {
        setIsInitializing(false);
      }
    };

    loadAllData();
  }, [sessionId]);

  // 세션 목록 조회
  useEffect(() => {
    if (!isImportDialogOpen) return;

    const fetchSessions = async () => {
      setIsLoadingSessions(true);
      try {
        const allSessions = await timeManagementSessionsApi.getAll();
        const filtered = allSessions.filter(s => s.id !== sessionId);
        setAvailableSessions(filtered);
      } catch (error) {
          toast.error('세션 목록 조회에 실패했습니다.');
        setIsImportDialogOpen(false);
      } finally {
        setIsLoadingSessions(false);
      }
    };

    fetchSessions();
  }, [isImportDialogOpen, sessionId]);

  // 세션에서 가져오기 핸들러
  const handleImportFromSession = async () => {
    if (!selectedSessionId) return;

    setIsImporting(true);

    try {
      const sourceSubjects = await studySubjectApi.getAll(selectedSessionId);

      if (sourceSubjects.length === 0) {
        toast.error('선택한 세션에 학습 현황이 없습니다.');
        return;
      }

      sourceSubjects.forEach(subject => {
        studyHandler.addItem({
          subject: subject.subject,
          textbookName: subject.textbookName,
          publisher: subject.publisher,
          purpose: subject.purpose,
          priority: subject.priority,
          weeklyHours: subject.weeklyHours,
          learningPeriod: subject.learningPeriod,
          rolePerformance: subject.rolePerformance
        });
      });

      toast.success(`${sourceSubjects.length}개 과목을 추가했습니다.`);
      setIsImportDialogOpen(false);
      setSelectedSessionId('');
    } catch (error) {
      toast.error('세션 불러오기에 실패했습니다.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 학교 시간표 섹션 */}
      <Card className="gap-1">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                학교 시간표
              </CardTitle>
              <AutoSaveIndicator isSaving={isSchoolTimetableSaving} />
            </div>

            {schoolTimetableHeaderButtons && (
              <div className="flex items-center gap-2 w-full md:w-auto">
                {schoolTimetableHeaderButtons}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <SchoolTimetableSection
            sessionId={sessionId}
            isEditMode={isEditMode}
            onSavingChange={setIsSchoolTimetableSaving}
            renderHeaderButtons={handleRenderHeaderButtons}
          />
        </CardContent>
      </Card>

      {/* 과목별 학습 현황 */}
      <Card className="gap-1">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                과목별 학습 현황
              </CardTitle>
              <AutoSaveIndicator isSaving={studyHandler.isSaving} />
            </div>

            {isEditMode && (
              <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
                <Button
                  variant="outline"
                  onClick={() => setIsImportDialogOpen(true)}
                  className="flex items-center gap-1.5 w-full md:w-auto bg-white hover:bg-gray-50 justify-start md:justify-center"
                  size="sm"
                >
                  <Download className="h-4 w-4" />
                  <span className="text-sm">세션 불러오기</span>
                </Button>

                <Button
                  onClick={() => studyHandler.addItem()}
                  className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-sm">과목 추가</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {(isInitializing || studyHandler.isLoading) ? (
            <SectionLoading />
          ) : (
            <StudyStatusTable
              data={studyHandler.data}
              isEditMode={isEditMode}
              onUpdate={studyHandler.updateItem}
              onDelete={async (id: string) => studyHandler.deleteItem(id)}
              onReorder={studyHandler.reorderItems}
            />
          )}
        </CardContent>
      </Card>

      {/* 세션 불러오기 Dialog */}
      <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>다른 세션에서 가져오기</DialogTitle>
            <DialogDescription>
              불러올 세션을 선택하세요. 선택한 세션의 학습 현황이 현재 목록에 추가됩니다.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {isLoadingSessions ? (
              <SectionLoading />
            ) : availableSessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                불러올 세션이 없습니다.
              </div>
            ) : (
              <RadioGroup value={selectedSessionId} onValueChange={setSelectedSessionId}>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {availableSessions.map(session => (
                    <div key={session.id} className="flex items-center space-x-2">
                      <RadioGroupItem value={session.id} id={session.id} />
                      <Label
                        htmlFor={session.id}
                        className="flex-1 cursor-pointer"
                      >
                        {session.sessionName}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsImportDialogOpen(false);
                setSelectedSessionId('');
              }}
            >
              취소
            </Button>
            <Button
              onClick={handleImportFromSession}
              disabled={!selectedSessionId || isImporting}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  가져오는 중...
                </>
              ) : (
                '가져오기'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}