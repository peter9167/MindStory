'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar,
  Save,
  Clock,
  Plus,
  Edit,
  Eye,
  ArrowLeft,
  RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import FixedScheduleTable from './FixedScheduleTable';
import { TimeScheduleRow } from '@/types/schedule';

// 기본 시간 슬롯들
const DEFAULT_TIME_SLOTS = [
  '07:00-08:00', '08:00-09:00', '09:00-10:00', '10:00-11:00',
  '11:00-12:00', '12:00-13:00', '13:00-14:00', '14:00-15:00',
  '15:00-16:00', '16:00-17:00', '17:00-18:00', '18:00-19:00',
  '19:00-20:00', '20:00-21:00', '21:00-22:00', '22:00-23:00'
];

export default function FixedScheduleManager() {
  const router = useRouter();

  // 기간 설정 상태
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scheduleName, setScheduleName] = useState('나의 고정 시간 관리');

  // 시간표 데이터 상태
  const [scheduleData, setScheduleData] = useState<TimeScheduleRow[]>([]);

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 컴포넌트 마운트 시 기본 시간 슬롯 생성
  useEffect(() => {
    if (scheduleData.length === 0) {
      const defaultRows = DEFAULT_TIME_SLOTS.map((timeSlot, index) => ({
        id: `time-${index}`,
        timeSlot,
        monday: '',
        tuesday: '',
        wednesday: '',
        thursday: '',
        friday: '',
        saturday: '',
        sunday: ''
      }));
      setScheduleData(defaultRows);
    }
  }, [scheduleData.length]);

  // 로컬 스토리지에서 데이터 로드
  useEffect(() => {
    const savedData = localStorage.getItem('fixed-schedule-table');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setScheduleData(parsedData.scheduleData || []);
        setScheduleName(parsedData.scheduleName || '나의 고정 시간 관리');
        setStartDate(parsedData.startDate || '');
        setEndDate(parsedData.endDate || '');
      } catch (error) {
        console.error('저장된 스케줄을 불러오는데 실패했습니다:', error);
      }
    }
  }, []);

  /**
   * 새로운 시간 슬롯 추가
   */
  const handleAddTimeSlot = useCallback(() => {
    const newRow: TimeScheduleRow = {
      id: `time-${Date.now()}`,
      timeSlot: '',
      monday: '',
      tuesday: '',
      wednesday: '',
      thursday: '',
      friday: '',
      saturday: '',
      sunday: ''
    };
    setScheduleData(prev => [...prev, newRow]);
  }, []);

  /**
   * 시간표 행 업데이트
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<TimeScheduleRow>) => {
    setScheduleData(prev => 
      prev.map(row => 
        row.id === id ? { ...row, ...updatedRow } : row
      )
    );
  }, []);

  /**
   * 시간표 행 삭제
   */
  const handleDeleteRow = useCallback((id: string) => {
    setScheduleData(prev => prev.filter(row => row.id !== id));
  }, []);

  /**
   * 전체 스케줄 저장
   */
  const handleSaveSchedule = useCallback(() => {
    if (!scheduleName.trim()) {
      toast.error('스케줄 이름을 입력해주세요.');
      return;
    }

    if (!startDate || !endDate) {
      toast.error('시작일과 종료일을 모두 입력해주세요.');
      return;
    }

    if (new Date(startDate) >= new Date(endDate)) {
      toast.error('종료일은 시작일보다 늦어야 합니다.');
      return;
    }

    // 빈 시간 슬롯 체크
    const emptyTimeSlots = scheduleData.filter(row => !row.timeSlot.trim());
    if (emptyTimeSlots.length > 0) {
      toast.error('모든 시간 슬롯을 입력해주세요.');
      return;
    }

    const dataToSave = {
      scheduleName,
      startDate,
      endDate,
      scheduleData,
      updatedAt: new Date().toISOString()
    };

    localStorage.setItem('fixed-schedule-table', JSON.stringify(dataToSave));
    
    toast.success(`고정 시간 관리가 저장되었습니다. (${scheduleData.length}개 시간 슬롯)`);
    setIsEditMode(false);
  }, [scheduleName, startDate, endDate, scheduleData]);

  /**
   * 스케줄 초기화
   */
  const handleReset = useCallback(() => {
    const defaultRows = DEFAULT_TIME_SLOTS.map((timeSlot, index) => ({
      id: `time-${index}`,
      timeSlot,
      monday: '',
      tuesday: '',
      wednesday: '',
      thursday: '',
      friday: '',
      saturday: '',
      sunday: ''
    }));
    
    setScheduleData(defaultRows);
    setScheduleName('나의 고정 시간 관리');
    setStartDate('');
    setEndDate('');
    
    localStorage.removeItem('fixed-schedule-table');
    
    toast.success('스케줄이 초기화되었습니다.');
  }, []);

  /**
   * 이전 단계로 이동
   */
  const handlePrevToProjectPlanning = useCallback(() => {
    router.push('/project-planning');
  }, [router]);

  // 통계 계산
  const getStats = useCallback(() => {
    const totalSlots = scheduleData.length;
    const filledActivities = scheduleData.reduce((count, row) => {
      const activities = [row.monday, row.tuesday, row.wednesday, row.thursday, row.friday, row.saturday, row.sunday];
      return count + activities.filter(activity => activity && activity.trim() !== '').length;
    }, 0);

    return { totalSlots, filledActivities };
  }, [scheduleData]);

  const stats = getStats();

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 */}
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-4">
          시간관리
        </Badge>
        <div className="flex items-center justify-center mb-4 space-x-4">
          <h1 className="text-3xl font-bold text-gray-900">
            고정 시간 관리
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
        <p className="text-gray-600 max-w-2xl mx-auto">
          주간 고정 시간표를 작성하여 규칙적인 생활 패턴을 만들어보세요.
        </p>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 일정한 시간대에 고정적으로 수행할 활동들을 계획하여 규칙적인 생활 리듬을 구축할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 주간 단위의 반복적인 일정을 체계적으로 관리하여 시간 활용의 효율성을 높일 수 있다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-pink-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                목표 기간을 설정하고, 각 시간대별로 요일마다 수행할 고정 활동을 입력하여 주간 시간표를 완성한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 기본 정보 설정 카드 */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-purple-500 text-white">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">기본 정보</h3>
              <p className="text-sm text-gray-500 font-normal">스케줄 이름과 목표 기간을 설정합니다</p>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 스케줄 이름 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full" />
              <h4 className="font-medium text-gray-800">스케줄 이름</h4>
            </div>
            {isEditMode ? (
              <Input
                placeholder="예: 2024년 1학기 고정 시간표"
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                {scheduleName || '입력되지 않았습니다.'}
              </div>
            )}
          </div>

          {/* 목표 기간 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full" />
              <h4 className="font-medium text-gray-800">목표 기간</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">시작일</label>
                {isEditMode ? (
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                    {startDate || '입력되지 않았습니다.'}
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">종료일</label>
                {isEditMode ? (
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                    {endDate || '입력되지 않았습니다.'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 통계 정보 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <h4 className="font-medium text-gray-800">현재 진행 상황</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 bg-purple-50 rounded-md border">
                <div className="text-2xl font-bold text-purple-600">{stats.totalSlots}</div>
                <div className="text-sm text-gray-600">시간 슬롯</div>
              </div>
              <div className="p-3 bg-green-50 rounded-md border">
                <div className="text-2xl font-bold text-green-600">{stats.filledActivities}</div>
                <div className="text-sm text-gray-600">등록된 활동</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-8">
        {/* 고정 시간표 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-blue-500 text-white">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">주간 고정 시간표</h3>
                  <p className="text-sm text-gray-500 font-normal">각 시간대별로 요일마다 수행할 활동을 입력하세요</p>
                </div>
              </CardTitle>
              {isEditMode && (
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>초기화</span>
                  </Button>
                  <Button
                    onClick={handleAddTimeSlot}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
                    size="sm"
                  >
                    <Plus className="h-4 w-4" />
                    <span>시간 추가</span>
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <FixedScheduleTable
              data={scheduleData}
              isEditMode={isEditMode}
              onUpdate={handleUpdateRow}
              onDelete={handleDeleteRow}
            />
          </CardContent>
        </Card>
      </div>

      {/* 페이지 하단 버튼들 */}
      <div className="flex justify-between items-center mt-8">
        {/* 이전 버튼 */}
        <Button 
          onClick={handlePrevToProjectPlanning}
          variant="outline"
          className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>프로젝트 계획</span>
        </Button>

        {/* 저장 버튼 - Edit 모드에서만 표시 */}
        {isEditMode ? (
          <Button 
            onClick={handleSaveSchedule}
            className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 px-8 py-3 text-base font-medium"
          >
            <Save className="h-5 w-5" />
            <span>고정 시간 관리 저장하기</span>
          </Button>
        ) : (
          <div className="w-[200px]" />
        )}
      </div>
    </div>
  );
}