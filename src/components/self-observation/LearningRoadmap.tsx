'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
  Save,
  Edit,
  Eye,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { weeklyPlanRowsApi } from '@/lib/api/time-management';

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
  studyRange: string; // 학습범위/요일
}

// 구체적 공부 내용 계획 데이터 타입
export interface StudyPlanRow {
  id: string;
  review: string; // 재심
  expectedTime: string; // 예상시기
  focusItems: string; // 증점집무사항
  dailyStrategy: string; // 당일전략
  mustComplete: string; // 나가버어야할것들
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
  studyRange: ''
});

// 기본 구체적 공부 내용 계획 행 생성
const createDefaultStudyPlanRow = (): StudyPlanRow => ({
  id: `plan-${Date.now()}-${Math.random()}`,
  review: '',
  expectedTime: '',
  focusItems: '',
  dailyStrategy: '',
  mustComplete: ''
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

export default function LearningRoadmap() {
  const router = useRouter();
  
  // Edit/View 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);
  
  // 전체 데이터 상태
  const [data, setData] = useState<LearningRoadmapData>(DEFAULT_DATA);

  // DB에서 데이터 로드
  useEffect(() => {
    loadLearningRoadmapData();
  }, []);

  const loadLearningRoadmapData = async () => {
    try {
      const planRows = await weeklyPlanRowsApi.getAll();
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
      }
    } catch (error) {
      console.error('학습 로드맵 데이터 로드 실패:', error);
      
      // DB 로드 실패시 localStorage 백업 사용
      const savedData = localStorage.getItem('learning-roadmap-data');
      if (savedData) {
        try {
          const parsedData = JSON.parse(savedData);
          setData(parsedData);
          console.log('localStorage에서 백업 데이터 로드 완료');
        } catch (error) {
          console.error('localStorage 데이터 로드 실패:', error);
        }
      }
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
   * 구체적 공부 내용 계획 업데이트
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
   * 구체적 공부 내용 계획 행 추가
   */
  const handleAddStudyPlan = useCallback(() => {
    const newRow = createDefaultStudyPlanRow();
    setData(prev => ({
      ...prev,
      studyPlans: [...prev.studyPlans, newRow]
    }));
  }, []);

  /**
   * 구체적 공부 내용 계획 행 삭제
   */
  const handleDeleteStudyPlan = useCallback((rowId: string) => {
    setData(prev => ({
      ...prev,
      studyPlans: prev.studyPlans.filter(row => row.id !== rowId)
    }));
  }, []);

  /**
   * 전체 데이터 저장 (DB + localStorage)
   */
  const handleSave = useCallback(async () => {
    try {
      // 1. 기존 로드맵 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll();
      const roadmapRows = existingRows.filter(row => row.weekLabel.startsWith('ROADMAP_'));
      
      for (const row of roadmapRows) {
        try {
          await weeklyPlanRowsApi.delete(row.id);
          console.log(`기존 로드맵 행 삭제 성공: ${row.weekLabel}`);
        } catch (deleteError) {
          console.error(`기존 로드맵 행 삭제 실패 (${row.weekLabel}):`, deleteError);
        }
      }

      // 2. 공부 가능 기간 데이터 저장
      if (data.studyPeriods && data.studyPeriods.length > 0) {
        await weeklyPlanRowsApi.create({
          weekLabel: 'ROADMAP_PERIODS',
          monday: JSON.stringify(data.studyPeriods),
        });
        console.log('공부 가능 기간 데이터 저장 완료');
      }

      // 3. 과목별 학습 데이터 저장
      if (data.subjectStudies && data.subjectStudies.length > 0) {
        await weeklyPlanRowsApi.create({
          weekLabel: 'ROADMAP_SUBJECTS',
          monday: JSON.stringify(data.subjectStudies),
        });
        console.log('과목별 학습 데이터 저장 완료');
      }

      // 4. 구체적 공부 계획 데이터 저장
      if (data.studyPlans && data.studyPlans.length > 0) {
        await weeklyPlanRowsApi.create({
          weekLabel: 'ROADMAP_PLANS',
          monday: JSON.stringify(data.studyPlans),
        });
        console.log('구체적 공부 계획 데이터 저장 완료');
      }

      // 5. localStorage 백업도 유지
      const dataToSave = {
        ...data,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('learning-roadmap-data', JSON.stringify(dataToSave));
      
      toast.success('학습 로드맵이 저장되었습니다.');
      console.log('학습 로드맵 DB 저장 완료');
    } catch (error) {
      console.error('학습 로드맵 저장 실패:', error);
      
      // 실패시에도 localStorage에는 백업 저장
      try {
        const dataToSave = {
          ...data,
          updatedAt: new Date().toISOString()
        };
        localStorage.setItem('learning-roadmap-data', JSON.stringify(dataToSave));
        toast.error('DB 저장에 실패했지만 로컬에 백업되었습니다.');
      } catch (localError) {
        console.error('localStorage 백업 저장 실패:', localError);
        toast.error('저장에 실패했습니다.');
      }
    }
  }, [data]);

  /**
   * 학습 로드맵 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    try {
      // 1. DB에서 로드맵 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll();
      const roadmapRows = existingRows.filter(row => row.weekLabel.startsWith('ROADMAP_'));
      
      for (const row of roadmapRows) {
        await weeklyPlanRowsApi.delete(row.id);
      }

      // 2. 로컬 상태 초기화
      setData(DEFAULT_DATA);
      
      // 3. localStorage도 삭제
      localStorage.removeItem('learning-roadmap-data');
      
      toast.success('학습 로드맵 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 */}
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-4">
          학습 로드맵
        </Badge>
        <div className="flex items-center justify-center mb-4 space-x-4">
          <h1 className="text-3xl font-bold text-gray-900">
            학습 로드맵
          </h1>
          {/* View/Edit 토글 버튼 */}
          <Button
            onClick={() => setIsEditMode(!isEditMode)}
            variant="outline"
            size="sm"
            className="flex items-center space-x-2"
          >
            {isEditMode ? (
              <>
                <Eye className="h-4 w-4" />
                <span>View</span>
              </>
            ) : (
              <>
                <Edit className="h-4 w-4" />
                <span>Edit</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 특정 기간 활용 가능한 공부 시간을 파악할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 특정 기간 동안 학습할 분량의 과제와 목표를 정한다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                ① 고정 시간 조사 자료를 통해 공부 가능 시간을 조사한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ② 과목별 교재에서 학습해야 할 학습량을 스단원(중단원) 중심으로 기록한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ③ 활용 시간과 하루 목표를 정한 후 학습 날짜와 요일을 지정한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ④ 활동 후 소감을 적고 의견을 나눈다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 공부 가능 기간 */}
      <Card className="mb-8">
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
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => (
                      <TableCell key={day}>
                        {isEditMode ? (
                          <Input
                            value={row[day as keyof StudyPeriodRow] as string}
                            onChange={(e) => handleStudyPeriodUpdate(row.id, day as keyof StudyPeriodRow, e.target.value)}
                            placeholder="시간"
                            className="text-center h-9"
                          />
                        ) : (
                          <div className="text-center text-sm">
                            {(row[day as keyof StudyPeriodRow] as string) || '-'}
                          </div>
                        )}
                      </TableCell>
                    ))}
                    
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
      <Card className="mb-8">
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
                  <TableHead className="text-center font-semibold min-w-[130px]">학습범위/요일</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.subjectStudies.map((row) => (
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
                        <Input
                          value={row.studyTime}
                          onChange={(e) => handleSubjectStudyUpdate(row.id, 'studyTime', e.target.value)}
                          placeholder="예: 2시간"
                          className="text-center h-9"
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
                    
                    {/* 학습범위/요일 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.studyRange}
                          onChange={(e) => handleSubjectStudyUpdate(row.id, 'studyRange', e.target.value)}
                          placeholder="범위/요일"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.studyRange || '-'}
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

      {/* 구체적 공부 내용 계획 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-orange-500 text-white">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">구체적 공부 내용 계획</h3>
                <p className="text-sm text-gray-500 font-normal">세부적인 학습 계획을 수립해주세요</p>
              </div>
            </CardTitle>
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
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[100px]">재심</TableHead>
                  <TableHead className="text-center font-semibold min-w-[120px]">예상시기</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">중점 집무사항</TableHead>
                  <TableHead className="text-center font-semibold min-w-[130px]">당일전략</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">나가버어야 할 것들</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.studyPlans.map((row) => (
                  <TableRow key={row.id} className="hover:bg-gray-50">
                    {/* 재심 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.review}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'review', e.target.value)}
                          placeholder="재심사항"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.review || '-'}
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
                    
                    {/* 중점 집무사항 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.focusItems}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'focusItems', e.target.value)}
                          placeholder="중점사항"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.focusItems || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 당일전략 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.dailyStrategy}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'dailyStrategy', e.target.value)}
                          placeholder="당일전략"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.dailyStrategy || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 나가버어야 할 것들 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={row.mustComplete}
                          onChange={(e) => handleStudyPlanUpdate(row.id, 'mustComplete', e.target.value)}
                          placeholder="완료해야 할 것들"
                          className="h-9"
                        />
                      ) : (
                        <div className="text-sm">
                          {row.mustComplete || '-'}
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

      {/* 페이지 하단 네비게이션 버튼들 */}
      <div className="flex justify-between items-center mt-8">
        {/* 이전 버튼 */}
        <Button 
          onClick={() => router.push('/strategic-subject-selection')}
          variant="outline"
          className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>전략과목 선정</span>
        </Button>

        {/* 저장 및 다음 버튼 */}
        <div className="flex items-center space-x-4">
          {isEditMode ? (
            <div className="flex items-center space-x-4">
              <Button 
                onClick={handleReset}
                variant="outline"
                className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
              >
                <RotateCcw className="h-4 w-4" />
                <span>초기화</span>
              </Button>
              <Button 
                onClick={handleSave}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 px-8 py-3 text-base font-medium"
              >
                <Save className="h-5 w-5" />
                <span>학습 로드맵 저장하기</span>
              </Button>
            </div>
          ) : (
            <Button 
              onClick={() => router.push('/monthly-planning')}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
            >
              <span>월간 계획 세우기</span>
              <ArrowRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}