'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar,
  Clock,
  Plus,
  RotateCcw,
  Save,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import FixedScheduleTable from '../../schedule/FixedScheduleTable';
import AddTimeSlotModal from '../../schedule/AddTimeSlotModal';
import DatePicker from '@/components/ui/date-picker';
import AutoSaveIndicator from '../AutoSaveIndicator';
import { useAutoSave } from '@/hooks/useAutoSave';
import { TimeScheduleRow, FIXED_ROWS } from '@/types/schedule';
import { weeklySchedulesApi, weeklyPlanRowsApi } from '@/lib/api/time-management';

interface FixedScheduleData {
  scheduleName: string;
  startDate: string;
  endDate: string;
  scheduleRows: TimeScheduleRow[];
}

interface FixedScheduleSectionProps {
  isEditMode: boolean;
  onDataChange: (data: FixedScheduleData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function FixedScheduleSection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: FixedScheduleSectionProps) {
  // 기간 설정 상태
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scheduleName, setScheduleName] = useState('');

  // 시간표 데이터 상태
  const [scheduleData, setScheduleData] = useState<TimeScheduleRow[]>([]);
  
  // 모달 상태
  const [isAddTimeModalOpen, setIsAddTimeModalOpen] = useState(false);

  // 날짜 에러 상태
  const [dateErrors, setDateErrors] = useState<{ startDate?: string; endDate?: string }>({});

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 현재 저장된 WeeklySchedule ID
  const [currentScheduleId, setCurrentScheduleId] = useState<string | null>(null);

  // 전체 데이터 결합
  const allData = {
    scheduleName,
    startDate,
    endDate,
    scheduleRows: scheduleData
  };

