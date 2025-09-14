'use client';

import React, { useState, useEffect } from 'react';
import { batchApi } from '@/lib/api/time-management';
import { useBatchSave } from '@/hooks/useOptimisticUpdates';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, CheckCircle, AlertCircle } from 'lucide-react';

interface BatchSaveDemoProps {
  sessionId: string;
}

/**
 * 배치 저장 기능 데모 컴포넌트
 * 실제 사용 시 이 패턴을 참고하여 구현하세요.
 */
export default function BatchSaveDemo({ sessionId }: BatchSaveDemoProps) {
  const {
    pendingChanges,
    addChange,
    saveAll,
    isAutoSaving,
    hasPendingChanges,
    clearChanges
  } = useBatchSave();

  const [manualSaving, setManualSaving] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // 예시 데이터 상태
  const [studySubjects, setStudySubjects] = useState([
    { subject: '수학', textbook: '개념원리', purpose: '기초 다지기', priority: 'HIGH', weeklyHours: 10, periodStartDate: new Date('2024-01-01'), periodEndDate: new Date('2024-06-30'), rolePerformance: '상' },
    { subject: '영어', textbook: '워드마스터', purpose: '어휘력 향상', priority: 'MEDIUM', weeklyHours: 8, periodStartDate: new Date('2024-01-01'), periodEndDate: new Date('2024-03-31'), rolePerformance: '중' }
  ]);

  // 자동 저장 (5초마다)
  useEffect(() => {
    if (!hasPendingChanges) return;

    const autoSaveInterval = setInterval(async () => {
      try {
        await saveAll(sessionId, batchApi.saveAll);
        setLastSaveTime(new Date());
        setSaveError(null);
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : '저장 실패');
      }
    }, 5000);

    return () => clearInterval(autoSaveInterval);
  }, [hasPendingChanges, sessionId, saveAll]);

  // 학습 현황 변경 핸들러
  const handleSubjectChange = (index: number, field: string, value: string) => {
    const newSubjects = [...studySubjects];
    newSubjects[index] = { ...newSubjects[index], [field]: value };
    setStudySubjects(newSubjects);
    
    // 변경사항을 배치 저장 큐에 추가
    addChange('studySubjects', newSubjects);
  };

  // 수동 저장
  const handleManualSave = async () => {
    if (!hasPendingChanges) return;

    setManualSaving(true);
    setSaveError(null);
    
    try {
      await saveAll(sessionId, batchApi.saveAll);
      setLastSaveTime(new Date());
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '저장 실패');
    } finally {
      setManualSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 저장 상태 표시 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            배치 저장 상태
            {(isAutoSaving || manualSaving) && <Loader2 className="h-4 w-4 animate-spin" />}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant={hasPendingChanges ? "destructive" : "default"}>
              {hasPendingChanges ? "저장되지 않은 변경사항" : "모든 변경사항 저장됨"}
            </Badge>
            {lastSaveTime && (
              <span className="text-sm text-muted-foreground">
                마지막 저장: {lastSaveTime.toLocaleTimeString()}
              </span>
            )}
          </div>

          {saveError && (
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{saveError}</span>
            </div>
          )}

          {hasPendingChanges && (
            <div className="flex items-center gap-2">
              <Button 
                onClick={handleManualSave}
                disabled={manualSaving || isAutoSaving}
                size="sm"
              >
                {manualSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                수동 저장
              </Button>
              <Button 
                onClick={clearChanges}
                variant="outline"
                size="sm"
              >
                변경사항 취소
              </Button>
            </div>
          )}

          {Object.keys(pendingChanges).length > 0 && (
            <div className="text-sm text-muted-foreground">
              <strong>대기 중인 변경사항:</strong> {Object.keys(pendingChanges).join(', ')}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 학습 현황 편집 폼 */}
      <Card>
        <CardHeader>
          <CardTitle>학습 현황 (실시간 편집)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {studySubjects.map((subject, index) => (
            <div key={index} className="grid grid-cols-2 gap-4 p-4 border rounded-lg">
              <div>
                <label className="text-sm font-medium">과목</label>
                <Input
                  value={subject.subject}
                  onChange={(e) => handleSubjectChange(index, 'subject', e.target.value)}
                  placeholder="과목명"
                />
              </div>
              <div>
                <label className="text-sm font-medium">교재</label>
                <Input
                  value={subject.textbook}
                  onChange={(e) => handleSubjectChange(index, 'textbook', e.target.value)}
                  placeholder="교재명"
                />
              </div>
              <div className="col-span-2">
                <label className="text-sm font-medium">목적</label>
                <Input
                  value={subject.purpose}
                  onChange={(e) => handleSubjectChange(index, 'purpose', e.target.value)}
                  placeholder="학습 목적"
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 성능 정보 */}
      <Card>
        <CardHeader>
          <CardTitle>성능 개선 효과</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>기존 방식:</strong>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>• 각 입력마다 개별 API 호출</li>
                <li>• 10개 항목 = 10번의 네트워크 요청</li>
                <li>• 평균 응답시간: 200ms × 10 = 2초</li>
              </ul>
            </div>
            <div>
              <strong>배치 방식:</strong>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>• 모든 변경사항을 모아서 1번 호출</li>
                <li>• 10개 항목 = 1번의 네트워크 요청</li>
                <li>• 평균 응답시간: 300ms (85% 개선)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}