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
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import FixedScheduleTable from './FixedScheduleTable';
import AddTimeSlotModal from './AddTimeSlotModal';
import DatePicker from '@/components/ui/date-picker';
import { TimeScheduleRow, FIXED_ROWS } from '@/types/schedule';
import { weeklySchedulesApi, weeklyPlanRowsApi } from '@/lib/api/time-management';

export default function FixedScheduleManager() {
  const router = useRouter();

  // 기간 설정 상태
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scheduleName, setScheduleName] = useState('나의 고정 시간 관리');

  // 시간표 데이터 상태
  const [scheduleData, setScheduleData] = useState<TimeScheduleRow[]>([]);
  
  // 모달 상태
  const [isAddTimeModalOpen, setIsAddTimeModalOpen] = useState(false);

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 날짜 에러 상태
  const [dateErrors, setDateErrors] = useState<{ startDate?: string; endDate?: string }>({});

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);

  // 현재 저장된 WeeklySchedule ID
  const [, setCurrentScheduleId] = useState<string | null>(null);

  /**
   * 시간 슬롯들을 시간 순서대로 정렬하는 헬퍼 함수
   */
  const sortTimeSlots = useCallback((timeSlots: TimeScheduleRow[]) => {
    return timeSlots.sort((a, b) => {
      const aStart = a.timeSlot.split('-')[0] || '';
      const bStart = b.timeSlot.split('-')[0] || '';
      return aStart.localeCompare(bStart);
    });
  }, []);

  /**
   * 전체 스케줄 데이터를 정렬하여 반환 (시간 슬롯들 먼저, 고정 행들 나중에)
   */
  const sortScheduleData = useCallback((data: TimeScheduleRow[]) => {
    const timeSlots = data.filter(row => !row.isFixed);
    const fixedRows = data.filter(row => row.isFixed);
    const sortedTimeSlots = sortTimeSlots(timeSlots);
    
    return [...sortedTimeSlots, ...fixedRows];
  }, [sortTimeSlots]);

  const initializeScheduleData = useCallback(async () => {
    setIsLoading(true);
    try {
      // 저장된 주간 스케줄 조회
      const weeklySchedules = await weeklySchedulesApi.getAll();
      
      if (weeklySchedules.length > 0) {
        // 가장 최근 활성화된 스케줄 사용
        const activeSchedule = weeklySchedules.find(s => s.isActive) || weeklySchedules[0];
        if (activeSchedule) {
          setCurrentScheduleId(activeSchedule.id);
          setScheduleName(activeSchedule.name || '나의 고정 시간 관리');
          setStartDate(new Date(activeSchedule.startDate).toISOString().split('T')[0] || '');
          setEndDate(new Date(activeSchedule.endDate).toISOString().split('T')[0] || '');

          // WeeklyPlanRow에서 체크박스 상태와 순공시간 데이터 조회
          const planRows = await weeklyPlanRowsApi.getAll();
        
          // 기존 time slots에서 scheduleData 구성
          // 시간 슬롯별로 그룹화하여 하나의 행으로 만들기
          const timeSlotMap = new Map<string, any>();
          
          activeSchedule.timeSlots.forEach(slot => {
            const timeSlotKey = `${slot.startTime}-${slot.endTime}`;
            
            if (!timeSlotMap.has(timeSlotKey)) {
              timeSlotMap.set(timeSlotKey, {
                id: `time-${slot.startTime}-${slot.endTime}`,
                timeSlot: timeSlotKey,
                isFixed: false,
                monday: '',
                tuesday: '',
                wednesday: '',
                thursday: '',
                friday: '',
                saturday: '',
                sunday: '',
                mondayChecked: false,
                tuesdayChecked: false,
                wednesdayChecked: false,
                thursdayChecked: false,
                fridayChecked: false,
                saturdayChecked: false,
                sundayChecked: false,
              });
            }
            
            const row = timeSlotMap.get(timeSlotKey);
            
            // 각 요일별로 활동과 체크 상태 설정
            // DB에서 실제로 저장된 고정시간 정보를 확인해야 함 (현재는 활동 여부로만 판단)
            switch (slot.day) {
              case 'MONDAY':
                row.monday = slot.activity;
                // TODO: DB에서 실제 고정시간 체크 상태를 가져와야 함
                row.mondayChecked = false; // 일단 false로 초기화
                break;
              case 'TUESDAY':
                row.tuesday = slot.activity;
                row.tuesdayChecked = false;
                break;
              case 'WEDNESDAY':
                row.wednesday = slot.activity;
                row.wednesdayChecked = false;
                break;
              case 'THURSDAY':
                row.thursday = slot.activity;
                row.thursdayChecked = false;
                break;
              case 'FRIDAY':
                row.friday = slot.activity;
                row.fridayChecked = false;
                break;
              case 'SATURDAY':
                row.saturday = slot.activity;
                row.saturdayChecked = false;
                break;
              case 'SUNDAY':
                row.sunday = slot.activity;
                row.sundayChecked = false;
                break;
            }
          });
          
          const timeSlotRows = Array.from(timeSlotMap.values());
          
          // WeeklyPlanRow 데이터를 기반으로 체크박스 상태 복원
          timeSlotRows.forEach(row => {
            const fixedLabel = `FIX_${row.timeSlot.replace(':', '').replace('-', '_')}`;
            const checkDataRow = planRows.find(pr => pr.weekLabel === fixedLabel);
            if (checkDataRow) {
              row.mondayChecked = checkDataRow.monday === 'CHECKED';
              row.tuesdayChecked = checkDataRow.tuesday === 'CHECKED';
              row.wednesdayChecked = checkDataRow.wednesday === 'CHECKED';
              row.thursdayChecked = checkDataRow.thursday === 'CHECKED';
              row.fridayChecked = checkDataRow.friday === 'CHECKED';
              row.saturdayChecked = checkDataRow.saturday === 'CHECKED';
              row.sundayChecked = checkDataRow.sunday === 'CHECKED';
            }
          });
        
        // 고정 행들 생성
        const fixedRows = FIXED_ROWS.map((fixedRow) => {
          const baseRow = {
            id: fixedRow.id,
            timeSlot: fixedRow.label,
            isFixed: true,
            monday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            tuesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            wednesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            thursday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            friday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            saturday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            sunday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
            mondayChecked: false,
            tuesdayChecked: false,
            wednesdayChecked: false,
            thursdayChecked: false,
            fridayChecked: false,
            saturdayChecked: false,
            sundayChecked: false,
          };
          
          // 순공시간 데이터 복원
          if (fixedRow.id === 'net-time') {
            const netTimeRow = planRows.find(pr => pr.weekLabel === 'NET_TIME');
            if (netTimeRow) {
              baseRow.monday = parseInt(netTimeRow.monday || '0');
              baseRow.tuesday = parseInt(netTimeRow.tuesday || '0');
              baseRow.wednesday = parseInt(netTimeRow.wednesday || '0');
              baseRow.thursday = parseInt(netTimeRow.thursday || '0');
              baseRow.friday = parseInt(netTimeRow.friday || '0');
              baseRow.saturday = parseInt(netTimeRow.saturday || '0');
              baseRow.sunday = parseInt(netTimeRow.sunday || '0');
            }
          }
          
          return baseRow;
        });
        
          // 정렬된 데이터 설정 (시간 슬롯들 먼저, 고정 행들 나중에)
          const allData = [...timeSlotRows, ...fixedRows];
          setScheduleData(sortScheduleData(allData));
        }
      } else {
        // 저장된 스케줄이 없으면 기본 고정 행들만 생성
        const fixedRows = FIXED_ROWS.map((fixedRow) => ({
          id: fixedRow.id,
          timeSlot: fixedRow.label,
          isFixed: true,
          monday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          tuesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          wednesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          thursday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          friday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          saturday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          sunday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
          mondayChecked: false,
          tuesdayChecked: false,
          wednesdayChecked: false,
          thursdayChecked: false,
          fridayChecked: false,
          saturdayChecked: false,
          sundayChecked: false,
        }));
        setScheduleData(fixedRows);
      }
    } catch (error) {
      console.error('스케줄 데이터 로드 실패:', error);
      // 에러 시 기본 고정 행들만 생성
      const fixedRows = FIXED_ROWS.map((fixedRow) => ({
        id: fixedRow.id,
        timeSlot: fixedRow.label,
        isFixed: true,
        monday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        tuesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        wednesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        thursday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        friday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        saturday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        sunday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
        mondayChecked: false,
        tuesdayChecked: false,
        wednesdayChecked: false,
        thursdayChecked: false,
        fridayChecked: false,
        saturdayChecked: false,
        sundayChecked: false,
      }));
      setScheduleData(fixedRows);
      toast.error('스케줄 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [sortScheduleData]);

  // 컴포넌트 마운트 시 기본 행들 생성 및 데이터 로드
  useEffect(() => {
    initializeScheduleData();
  }, [initializeScheduleData]);

  /**
   * 새로운 시간 슬롯 추가 (모달에서 시간 선택 후)
   */
  const handleAddTimeSlot = useCallback((startTime: string, endTime: string) => {
    const timeSlot = `${startTime}-${endTime}`;
    
    // 중복 시간 슬롯 체크
    const existingTimeSlot = scheduleData.find(row => 
      !row.isFixed && row.timeSlot === timeSlot
    );
    
    if (existingTimeSlot) {
      toast.error('이미 존재하는 시간 슬롯입니다.');
      return;
    }
    
    // 시간 겹침 체크 (새로운 시간이 기존 시간과 겹치는지)
    const newStartTime = new Date(`2000-01-01T${startTime}:00`);
    const newEndTime = new Date(`2000-01-01T${endTime}:00`);
    
    const conflictingSlot = scheduleData.find(row => {
      if (row.isFixed) return false;
      
      const [existingStart, existingEnd] = row.timeSlot.split('-');
      const existingStartTime = new Date(`2000-01-01T${existingStart}:00`);
      const existingEndTime = new Date(`2000-01-01T${existingEnd}:00`);
      
      // 시간 겹침 체크: (시작1 < 끝2) && (시작2 < 끝1)
      return (newStartTime < existingEndTime) && (existingStartTime < newEndTime);
    });
    
    if (conflictingSlot) {
      toast.error(`${conflictingSlot.timeSlot} 시간과 겹칩니다.`);
      return;
    }
    
    const newRow: TimeScheduleRow = {
      id: `time-${Date.now()}`,
      timeSlot,
      isFixed: false,
      monday: '',
      tuesday: '',
      wednesday: '',
      thursday: '',
      friday: '',
      saturday: '',
      sunday: '',
      mondayChecked: false,
      tuesdayChecked: false,
      wednesdayChecked: false,
      thursdayChecked: false,
      fridayChecked: false,
      saturdayChecked: false,
      sundayChecked: false,
    };
    
    // 새로운 행을 추가하고 정렬
    setScheduleData(prev => {
      const newData = [...prev, newRow];
      return sortScheduleData(newData);
    });
  }, [sortScheduleData]);

  /**
   * 시간 추가 모달 열기
   */
  const handleOpenAddTimeModal = useCallback(() => {
    setIsAddTimeModalOpen(true);
  }, []);

  /**
   * 시간표 행 업데이트
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<TimeScheduleRow>) => {
    setScheduleData(prev => {
      const updated = prev.map(row => 
        row.id === id ? { ...row, ...updatedRow } : row
      );
      // 시간 슬롯이 변경될 수 있으므로 다시 정렬
      return sortScheduleData(updated);
    });
  }, [sortScheduleData]);

  /**
   * 시간표 행 삭제
   */
  const handleDeleteRow = useCallback((id: string) => {
    setScheduleData(prev => prev.filter(row => row.id !== id));
  }, []);

  /**
   * 전체 스케줄 저장
   */
  const handleSaveSchedule = useCallback(async () => {
    if (!scheduleName.trim()) {
      toast.error('스케줄 이름을 입력해주세요.');
      return;
    }

    if (!startDate || !endDate) {
      toast.error('시작일과 종료일을 모두 입력해주세요.');
      return;
    }

    // 날짜 유효성 검사
    if (!validateDates()) {
      toast.error('날짜를 올바르게 입력해주세요.');
      return;
    }

    // 시간 슬롯 데이터 확인 (고정 행 제외)
    const timeSlots = scheduleData.filter(row => !row.isFixed);
    const emptyTimeSlots = timeSlots.filter(row => !row.timeSlot.trim());
    if (emptyTimeSlots.length > 0) {
      toast.error('모든 시간 슬롯을 입력해주세요.');
      return;
    }
    
    console.log('저장할 시간 슬롯들:', timeSlots);

    try {
      setIsLoading(true);

      // TimeScheduleRow를 TimeSlot 형식으로 변환
      const apiTimeSlots = timeSlots.flatMap(row => {
        const [startTime, endTime] = row.timeSlot.split('-');
        const days = [
          { day: 'MONDAY', activity: row.monday },
          { day: 'TUESDAY', activity: row.tuesday },
          { day: 'WEDNESDAY', activity: row.wednesday },
          { day: 'THURSDAY', activity: row.thursday },
          { day: 'FRIDAY', activity: row.friday },
          { day: 'SATURDAY', activity: row.saturday },
          { day: 'SUNDAY', activity: row.sunday }
        ];

        return days
          .filter(dayData => dayData.activity && String(dayData.activity).trim())
          .map(dayData => ({
            day: dayData.day as 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY',
            startTime: startTime?.trim() || '09:00',
            endTime: endTime?.trim() || '10:00',
            activity: String(dayData.activity),
            category: 'STUDY' as const,
            color: '#3b82f6',
            description: ''
          }));
      });

      // 1. WeeklySchedule API 호출하여 시간 슬롯 저장
      const weeklySchedule = await weeklySchedulesApi.create({
        name: scheduleName,
        startDate,
        endDate,
        timeSlots: apiTimeSlots
      } as any); // API 스키마와 프론트엔드 구조가 다르므로 any 사용

      // 2. 기존 고정시간 관련 WeeklyPlanRow 데이터 삭제 (업데이트를 위해)
      const existingPlanRows = await weeklyPlanRowsApi.getAll();
      const fixedScheduleRows = existingPlanRows.filter(row => 
        row.weekLabel.startsWith('FIX_') || row.weekLabel === 'NET_TIME'
      );
      
      for (const row of fixedScheduleRows) {
        await weeklyPlanRowsApi.delete(row.id);
      }

      // 3. WeeklyPlanRow API를 사용해서 체크박스 상태와 순공시간 저장  
      // scheduleData에서 모든 시간 슬롯(활동 여부와 관계없이)의 체크 상태 저장
      const allTimeSlots = scheduleData.filter(row => !row.isFixed);
      console.log('저장할 모든 시간 슬롯:', allTimeSlots);
      
      for (const row of allTimeSlots) {
        // 체크박스 상태가 하나라도 있으면 저장
        const hasAnyCheck = row.mondayChecked || row.tuesdayChecked || row.wednesdayChecked || 
                           row.thursdayChecked || row.fridayChecked || row.saturdayChecked || row.sundayChecked;
        
        if (hasAnyCheck) {
          try {
            console.log('체크박스 상태 저장 시도:', {
              weekLabel: `FIXED_SCHEDULE_${row.timeSlot}`,
              checks: {
                monday: row.mondayChecked,
                tuesday: row.tuesdayChecked,
                wednesday: row.wednesdayChecked,
                thursday: row.thursdayChecked,
                friday: row.fridayChecked,
                saturday: row.saturdayChecked,
                sunday: row.sundayChecked,
              }
            });
            
            await weeklyPlanRowsApi.create({
              weekLabel: `FIX_${row.timeSlot.replace(':', '').replace('-', '_')}`, // 예: "FIX_0900_1002" (20자 이내)
              monday: row.mondayChecked ? 'CHECKED' : '',
              tuesday: row.tuesdayChecked ? 'CHECKED' : '',
              wednesday: row.wednesdayChecked ? 'CHECKED' : '',
              thursday: row.thursdayChecked ? 'CHECKED' : '',
              friday: row.fridayChecked ? 'CHECKED' : '',
              saturday: row.saturdayChecked ? 'CHECKED' : '',
              sunday: row.sundayChecked ? 'CHECKED' : '',
            });
          } catch (error) {
            console.error(`시간 슬롯 ${row.timeSlot} 체크 상태 저장 실패:`, error);
            // 개별 실패해도 계속 진행
          }
        }
      }

      // 4. 순공시간 데이터 저장
      const netTimeRow = scheduleData.find(row => row.id === 'net-time');
      if (netTimeRow) {
        try {
          console.log('순공시간 저장 시도:', {
            monday: netTimeRow.monday,
            tuesday: netTimeRow.tuesday,
            wednesday: netTimeRow.wednesday,
            thursday: netTimeRow.thursday,
            friday: netTimeRow.friday,
            saturday: netTimeRow.saturday,
            sunday: netTimeRow.sunday,
          });
          
          await weeklyPlanRowsApi.create({
            weekLabel: 'NET_TIME',
            monday: String(netTimeRow.monday || 0),
            tuesday: String(netTimeRow.tuesday || 0),
            wednesday: String(netTimeRow.wednesday || 0),
            thursday: String(netTimeRow.thursday || 0),
            friday: String(netTimeRow.friday || 0),
            saturday: String(netTimeRow.saturday || 0),
            sunday: String(netTimeRow.sunday || 0),
          });
        } catch (error) {
          console.error('순공시간 저장 실패:', error);
          // 실패해도 계속 진행
        }
      }

      setCurrentScheduleId(weeklySchedule.id);
      toast.success(`고정 시간 관리가 저장되었습니다. (${apiTimeSlots.length}개 시간 슬롯)`);
      setIsEditMode(false);

    } catch (error) {
      console.error('스케줄 저장 실패:', error);
      toast.error('스케줄 저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [scheduleName, startDate, endDate, scheduleData]);

  /**
   * 스케줄 초기화
   */
  const handleReset = useCallback(() => {
    const fixedRows = FIXED_ROWS.map((fixedRow) => ({
      id: fixedRow.id,
      timeSlot: fixedRow.label,
      isFixed: true,
      monday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      tuesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      wednesday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      thursday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      friday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      saturday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      sunday: fixedRow.type === 'checkbox' ? false : fixedRow.type === 'time-select' ? 0 : 0,
      mondayChecked: false,
      tuesdayChecked: false,
      wednesdayChecked: false,
      thursdayChecked: false,
      fridayChecked: false,
      saturdayChecked: false,
      sundayChecked: false,
    }));
    
    setScheduleData(fixedRows);
    setScheduleName('나의 고정 시간 관리');
    setStartDate('');
    setEndDate('');
    setCurrentScheduleId(null);
    
    toast.success('스케줄이 초기화되었습니다.');
  }, []);

  /**
   * 이전 단계로 이동
   */
  const handlePrevToProjectPlanning = useCallback(() => {
    router.push('/project-planning');
  }, [router]);

  /**
   * 다음 단계로 이동 (자기 관찰 분석)
   */
  const handleNextToSelfObservation = useCallback(() => {
    router.push('/self-observation');
  }, [router]);

  /**
   * 날짜 유효성 검사
   */
  const validateDates = useCallback((newStartDate?: string, newEndDate?: string) => {
    const currentStartDate = newStartDate ?? startDate;
    const currentEndDate = newEndDate ?? endDate;
    const errors: { startDate?: string; endDate?: string } = {};

    if (currentStartDate && currentEndDate) {
      const start = new Date(currentStartDate);
      const end = new Date(currentEndDate);
      
      if (start > end) {
        errors.endDate = '종료일은 시작일보다 늦거나 같아야 합니다.';
      }
    }

    setDateErrors(errors);
    return Object.keys(errors).length === 0;
  }, [startDate, endDate]);

  /**
   * 시작일 변경 핸들러
   */
  const handleStartDateChange = useCallback((date: string) => {
    setStartDate(date);
    // 시작일이 변경되면 기존 에러 초기화 후 유효성 검사
    setDateErrors(prev => ({ ...prev, startDate: undefined }));
    validateDates(date, endDate);
  }, [endDate, validateDates]);

  /**
   * 종료일 변경 핸들러
   */
  const handleEndDateChange = useCallback((date: string) => {
    setEndDate(date);
    // 종료일이 변경되면 기존 에러 초기화 후 유효성 검사
    setDateErrors(prev => ({ ...prev, endDate: undefined }));
    validateDates(startDate, date);
  }, [startDate, validateDates]);

  // 통계 계산
  const getStats = useCallback(() => {
    const timeSlots = scheduleData.filter(row => !row.isFixed);
    const netTimeRow = scheduleData.find(row => row.id === 'net-time');
    
    const totalTimeSlots = timeSlots.length;
    
    // 순공시간 합계 계산
    const totalNetTime = netTimeRow ? 
      [netTimeRow.monday, netTimeRow.tuesday, netTimeRow.wednesday, netTimeRow.thursday, 
       netTimeRow.friday, netTimeRow.saturday, netTimeRow.sunday]
        .reduce((sum, time) => (sum || 0) + (typeof time === 'number' ? time : 0), 0) : 0;
    
    // 등록된 활동 수 계산 (일반 시간 슬롯에서만)
    const filledActivities = timeSlots.reduce((count, row) => {
      const activities = [row.monday, row.tuesday, row.wednesday, row.thursday, row.friday, row.saturday, row.sunday];
      return count + activities.filter(activity => activity && typeof activity === 'string' && activity.trim() !== '').length;
    }, 0);

    return { 
      totalTimeSlots, 
      filledActivities,
      totalNetTime
    };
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
                  <div>
                    <DatePicker
                      value={startDate}
                      onChange={handleStartDateChange}
                      placeholder="시작일을 선택하세요"
                      className={dateErrors.startDate ? 'border-destructive' : ''}
                    />
                    {dateErrors.startDate && (
                      <p className="text-sm text-destructive mt-1">{dateErrors.startDate}</p>
                    )}
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                    {startDate ? new Date(startDate).toLocaleDateString('ko-KR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : '입력되지 않았습니다.'}
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">종료일</label>
                {isEditMode ? (
                  <div>
                    <DatePicker
                      value={endDate}
                      onChange={handleEndDateChange}
                      placeholder="종료일을 선택하세요"
                      className={dateErrors.endDate ? 'border-destructive' : ''}
                      minDate={startDate || undefined}
                    />
                    {dateErrors.endDate && (
                      <p className="text-sm text-destructive mt-1">{dateErrors.endDate}</p>
                    )}
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                    {endDate ? new Date(endDate).toLocaleDateString('ko-KR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : '입력되지 않았습니다.'}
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-purple-50 rounded-md border border-purple-200">
                <div className="text-2xl font-bold text-purple-600">{stats.totalTimeSlots}</div>
                <div className="text-sm text-gray-600">시간 슬롯</div>
              </div>
              <div className="p-3 bg-indigo-50 rounded-md border border-indigo-200">
                <div className="text-2xl font-bold text-indigo-600">{stats.filledActivities}</div>
                <div className="text-sm text-gray-600">등록된 활동</div>
              </div>
              <div className="p-3 bg-green-50 rounded-md border border-green-200">
                <div className="text-2xl font-bold text-green-600">{stats.totalNetTime}시간</div>
                <div className="text-sm text-gray-600">총 순공시간</div>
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
                    onClick={handleOpenAddTimeModal}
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

        {/* 저장 및 다음 버튼 */}
        <div className="flex items-center space-x-4">
          {isEditMode ? (
            <Button 
              onClick={handleSaveSchedule}
              disabled={isLoading}
              className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 px-8 py-3 text-base font-medium"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              <span>{isLoading ? '저장 중...' : '고정 시간 관리 저장하기'}</span>
            </Button>
          ) : (
            <Button 
              onClick={handleNextToSelfObservation}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
            >
              <span>자기 관찰 분석</span>
              <ArrowRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>

      {/* 시간 추가 모달 */}
      <AddTimeSlotModal
        isOpen={isAddTimeModalOpen}
        onClose={() => setIsAddTimeModalOpen(false)}
        onSave={handleAddTimeSlot}
      />
    </div>
  );
}