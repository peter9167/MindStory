'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  BookOpen,
  Clock,
  Calendar,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Loader2,
  Save,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { weeklyPlanRowsApi, studySubjectsApi, weeklySchedulesApi } from '@/lib/api/time-management';
import { useAutoSave } from '@/hooks/useAutoSave';
import AutoSaveIndicator from '../AutoSaveIndicator';
import TimeRangeSelectorButton from '@/components/ui/time-range-selector-button';
import DatePicker from '../../ui/date-picker';

// 공부 가능 기간 데이터 타입
export interface StudyPeriodRow {
  id: string;
  type: '가용시간' | '공부시간';
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
  totalSubjectGoal: string;
  overallSubjectGoal: string;
}

// 과목별 학습 데이터 타입
export interface SubjectStudyRow {
  id: string;
  subject: string;
  studyContent: string; // 교재명
  studyAmount: string; // 쪽/시/회
  studyTime: string;
  dailyGoal: string;
  studyDate: string; // 학습 날짜
}

// 그밖에 공부 외의 계획과 메타인지 데이터 타입
export interface StudyPlanRow {
  id: string;
  plan: string; // 계획
  expectedTime: string; // 예상시기
  focusItems: string; // 중점 사항
  achievementStrategy: string; // 달성 전략
  thingsToGiveUp: string; // 내가 버려야 할 것들
}

// 학습 로드맵 전체 데이터 타입
export interface LearningRoadmapData {
  studyPeriods: StudyPeriodRow[];
  subjectStudies: SubjectStudyRow[];
  studyPlans: StudyPlanRow[];
}

// 기본 공부 가능 기간 행 생성
const createDefaultStudyPeriodRow = (type: '가용시간' | '공부시간'): StudyPeriodRow => ({
  id: `period-${Date.now()}-${Math.random()}`,
  type,
  monday: '',
  tuesday: '',
  wednesday: '',
  thursday: '',
  friday: '',
  saturday: '',
  sunday: '',
  totalSubjectGoal: '',
  overallSubjectGoal: ''
});

// 기본 과목별 학습 행 생성
const createDefaultSubjectStudyRow = (): SubjectStudyRow => ({
  id: `subject-${Date.now()}-${Math.random()}`,
  subject: '',
  studyContent: '',
  studyAmount: '',
  studyTime: '',
  dailyGoal: '',
  studyDate: ''
});

// 기본 그밖에 공부 외의 계획과 메타인지 행 생성
const createDefaultStudyPlanRow = (): StudyPlanRow => ({
  id: `plan-${Date.now()}-${Math.random()}`,
  plan: '',
  expectedTime: '',
  focusItems: '',
  achievementStrategy: '',
  thingsToGiveUp: ''
});

// 기본 데이터
const DEFAULT_DATA: LearningRoadmapData = {
  studyPeriods: [
    createDefaultStudyPeriodRow('가용시간'),
    createDefaultStudyPeriodRow('공부시간')
  ],
  subjectStudies: [createDefaultSubjectStudyRow()],
  studyPlans: [createDefaultStudyPlanRow()]
};