  // 자동 저장 훅 - 모든 필드에 대한 포괄적 자동 저장
  const autoSaveStatus = useAutoSave({
    data: allData,
    saveFunction: async (data: FixedScheduleData) => {
      console.log('고정 시간표 자동 저장 시작:', data);
      
      // 날짜 유효성 검사
      if (data.startDate && data.endDate) {
        const startDate = new Date(data.startDate);
        const endDate = new Date(data.endDate);
        
        if (startDate > endDate) {
          console.warn('시작일이 종료일보다 뒤에 있어 자동 저장을 건너뜁니다.');
          return;
        }
      }
      
      // 1. WeeklySchedule 저장 (스케줄 기본 정보가 있는 경우)
      if (data.scheduleName && data.startDate && data.endDate) {
        // TimeScheduleRow를 TimeSlot 형식으로 변환
        const timeSlots = data.scheduleRows
          .filter(row => !row.isFixed && row.timeSlot.includes('-'))
          .flatMap(row => {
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

        const schedulePayload = {
          name: data.scheduleName,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          isActive: true,
          sessionId: sessionId,
          timeSlots
        };
        
        const newSchedule = await weeklySchedulesApi.create(schedulePayload);
        setCurrentScheduleId(newSchedule.id);
      }

      // 2. WeeklyPlanRow 저장 (체크박스 상태와 순공시간)
      // 기존 고정시간 관련 데이터 삭제 (저장할 데이터가 있는 경우에만)
      const hasDataToSave = data.scheduleName.trim() || data.startDate.trim() || data.endDate.trim() || 
                            data.scheduleRows.some(row => !row.isFixed && (
                              row.mondayChecked || row.tuesdayChecked || row.wednesdayChecked || 
                              row.thursdayChecked || row.fridayChecked || row.saturdayChecked || row.sundayChecked
                            ));
      
      if (hasDataToSave) {
        try {
          const existingPlanRows = await weeklyPlanRowsApi.getAll(sessionId);
          const fixedScheduleRows = existingPlanRows.filter(row => 
            row.weekLabel.startsWith('FIX_') || row.weekLabel === 'NET_TIME'
          );
          
          for (const row of fixedScheduleRows) {
            try {
              await weeklyPlanRowsApi.delete(row.id);
            } catch (deleteError) {
              // 개별 삭제 에러는 무시 (이미 삭제된 경우 등)
              console.warn(`행 삭제 실패 (ID: ${row.id}):`, deleteError);
            }
          }
        } catch (error) {
          console.warn('기존 데이터 조회/삭제 중 에러 (계속 진행):', error);
        }
      }

      // 체크박스 상태 저장 (데이터가 있는 경우에만)
      if (hasDataToSave) {
        const timeSlotRows = data.scheduleRows.filter(row => !row.isFixed);
        for (const row of timeSlotRows) {
          const hasAnyCheck = row.mondayChecked || row.tuesdayChecked || row.wednesdayChecked || 
                             row.thursdayChecked || row.fridayChecked || row.saturdayChecked || row.sundayChecked;
          
          // 체크박스가 하나라도 체크되어 있으면 저장, 모두 해제되어 있으면 저장하지 않음
          if (hasAnyCheck) {
            try {
              await weeklyPlanRowsApi.create({
                sessionId: sessionId,
                weekLabel: `FIX_${row.timeSlot.replace(/[:\-\s]/g, '_')}`,
                monday: row.mondayChecked ? 'CHECKED' : '',
                tuesday: row.tuesdayChecked ? 'CHECKED' : '',
                wednesday: row.wednesdayChecked ? 'CHECKED' : '',
                thursday: row.thursdayChecked ? 'CHECKED' : '',
                friday: row.fridayChecked ? 'CHECKED' : '',
                saturday: row.saturdayChecked ? 'CHECKED' : '',
                sunday: row.sundayChecked ? 'CHECKED' : '',
              });
            } catch (error) {
              console.log(`시간 슬롯 ${row.timeSlot} 체크 상태 저장 실패 (무시):`, error);
            }
          }
        }

        // 순공시간 데이터 저장
        const netTimeRow = data.scheduleRows.find(row => row.id === 'net-time');
        if (netTimeRow) {
          try {
            await weeklyPlanRowsApi.create({
              sessionId: sessionId,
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
            console.log('순공시간 저장 실패 (무시):', error);
          }
        }
      }
    },
    enabled: isEditMode && !isLoading && Object.keys(dateErrors).length === 0 && (scheduleName.trim() || startDate.trim() || endDate.trim() || scheduleData.some(row => !row.isFixed))
  });

  /**
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;
    
    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('고정 시간표가 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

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

  /**
   * 날짜 유효성 검사
   */
  const validateDates = useCallback(() => {
    const errors: { startDate?: string; endDate?: string } = {};
    
    if (!startDate) {
      errors.startDate = '시작일을 선택해주세요';
    }
    
    if (!endDate) {
      errors.endDate = '종료일을 선택해주세요';
    }
    
    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      errors.endDate = '종료일은 시작일보다 늦어야 합니다';
    }
    
    setDateErrors(errors);
    return Object.keys(errors).length === 0;
  }, [startDate, endDate]);

  // 컴포넌트 마운트시 데이터 로드
  useEffect(() => {
    initializeScheduleData();
  }, []);

  // 날짜 변경 시 유효성 검사
  useEffect(() => {
    validateDates();
  }, [validateDates]);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading) {
      onDataChange(allData);
    }
  }, [scheduleName, startDate, endDate, scheduleData, isLoading]); // onDataChange 제거하여 의존성 순환 방지