interface EmbeddedLearningRoadmapProps {
  isEditMode: boolean;
  onDataChange: (data: LearningRoadmapData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function EmbeddedLearningRoadmap({ 
  isEditMode, 
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: EmbeddedLearningRoadmapProps) {
  // 전체 데이터 상태
  const [data, setData] = useState<LearningRoadmapData>(DEFAULT_DATA);
  
  // AI 생성 상태
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  
  // 로딩 상태
  const [isSaving, setIsSaving] = useState(false);

  // 자동 저장 훅
  const autoSaveStatus = useAutoSave({
    data: data,
    saveFunction: async (data: LearningRoadmapData) => {
      await handleSave();
    },
    enabled: isEditMode
  });

  // DB에서 데이터 로드
  useEffect(() => {
    loadLearningRoadmapData();
  }, []);

  // 데이터 변경 시 부모에게 알림
  useEffect(() => {
    onDataChange(data);
  }, [data, onDataChange]);

  const loadLearningRoadmapData = async () => {
    try {
      const planRows = await weeklyPlanRowsApi.getAll(sessionId);
      // ROADMAP_ 프리픽스로 저장된 데이터 찾기
      const roadmapRows = planRows.filter(row => row.weekLabel.startsWith('ROADMAP_'));
      
      if (roadmapRows.length > 0) {
        const loadedData: LearningRoadmapData = { ...data };
        
        // 공부 가능 기간 데이터 로드
        const periodsInfo = planRows.find(row => row.weekLabel === 'ROADMAP_PERIODS');
        if (periodsInfo) {
          try {
            const periodsData = JSON.parse(periodsInfo.monday || '[]');
            loadedData.studyPeriods = periodsData;
          } catch (error) {
            console.error('공부 기간 데이터 파싱 실패:', error);
          }
        }
        
        // 과목별 학습 데이터 로드
        const subjectsInfo = planRows.find(row => row.weekLabel === 'ROADMAP_SUBJECTS');
        if (subjectsInfo) {
          try {
            const subjectsData = JSON.parse(subjectsInfo.monday || '[]');
            loadedData.subjectStudies = subjectsData;
          } catch (error) {
            console.error('과목별 학습 데이터 파싱 실패:', error);
          }
        }
        
        // 구체적 공부 계획 데이터 로드
        const plansInfo = planRows.find(row => row.weekLabel === 'ROADMAP_PLANS');
        if (plansInfo) {
          try {
            const plansData = JSON.parse(plansInfo.monday || '[]');
            loadedData.studyPlans = plansData;
          } catch (error) {
            console.error('공부 계획 데이터 파싱 실패:', error);
          }
        }
        
        setData(loadedData);
        console.log('학습 로드맵 데이터 DB에서 로드 완료');
      } else {
        // 저장된 학습 로드맵이 없으면 기존 데이터를 분석해서 자동 생성
        await generateLearningRoadmapFromExistingData();
      }
    } catch (error) {
      console.error('학습 로드맵 데이터 로드 실패:', error);
      // 로드 실패 시에도 기존 데이터 분석 시도
      await generateLearningRoadmapFromExistingData();
    }
  };

  /**
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;
    
    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('학습 로드맵이 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * 기존의 학습 현황 관리와 고정 시간표 데이터를 분석하여 학습 로드맵을 자동으로 생성
   */
  const generateLearningRoadmapFromExistingData = async () => {
    try {
      console.log('기존 데이터 분석하여 학습 로드맵 자동 생성 시작...');
      
      const generatedData: LearningRoadmapData = { ...DEFAULT_DATA };
      
      // 1. 학습 현황 관리 데이터 분석
      const studySubjects = await studySubjectsApi.getAll(sessionId);
      console.log('학습 현황 관리 데이터:', studySubjects);
      
      // 2. 고정 시간표 관리 데이터 분석
      const weeklySchedules = await weeklySchedulesApi.getAll(false, sessionId);
      const planRows = await weeklyPlanRowsApi.getAll(sessionId);
      
      // 활성화된 스케줄 찾기
      const activeSchedule = weeklySchedules.find(s => s.isActive) || weeklySchedules[0];
      console.log('활성화된 고정 시간표:', activeSchedule);
      
      // 순공시간 데이터 찾기
      const netTimeRow = planRows.find(row => row.weekLabel === 'NET_TIME');
      console.log('순공시간 데이터:', netTimeRow);
      
      // 고정시간 체크 데이터 찾기
      const fixedTimeRows = planRows.filter(row => row.weekLabel.startsWith('FIX_'));
      console.log('고정시간 체크 데이터:', fixedTimeRows);
      
      // 3. 공부 가능 기간 자동 생성
      const studyPeriods: StudyPeriodRow[] = [];
      
      // 가용시간 행 생성 (고정 시간표에서 비어있는 시간대들 분석)
      if (activeSchedule && activeSchedule.timeSlots) {
        const availableTimeRow = createDefaultStudyPeriodRow('가용시간');
        availableTimeRow.monday = '08:00-22:00'; // 기본값, 추후 실제 분석으로 개선
        availableTimeRow.tuesday = '08:00-22:00';
        availableTimeRow.wednesday = '08:00-22:00';
        availableTimeRow.thursday = '08:00-22:00';
        availableTimeRow.friday = '08:00-22:00';
        availableTimeRow.saturday = '08:00-22:00';
        availableTimeRow.sunday = '08:00-22:00';
        studyPeriods.push(availableTimeRow);
      }
      
      // 공부시간 행 생성 (순공시간 데이터 활용)
      if (netTimeRow) {
        const studyTimeRow = createDefaultStudyPeriodRow('공부시간');
        // 순공시간을 시간 범위로 변환 (예: 3시간 → 19:00-22:00)
        const convertHoursToTimeRange = (hours: string) => {
          const numHours = parseInt(hours) || 0;
          if (numHours === 0) return '';
          const startHour = Math.max(19, 22 - numHours); // 저녁시간 기준
          return `${String(startHour).padStart(2, '0')}:00-22:00`;
        };
        
        studyTimeRow.monday = convertHoursToTimeRange(netTimeRow.monday || '0');
        studyTimeRow.tuesday = convertHoursToTimeRange(netTimeRow.tuesday || '0');
        studyTimeRow.wednesday = convertHoursToTimeRange(netTimeRow.wednesday || '0');
        studyTimeRow.thursday = convertHoursToTimeRange(netTimeRow.thursday || '0');
        studyTimeRow.friday = convertHoursToTimeRange(netTimeRow.friday || '0');
        studyTimeRow.saturday = convertHoursToTimeRange(netTimeRow.saturday || '0');
        studyTimeRow.sunday = convertHoursToTimeRange(netTimeRow.sunday || '0');
        studyPeriods.push(studyTimeRow);
      }
      
      generatedData.studyPeriods = studyPeriods.length > 0 ? studyPeriods : DEFAULT_DATA.studyPeriods;
      
      // 4. 과목별 학습 자동 생성 (학습 현황 관리 데이터 활용)
      if (studySubjects.data && studySubjects.data.length > 0) {
        const subjectStudies: SubjectStudyRow[] = studySubjects.data.map(subject => ({
          id: `subject-${Date.now()}-${Math.random()}`,
          subject: subject.subject || '',
          studyContent: subject.textbook || '',
          studyAmount: `주 ${subject.weeklyHours}시간`,
          studyTime: '', // 사용자가 입력할 수 있도록 비움
          dailyGoal: subject.purpose || '',
          studyDate: subject.period ? subject.period.split(' ~ ')[1] || '' : '' // 종료일 추출
        }));
        
        generatedData.subjectStudies = subjectStudies;
        console.log('생성된 과목별 학습:', subjectStudies);
      }
      
      // 5. 구체적 공부 계획은 기본값 유지 (사용자가 직접 입력)
      generatedData.studyPlans = DEFAULT_DATA.studyPlans;
      
      setData(generatedData);
      toast.success('기존 데이터를 분석하여 학습 로드맵을 자동으로 생성했습니다!');
      console.log('학습 로드맵 자동 생성 완료:', generatedData);
      
    } catch (error) {
      console.error('학습 로드맵 자동 생성 실패:', error);
      toast.error('기존 데이터 분석에 실패했습니다. 수동으로 입력해주세요.');
      setData(DEFAULT_DATA);
    }
  };

  /**
   * 공부 가능 기간 업데이트
   */
  const handleStudyPeriodUpdate = useCallback((rowId: string, field: keyof StudyPeriodRow, value: string) => {
    setData(prev => ({
      ...prev,
      studyPeriods: prev.studyPeriods.map(row => 
        row.id === rowId ? { ...row, [field]: value } : row
      )
    }));
  }, []);

  /**
   * 공부 가능 기간 행 추가
   */
  const handleAddStudyPeriod = useCallback((type: '가용시간' | '공부시간' = '가용시간') => {
    const newRow = createDefaultStudyPeriodRow(type);
    setData(prev => ({
      ...prev,
      studyPeriods: [...prev.studyPeriods, newRow]
    }));
  }, []);

  /**
   * 공부 가능 기간 행 삭제
   */
  const handleDeleteStudyPeriod = useCallback((rowId: string) => {
    setData(prev => ({
      ...prev,
      studyPeriods: prev.studyPeriods.filter(row => row.id !== rowId)
    }));
  }, []);

  /**
   * 과목별 학습 업데이트
   */
  const handleSubjectStudyUpdate = useCallback((rowId: string, field: keyof SubjectStudyRow, value: string) => {
    setData(prev => ({
      ...prev,
      subjectStudies: prev.subjectStudies.map(row => 
        row.id === rowId ? { ...row, [field]: value } : row
      )
    }));
  }, []);

  /**
   * 과목별 학습 행 추가
   */
  const handleAddSubjectStudy = useCallback(() => {
    const newRow = createDefaultSubjectStudyRow();
    setData(prev => ({
      ...prev,
      subjectStudies: [...prev.subjectStudies, newRow]
    }));
  }, []);

  /**
   * 과목별 학습 행 삭제
   */
  const handleDeleteSubjectStudy = useCallback((rowId: string) => {
    setData(prev => ({
      ...prev,
      subjectStudies: prev.subjectStudies.filter(row => row.id !== rowId)
    }));
  }, []);

  /**
   * 그밖에 공부 외의 계획과 메타인지 업데이트
   */
  const handleStudyPlanUpdate = useCallback((rowId: string, field: keyof StudyPlanRow, value: string) => {
    setData(prev => ({
      ...prev,
      studyPlans: prev.studyPlans.map(row => 
        row.id === rowId ? { ...row, [field]: value } : row
      )
    }));
  }, []);

  /**
   * 그밖에 공부 외의 계획과 메타인지 행 추가
   */
  const handleAddStudyPlan = useCallback(() => {
    const newRow = createDefaultStudyPlanRow();
    setData(prev => ({
      ...prev,
      studyPlans: [...prev.studyPlans, newRow]
    }));
  }, []);

  /**
   * 그밖에 공부 외의 계획과 메타인지 행 삭제
   */
  const handleDeleteStudyPlan = useCallback((rowId: string) => {
    setData(prev => ({
      ...prev,
      studyPlans: prev.studyPlans.filter(row => row.id !== rowId)
    }));
  }, []);


  /**
   * 전체 데이터 저장
   */
  const handleSave = useCallback(async () => {
    try {
      // 1. 기존 로드맵 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll(sessionId);
      const roadmapRows = existingRows.filter(row => row.weekLabel.startsWith('ROADMAP_'));
      
      for (const row of roadmapRows) {
        try {
          await weeklyPlanRowsApi.delete(row.id);
        } catch (deleteError) {
          console.error(`기존 로드맵 행 삭제 실패 (${row.weekLabel}):`, deleteError);
        }
      }

      // 2. 공부 가능 기간 데이터 저장 (빈 데이터 제거하여 크기 최적화)
      const cleanedPeriods = data.studyPeriods.filter(period => 
        period.type || period.monday?.trim() || period.tuesday?.trim() || 
        period.wednesday?.trim() || period.thursday?.trim() || period.friday?.trim() || 
        period.saturday?.trim() || period.sunday?.trim() || 
        period.totalSubjectGoal?.trim() || period.overallSubjectGoal?.trim()
      );

      if (cleanedPeriods.length > 0) {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'ROADMAP_PERIODS',
          monday: JSON.stringify(cleanedPeriods),
          tuesday: '',
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
      }

      // 3. 과목별 학습 데이터 저장 (빈 데이터 제거하여 크기 최적화)
      const cleanedSubjects = data.subjectStudies.filter(subject => 
        subject.subject?.trim() || subject.studyContent?.trim() || subject.studyAmount?.trim() || 
        subject.studyTime?.trim() || subject.dailyGoal?.trim() || subject.studyDate?.trim()
      );

      if (cleanedSubjects.length > 0) {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'ROADMAP_SUBJECTS',
          monday: JSON.stringify(cleanedSubjects),
          tuesday: '',
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
      }

      // 4. 구체적 공부 계획 데이터 저장 (빈 데이터 제거하여 크기 최적화)
      const cleanedPlans = data.studyPlans.filter(plan => 
        plan.review?.trim() || plan.expectedTime?.trim() || plan.focusItems?.trim() || 
        plan.dailyStrategy?.trim() || plan.mustComplete?.trim()
      );

      if (cleanedPlans.length > 0) {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'ROADMAP_PLANS',
          monday: JSON.stringify(cleanedPlans),
          tuesday: '',
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
      }

      console.log('학습 로드맵 데이터 저장 완료');
    } catch (error) {
      console.error('학습 로드맵 데이터 저장 실패:', error);
      throw error;
    }
  }, [data]);

  /**
   * 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('모든 학습 로드맵 데이터를 삭제하시겠습니까?')) {
      return;
    }
    
    try {
      // 1. DB에서 로드맵 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll(sessionId);
      const roadmapRows = existingRows.filter(row => row.weekLabel.startsWith('ROADMAP_'));
      
      for (const row of roadmapRows) {
        await weeklyPlanRowsApi.delete(row.id);
      }

      // 2. 로컬 상태 초기화
      setData(DEFAULT_DATA);
      
      toast.success('학습 로드맵 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, []);

  /**
   * AI를 사용한 학습 로드맵 자동 생성
   */
  const handleAIGenerate = useCallback(async () => {
    if (!isEditMode) return;
    
    setIsGeneratingAI(true);
    
    try {
      const response = await fetch('/api/ai/generate-learning-roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('AI 생성 요청 실패');
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'AI 생성 실패');
      }

      // AI 생성 결과를 현재 데이터 구조에 맞게 변환
      const aiData = result.data;
      
      const newData: LearningRoadmapData = {
        studyPeriods: aiData.studyPeriods.map((period: any) => ({
          id: `period-${Date.now()}-${Math.random()}`,
          type: period.type,
          monday: period.monday,
          tuesday: period.tuesday,
          wednesday: period.wednesday,
          thursday: period.thursday,
          friday: period.friday,
          saturday: period.saturday,
          sunday: period.sunday,
          totalSubjectGoal: period.totalSubjectGoal,
          overallSubjectGoal: period.overallSubjectGoal
        })),
        subjectStudies: aiData.subjectStudies.map((study: any) => ({
          id: `subject-${Date.now()}-${Math.random()}`,
          subject: study.subject,
          studyContent: study.studyContent,
          studyAmount: study.studyAmount,
          studyTime: study.studyTime,
          dailyGoal: study.dailyGoal,
          studyDate: study.studyDate
        })),
        studyPlans: aiData.studyPlans.map((plan: any) => ({
          id: `plan-${Date.now()}-${Math.random()}`,
          plan: plan.plan,
          expectedTime: plan.expectedTime,
          focusItems: plan.focusItems,
          achievementStrategy: plan.achievementStrategy,
          thingsToGiveUp: plan.thingsToGiveUp
        }))
      };

      setData(newData);
      toast.success('AI가 학습 로드맵을 생성했습니다! 필요에 따라 수정해주세요.');
      
    } catch (error) {
      console.error('AI 학습 로드맵 생성 실패:', error);
      toast.error('AI 생성에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setIsGeneratingAI(false);
    }
  }, [isEditMode]);

  return (
    <div className="space-y-6">
      {/* 전체 제어 버튼들 */}
      {isEditMode && (
        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">AI 학습 로드맵 생성</h4>
              <p className="text-sm text-gray-600">입력한 학습현황, 고정시간표, 자기관찰 등 모든 데이터를 종합 분석하여 AI가 맞춤형 학습 로드맵을 생성합니다</p>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button
              onClick={handleAIGenerate}
              disabled={isGeneratingAI}
              className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
            >
              {isGeneratingAI ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  AI 생성 중...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  AI로 자동 생성
                </>
              )}
            </Button>
            <Button
              onClick={handleReset}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
            >
              <RotateCcw className="h-4 w-4" />
              <span>초기화</span>
            </Button>
          </div>
        </div>
      )}

      {/* 공부 가능 기간 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-500 text-white">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">공부 가능 기간</h3>
                <p className="text-sm text-gray-500 font-normal">주중/주말 시간대별 학습 가능 시간을 입력해주세요</p>
              </div>
            </CardTitle>
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {isEditMode && (
                <Button
                  onClick={() => handleAddStudyPeriod()}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>시간 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">구분</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">월</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">화</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">수</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">목</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">금</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">토</TableHead>
                  <TableHead className="text-center font-semibold min-w-[80px]">일</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">전체과목 목표점수</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">전반과목 목표점수</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.studyPeriods.map((row) => (
                  <TableRow key={row.id} className="hover:bg-gray-50">
                    {/* 구분 */}
                    <TableCell className="text-center font-medium">
                      {isEditMode ? (
                        <Select
                          value={row.type}
                          onValueChange={(value: '가용시간' | '공부시간') => 
                            handleStudyPeriodUpdate(row.id, 'type', value)
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="구분 선택" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="가용시간">가용시간</SelectItem>
                            <SelectItem value="공부시간">공부시간</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className={`px-3 py-1 rounded text-sm font-medium ${
                          row.type === '가용시간' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                        }`}>
                          {row.type}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 요일별 시간 입력 */}
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                      const dayNames = {
                        monday: '월요일', tuesday: '화요일', wednesday: '수요일', 
                        thursday: '목요일', friday: '금요일', saturday: '토요일', sunday: '일요일'
                      };
                      const dayName = dayNames[day as keyof typeof dayNames];
                      
                      return (
                        <TableCell key={day}>
                          {isEditMode ? (
                            <TimeRangeSelectorButton
                              value={(row[day as keyof StudyPeriodRow] as string) || ''}
                              onChange={(timeRange) => handleStudyPeriodUpdate(row.id, day as keyof StudyPeriodRow, timeRange)}
                              placeholder="시간 선택"
                              size="sm"
                              title={`${row.type} - ${dayName}`}
                              description={`${dayName} ${row.type === '가용시간' ? '공부 가능' : '실제 공부'} 시간을 선택해주세요`}
                            />
                          ) : (
                            <div className="text-center text-sm">
                              {(row[day as keyof StudyPeriodRow] as string) || '-'}
                            </div>
                          )}
                        </TableCell>
                      );
                    })}
                    
                    {/* 목표점수 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.totalSubjectGoal}
                          onChange={(e) => handleStudyPeriodUpdate(row.id, 'totalSubjectGoal', e.target.value)}
                          placeholder="목표점수"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.totalSubjectGoal || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.overallSubjectGoal}
                          onChange={(e) => handleStudyPeriodUpdate(row.id, 'overallSubjectGoal', e.target.value)}
                          placeholder="목표점수"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.overallSubjectGoal || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => handleDeleteStudyPeriod(row.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={data.studyPeriods.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 과목별 학습 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">과목별 학습</h3>
                <p className="text-sm text-gray-500 font-normal">과목별 학습 내용과 목표를 설정해주세요</p>
              </div>
            </CardTitle>
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {isEditMode && (
                <Button
                  onClick={handleAddSubjectStudy}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">학습내용(교재명)</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">학습량(쪽/시/회)</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">학습시간</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">하루목표</TableHead>
                  <TableHead className="text-center font-semibold min-w-[130px]">학습 날짜</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.subjectStudies
                  .sort((a, b) => {
                    // 날짜가 없는 경우 맨 뒤로
                    if (!a.studyDate && !b.studyDate) return 0;
                    if (!a.studyDate) return 1;
                    if (!b.studyDate) return -1;
                    
                    // 날짜 비교 (낮은 날짜부터 높은 순서로)
                    return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                  })
                  .map((row) => (
                  <TableRow key={row.id} className="hover:bg-gray-50">
                    {/* 과목 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.subject}
                          onChange={(e) => handleSubjectStudyUpdate(row.id, 'subject', e.target.value)}
                          placeholder="과목명"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-center text-sm font-medium">
                          {row.subject || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 학습내용(교재명) */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.studyContent}
                          onChange={(e) => handleSubjectStudyUpdate(row.id, 'studyContent', e.target.value)}
                          placeholder="교재명"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.studyContent || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 학습량(쪽/시/회) */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.studyAmount}
                          onChange={(e) => handleSubjectStudyUpdate(row.id, 'studyAmount', e.target.value)}
                          placeholder="예: 50쪽"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.studyAmount || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 학습시간 */}
                    <TableCell>
                      {isEditMode ? (
                        <TimeRangeSelectorButton
                          value={row.studyTime}
                          onChange={(timeRange) => handleSubjectStudyUpdate(row.id, 'studyTime', timeRange)}
                          placeholder="시간 선택"
                          size="sm"
                          className="w-full h-9"
                          title="과목별 학습시간 선택"
                          description="해당 과목의 학습시간을 선택해주세요"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.studyTime || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 하루목표 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.dailyGoal}
                          onChange={(e) => handleSubjectStudyUpdate(row.id, 'dailyGoal', e.target.value)}
                          placeholder="목표"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.dailyGoal || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 학습 날짜 */}
                    <TableCell>
                      {isEditMode ? (
                        <DatePicker
                          value={row.studyDate}
                          onChange={(value) => handleSubjectStudyUpdate(row.id, 'studyDate', value)}
                          placeholder="날짜 선택"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.studyDate || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => handleDeleteSubjectStudy(row.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={data.subjectStudies.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 그밖에 공부 외의 계획과 메타인지 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-orange-500 text-white">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">그밖에 공부 외의 계획과 메타인지</h3>
                <p className="text-sm text-gray-500 font-normal">학습 외 계획과 메타인지 전략을 수립해주세요</p>
              </div>
            </CardTitle>
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {isEditMode && (
                <Button
                  onClick={handleAddStudyPlan}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>계획 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">계획</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">예상시기</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">중점 사항</TableHead>
                  <TableHead className="text-center font-semibold min-w-[130px]">달성 전략</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">내가 버려야 할 것들</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.studyPlans.map((row) => (
                  <TableRow key={row.id} className="hover:bg-gray-50">
                    {/* 계획 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.plan}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'plan', e.target.value)}
                          placeholder="계획"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.plan || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 예상시기 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.expectedTime}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'expectedTime', e.target.value)}
                          placeholder="예상시기"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.expectedTime || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 중점 사항 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.focusItems}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'focusItems', e.target.value)}
                          placeholder="중점 사항"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.focusItems || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 달성 전략 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.achievementStrategy}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'achievementStrategy', e.target.value)}
                          placeholder="달성 전략"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.achievementStrategy || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 내가 버려야 할 것들 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.thingsToGiveUp}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'thingsToGiveUp', e.target.value)}
                          placeholder="버려야 할 것들"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.thingsToGiveUp || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => handleDeleteStudyPlan(row.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={data.studyPlans.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}