  const initializeScheduleData = useCallback(async () => {
    setIsLoading(true);
    try {
      console.log('[FixedScheduleSection] 데이터 로드 시작 - sessionId:', sessionId);
      // 저장된 주간 스케줄 조회 (세션별)
      const weeklySchedules = await weeklySchedulesApi.getAll(false, sessionId);
      console.log('[FixedScheduleSection] 주간 스케줄 데이터:', weeklySchedules);
      
      if (weeklySchedules.length > 0) {
        // 가장 최근 활성화된 스케줄 사용
        const activeSchedule = weeklySchedules.find(s => s.isActive) || weeklySchedules[0];
        if (activeSchedule) {
          setCurrentScheduleId(activeSchedule.id);
          setScheduleName(activeSchedule.name || '나의 고정 시간 관리');
          setStartDate(new Date(activeSchedule.startDate).toISOString().split('T')[0] || '');
          setEndDate(new Date(activeSchedule.endDate).toISOString().split('T')[0] || '');

          // 기존 time slots에서 scheduleData 구성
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
            switch (slot.day) {
              case 'MONDAY':
                row.monday = slot.activity;
                break;
              case 'TUESDAY':
                row.tuesday = slot.activity;
                break;
              case 'WEDNESDAY':
                row.wednesday = slot.activity;
                break;
              case 'THURSDAY':
                row.thursday = slot.activity;
                break;
              case 'FRIDAY':
                row.friday = slot.activity;
                break;
              case 'SATURDAY':
                row.saturday = slot.activity;
                break;
              case 'SUNDAY':
                row.sunday = slot.activity;
                break;
            }
          });
          
          // Map을 Array로 변환
          const timeSlotRows = Array.from(timeSlotMap.values());
          
          // WeeklyPlanRow 데이터에서 체크박스 상태와 순공시간 로드
          try {
            const weeklyPlanRows = await weeklyPlanRowsApi.getAll(sessionId);
            const fixedScheduleRows = weeklyPlanRows.filter(row => 
              row.weekLabel.startsWith('FIX_') || row.weekLabel === 'NET_TIME'
            );
            
            // 체크박스 상태 복원
            fixedScheduleRows.forEach(row => {
              if (row.weekLabel.startsWith('FIX_')) {
                // FIX_09_25_23_00 -> 09:25-23:00 형태로 변환
                const timeSlotParts = row.weekLabel.replace('FIX_', '').split('_');
                const timeSlot = `${timeSlotParts[0]}:${timeSlotParts[1]}-${timeSlotParts[2]}:${timeSlotParts[3]}`;
                console.log('체크박스 상태 복원:', row.weekLabel, '->', timeSlot);
                const timeSlotRow = timeSlotRows.find(r => r.timeSlot === timeSlot);
                
                if (timeSlotRow) {
                  timeSlotRow.mondayChecked = row.monday === 'CHECKED';
                  timeSlotRow.tuesdayChecked = row.tuesday === 'CHECKED';
                  timeSlotRow.wednesdayChecked = row.wednesday === 'CHECKED';
                  timeSlotRow.thursdayChecked = row.thursday === 'CHECKED';
                  timeSlotRow.fridayChecked = row.friday === 'CHECKED';
                  timeSlotRow.saturdayChecked = row.saturday === 'CHECKED';
                  timeSlotRow.sundayChecked = row.sunday === 'CHECKED';
                  console.log('체크박스 상태 복원 완료:', timeSlot, timeSlotRow);
                } else {
                  console.warn('타임슬롯을 찾을 수 없음:', timeSlot, '전체 타임슬롯:', timeSlotRows.map(r => r.timeSlot));
                }
              }
            });
            
            // 순공시간 데이터 복원
            const netTimeRow = fixedScheduleRows.find(row => row.weekLabel === 'NET_TIME');
            if (netTimeRow) {
              const fixedRowsCopy = [...FIXED_ROWS];
              const netTimeIndex = fixedRowsCopy.findIndex(row => row.id === 'net-time');
              if (netTimeIndex !== -1) {
                fixedRowsCopy[netTimeIndex] = {
                  ...fixedRowsCopy[netTimeIndex],
                  monday: parseInt(netTimeRow.monday || '0', 10) || 0,
                  tuesday: parseInt(netTimeRow.tuesday || '0', 10) || 0,
                  wednesday: parseInt(netTimeRow.wednesday || '0', 10) || 0,
                  thursday: parseInt(netTimeRow.thursday || '0', 10) || 0,
                  friday: parseInt(netTimeRow.friday || '0', 10) || 0,
                  saturday: parseInt(netTimeRow.saturday || '0', 10) || 0,
                  sunday: parseInt(netTimeRow.sunday || '0', 10) || 0,
                };
              }
              const sortedData = sortScheduleData([...timeSlotRows, ...fixedRowsCopy]);
              setScheduleData(sortedData);
            } else {
              const sortedData = sortScheduleData([...timeSlotRows, ...FIXED_ROWS]);
              setScheduleData(sortedData);
            }
          } catch (planRowError) {
            console.log('WeeklyPlanRow 로드 실패 (기본값 사용):', planRowError);
            const sortedData = sortScheduleData([...timeSlotRows, ...FIXED_ROWS]);
            setScheduleData(sortedData);
          }
        }
      } else {
        console.log('[FixedScheduleSection] 주간 스케줄이 없음 - 새 세션이거나 데이터가 없음');
        // WeeklySchedule이 없어도 WeeklyPlanRow에서 체크박스 상태와 순공시간 로드
        try {
          const weeklyPlanRows = await weeklyPlanRowsApi.getAll(sessionId);
          const fixedScheduleRows = weeklyPlanRows.filter(row => 
            row.weekLabel.startsWith('FIX_') || row.weekLabel === 'NET_TIME'
          );
          
          let fixedRowsCopy = [...FIXED_ROWS];
          
          // 순공시간 데이터 복원
          const netTimeRow = fixedScheduleRows.find(row => row.weekLabel === 'NET_TIME');
          if (netTimeRow) {
            const netTimeIndex = fixedRowsCopy.findIndex(row => row.id === 'net-time');
            if (netTimeIndex !== -1) {
              fixedRowsCopy[netTimeIndex] = {
                ...fixedRowsCopy[netTimeIndex],
                monday: parseInt(netTimeRow.monday || '0', 10) || 0,
                tuesday: parseInt(netTimeRow.tuesday || '0', 10) || 0,
                wednesday: parseInt(netTimeRow.wednesday || '0', 10) || 0,
                thursday: parseInt(netTimeRow.thursday || '0', 10) || 0,
                friday: parseInt(netTimeRow.friday || '0', 10) || 0,
                saturday: parseInt(netTimeRow.saturday || '0', 10) || 0,
                sunday: parseInt(netTimeRow.sunday || '0', 10) || 0,
              };
            }
          }
          
          setScheduleData(fixedRowsCopy);
        } catch (planRowError) {
          console.log('WeeklyPlanRow 로드 실패 (기본값 사용):', planRowError);
          setScheduleData([...FIXED_ROWS]);
        }
      }
    } catch (error) {
      console.error('스케줄 데이터 로드 실패:', error);
      console.error('에러 상세:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      
      // 네트워크 에러가 아닌 경우에만 토스트 표시 (자동 저장에서 빈번한 실패 방지)
      if (!error || !String(error).includes('Failed to fetch')) {
        toast.error('스케줄 데이터를 불러오는데 실패했습니다.');
      }
      
      // 에러 시 기본 고정 행들만 설정
      setScheduleData([...FIXED_ROWS]);
    } finally {
      setIsLoading(false);
    }
  }, [sortScheduleData]);

  /**
   * 새로운 시간 슬롯 추가
   */
  const handleAddTimeSlot = (timeSlot: string) => {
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
    
    const newData = [...scheduleData.filter(row => !row.isFixed), newRow, ...FIXED_ROWS];
    const sortedData = sortScheduleData(newData);
    setScheduleData(sortedData);
    setIsAddTimeModalOpen(false);
    toast.success(`${timeSlot} 시간대가 추가되었습니다.`);
  };

  /**
   * 시간표 데이터 업데이트
   */
  const handleUpdateScheduleData = (updatedData: TimeScheduleRow[]) => {
    const sortedData = sortScheduleData(updatedData);
    setScheduleData(sortedData);
  };

  /**
   * 개별 행 업데이트 핸들러 (FixedScheduleTable용)
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<TimeScheduleRow>) => {
    console.log('행 업데이트:', id, updatedRow);
    setScheduleData(prev => {
      const updated = prev.map(row => 
        row.id === id ? { ...row, ...updatedRow } : row
      );
      return sortScheduleData(updated);
    });
  }, [sortScheduleData]);

  /**
   * 개별 행 삭제 핸들러 (FixedScheduleTable용)
   */
  const handleDeleteRow = useCallback((id: string) => {
    setScheduleData(prev => {
      const filtered = prev.filter(row => row.id !== id);
      return sortScheduleData(filtered);
    });
  }, [sortScheduleData]);


  /**
   * 시간표 초기화
   */
  const handleResetSchedule = () => {
    if (window.confirm('시간표를 초기화하시겠습니까? 모든 데이터가 삭제됩니다.')) {
      setScheduleData([...FIXED_ROWS]);
      toast.success('시간표가 초기화되었습니다.');
    }
  };

  /**
   * 중학생 2학년 테스트 데이터로 채우기
   */
  const handleFillTestData = () => {
    const today = new Date();
    const nextMonth = new Date(today);
    nextMonth.setMonth(today.getMonth() + 1);
    
    // 기본 정보 설정
    setScheduleName('중2 학생 고정 스케줄');
    setStartDate(today.toISOString().split('T')[0]);
    setEndDate(nextMonth.toISOString().split('T')[0]);

    // 중학생 2학년 스케줄 데이터
    const testScheduleData: TimeScheduleRow[] = [
      // 평일 스케줄 (월-금)
      {
        id: 'time-07:00-08:00',
        timeSlot: '07:00-08:00',
        isFixed: false,
        monday: '아침식사 및 등교준비',
        tuesday: '아침식사 및 등교준비',
        wednesday: '아침식사 및 등교준비',
        thursday: '아침식사 및 등교준비',
        friday: '아침식사 및 등교준비',
        saturday: '여유로운 아침',
        sunday: '여유로운 아침',
        mondayChecked: true,
        tuesdayChecked: true,
        wednesdayChecked: true,
        thursdayChecked: true,
        fridayChecked: true,
        saturdayChecked: false,
        sundayChecked: false
      },
      {
        id: 'time-08:10-15:30',
        timeSlot: '08:10-15:30',
        isFixed: false,
        monday: '학교 수업',
        tuesday: '학교 수업',
        wednesday: '학교 수업',
        thursday: '학교 수업',
        friday: '학교 수업',
        saturday: '자유시간',
        sunday: '가족시간',
        mondayChecked: true,
        tuesdayChecked: true,
        wednesdayChecked: true,
        thursdayChecked: true,
        fridayChecked: true,
        saturdayChecked: false,
        sundayChecked: false
      },
      {
        id: 'time-16:00-17:30',
        timeSlot: '16:00-17:30',
        isFixed: false,
        monday: '수학학원',
        tuesday: '영어학원',
        wednesday: '수학학원',
        thursday: '영어학원',
        friday: '수학학원',
        saturday: '국어/과학 학원',
        sunday: '휴식',
        mondayChecked: true,
        tuesdayChecked: true,
        wednesdayChecked: true,
        thursdayChecked: true,
        fridayChecked: true,
        saturdayChecked: true,
        sundayChecked: false
      },
      {
        id: 'time-18:00-19:00',
        timeSlot: '18:00-19:00',
        isFixed: false,
        monday: '저녁식사',
        tuesday: '저녁식사',
        wednesday: '저녁식사',
        thursday: '저녁식사',
        friday: '저녁식사',
        saturday: '저녁식사',
        sunday: '저녁식사',
        mondayChecked: true,
        tuesdayChecked: true,
        wednesdayChecked: true,
        thursdayChecked: true,
        fridayChecked: true,
        saturdayChecked: true,
        sundayChecked: true
      },
      {
        id: 'time-19:00-21:30',
        timeSlot: '19:00-21:30',
        isFixed: false,
        monday: '자기주도학습',
        tuesday: '자기주도학습',
        wednesday: '자기주도학습',
        thursday: '자기주도학습',
        friday: '자기주도학습',
        saturday: '자기주도학습',
        sunday: '주간복습/예습',
        mondayChecked: true,
        tuesdayChecked: true,
        wednesdayChecked: true,
        thursdayChecked: true,
        fridayChecked: true,
        saturdayChecked: true,
        sundayChecked: true
      },
      {
        id: 'time-22:00-22:30',
        timeSlot: '22:00-22:30',
        isFixed: false,
        monday: '휴식/개인시간',
        tuesday: '휴식/개인시간',
        wednesday: '휴식/개인시간',
        thursday: '휴식/개인시간',
        friday: '휴식/개인시간',
        saturday: '여가시간',
        sunday: '여가시간',
        mondayChecked: true,
        tuesdayChecked: true,
        wednesdayChecked: true,
        thursdayChecked: true,
        fridayChecked: true,
        saturdayChecked: true,
        sundayChecked: true
      },
      // 고정 행들도 포함
      ...FIXED_ROWS
    ];

    setScheduleData(testScheduleData);
    toast.success('중학생 2학년 테스트 스케줄이 입력되었습니다.');
  };

  return (
    <div className="space-y-6">
      {/* 활동 목표 및 방법 안내 카드 */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획하여 규칙적인 생활 패턴을 구축할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 반복되는 일정들을 미리 설정하여 효율적인 시간 배분을 실현하고 학습 시간을 확보할 수 있다.
              </p>
            </div>
          </div>
          
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                시작일과 종료일을 설정하고, 주간 시간표에 고정적으로 반복되는 활동들(수업, 식사, 수면 등)을 배치하여 체계적인 일정 관리 기반을 마련한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 기간 설정 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-semibold text-gray-800">
              고정 시간표 설정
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
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 스케줄 이름 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              스케줄 이름
            </label>
            {isEditMode ? (
              <Input
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
                placeholder="나의 고정 시간 관리"
                className="w-full"
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                {scheduleName || '스케줄 이름이 설정되지 않았습니다'}
              </div>
            )}
          </div>

          {/* 기간 설정 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                시작일
              </label>
              {isEditMode ? (
                <div>
                  <DatePicker
                    value={startDate}
                    onChange={setStartDate}
                    placeholder="시작일 선택"
                    className={dateErrors.startDate ? 'border-red-500' : ''}
                    minDate={new Date()} // 오늘 이후만 선택 가능
                  />
                  {dateErrors.startDate && (
                    <p className="text-red-500 text-xs mt-1">{dateErrors.startDate}</p>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                  {startDate || '시작일이 설정되지 않았습니다'}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                종료일
              </label>
              {isEditMode ? (
                <div>
                  <DatePicker
                    value={endDate}
                    onChange={setEndDate}
                    placeholder="종료일 선택"
                    className={dateErrors.endDate ? 'border-red-500' : ''}
                    minDate={startDate ? new Date(new Date(startDate).getTime() + 24 * 60 * 60 * 1000) : new Date()} // 시작일 다음날부터 선택 가능
                  />
                  {dateErrors.endDate && (
                    <p className="text-red-500 text-xs mt-1">{dateErrors.endDate}</p>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                  {endDate || '종료일이 설정되지 않았습니다'}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 주간 시간표 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-xl font-semibold text-gray-800">
                주간 시간표
              </CardTitle>
            </div>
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
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={() => setIsAddTimeModalOpen(true)}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
                    size="sm"
                  >
                    <Plus className="h-4 w-4" />
                    <span>시간 추가</span>
                  </Button>
                  {/* 임시 주석 처리 */}
                  {/* <Button
                    onClick={handleFillTestData}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2 bg-green-50 hover:bg-green-100 text-green-600 border-green-200"
                  >
                    <Clock className="h-4 w-4" />
                    <span>중2 데이터로 채우기</span>
                  </Button> */}
                  <Button
                    onClick={handleResetSchedule}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>초기화</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <FixedScheduleTable
              data={scheduleData}
              isEditMode={isEditMode}
              onUpdate={handleUpdateRow}
              onDelete={handleDeleteRow}
            />
          )}
        </CardContent>
      </Card>


      {/* 시간 추가 모달 */}
      <AddTimeSlotModal
        isOpen={isAddTimeModalOpen}
        onClose={() => setIsAddTimeModalOpen(false)}
        onSave={(startTime: string, endTime: string) => {
          const timeSlot = `${startTime}-${endTime}`;
          handleAddTimeSlot(timeSlot);
        }}
      />
    </div>
  );
}