'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// 시간 유형별 활동 목록
const FIXED_ACTIVITIES = ['수면', '식사', '이동', '학교', '학원', '과외'];
const NET_STUDY_ACTIVITIES = ['마인드스토리', '공부'];
const AVAILABLE_ACTIVITIES = ['숙제', '준비', '휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'];
const ALL_PREDEFINED = [...FIXED_ACTIVITIES, ...NET_STUDY_ACTIVITIES, ...AVAILABLE_ACTIVITIES];

const DIRECT_INPUT = '직접입력';

interface ActivitySelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  customActivities?: string[];  // 사용자가 이전에 입력한 커스텀 활동들
  enableDebounce?: boolean;
  debounceMs?: number;
  // 직접 입력 시 Time Type 선택
  timeType?: { isFixed: boolean; isNetStudy: boolean } | null;
  onTimeTypeChange?: (timeType: { isFixed: boolean; isNetStudy: boolean }) => void;
  readOnlyType?: boolean;  // 기존 커스텀 활동인 경우 타입 변경 불가
}

export function ActivitySelect({
  value,
  onChange,
  placeholder = '활동을 선택하세요',
  disabled = false,
  className = '',
  customActivities = [],
  enableDebounce = true,
  debounceMs = 2000,
  timeType = null,
  onTimeTypeChange,
  readOnlyType = false,
}: ActivitySelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value);
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const directInputClickedRef = React.useRef(false);
  const pendingValueRef = React.useRef<string>(value ?? ''); // 저장 대기 중인 최신 값

  // 초기 로드 시 모드 결정
  React.useEffect(() => {
    // debounce 중이면 외부 value 동기화 스킵 (사용자 입력 중)
    if (debounceTimerRef.current) return;

    // 직접입력을 클릭했으면 input 모드 유지
    if (directInputClickedRef.current && !value) {
      setMode('input');
      setLocalValue('');
      return;
    }

    if (!value || ALL_PREDEFINED.includes(value)) {
      // 빈 값 또는 정의된 활동이면 Select 모드
      setMode('select');
    } else if (customActivities.includes(value)) {
      // 커스텀 활동 목록에 있으면 Select 모드
      setMode('select');
    } else {
      // 그 외 커스텀 활동이면 Input 모드
      setMode('input');
    }
    setLocalValue(value);
  }, [value, customActivities]);

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === DIRECT_INPUT) {
      // "직접입력" 선택 시 Input 모드로 전환
      directInputClickedRef.current = true;
      setMode('input');
      setLocalValue('');
      onChange('');
    } else {
      // 기본 활동 또는 커스텀 활동 선택
      directInputClickedRef.current = false;
      onChange(selectedValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    pendingValueRef.current = newValue; // ref에 최신 값 저장

    if (!enableDebounce) {
      onChange(newValue);
      return;
    }

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // debounceMs 후 부모에 전달
    debounceTimerRef.current = setTimeout(() => {
      onChange(pendingValueRef.current); // 클로저 대신 ref에서 최신 값 사용
    }, debounceMs);
  };

  // cleanup
  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  if (mode === 'input') {
    return (
      <div className="space-y-3">
        <Input
          value={localValue}
          onChange={handleInputChange}
          placeholder={placeholder.replace('선택하세요', '입력하세요')}
          disabled={disabled}
          className={cn('text-gray-800 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0', className)}
        />
        {onTimeTypeChange && (
          <div className="flex gap-1.5 sm:gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => onTimeTypeChange({ isFixed: true, isNetStudy: false })}
              className={cn(
                'flex-1 text-xs h-8 px-2 sm:px-3',
                timeType?.isFixed && !timeType?.isNetStudy
                  ? 'bg-secondary-600 hover:bg-secondary-700'
                  : 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200'
              )}
            >
              고정
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onTimeTypeChange({ isFixed: false, isNetStudy: true })}
              className={cn(
                'flex-1 text-xs h-8 px-2 sm:px-3',
                !timeType?.isFixed && timeType?.isNetStudy
                  ? 'bg-purple-600 hover:bg-purple-700 text-white'
                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
              )}
            >
              순공
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onTimeTypeChange({ isFixed: false, isNetStudy: false })}
              className={cn(
                'flex-1 text-xs h-8 px-2 sm:px-3',
                !timeType?.isFixed && !timeType?.isNetStudy
                  ? 'bg-primary-600 hover:bg-primary-700 text-white'
                  : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
              )}
            >
              가용
            </Button>
          </div>
        )}
      </div>
    );
  }

  // 커스텀 활동인지 확인 (기본 활동이 아닌 경우)
  const isCustomActivity = value && !ALL_PREDEFINED.includes(value);

  return (
    <div className="space-y-3">
      <Select value={value} onValueChange={handleSelectChange} disabled={disabled}>
        <SelectTrigger className={cn('text-gray-800 data-[placeholder]:text-gray-500 border-gray-700 focus-visible:ring-0', className)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="max-h-[300px]" align="center">
          {/* 기타 (회색) - 직접 입력 + 커스텀 활동들 */}
          <SelectGroup>
            <SelectLabel className="px-2 py-1.5 text-sm font-semibold text-gray-700 bg-gray-50">기타</SelectLabel>
            <SelectItem value={DIRECT_INPUT} className="pl-6">
              {DIRECT_INPUT}
            </SelectItem>
            {customActivities.map(act => (
              <SelectItem key={act} value={act} className="pl-6">
                {act}
              </SelectItem>
            ))}
          </SelectGroup>

          {/* 고정 (빨강) */}
          <SelectGroup>
            <SelectLabel className="px-2 py-1.5 text-sm font-semibold text-secondary-700 bg-secondary-50 mt-1">고정</SelectLabel>
            {FIXED_ACTIVITIES.map(act => (
              <SelectItem key={act} value={act} className="pl-6">
                {act}
              </SelectItem>
            ))}
          </SelectGroup>

          {/* 순공 (보라) */}
          <SelectGroup>
            <SelectLabel className="px-2 py-1.5 text-sm font-semibold text-purple-700 bg-purple-50 mt-1">순공</SelectLabel>
            {NET_STUDY_ACTIVITIES.map(act => (
              <SelectItem key={act} value={act} className="pl-6">
                {act}
              </SelectItem>
            ))}
          </SelectGroup>

          {/* 가용 (초록) */}
          <SelectGroup>
            <SelectLabel className="px-2 py-1.5 text-sm font-semibold text-primary-700 bg-primary-50 mt-1">가용</SelectLabel>
            {AVAILABLE_ACTIVITIES.map(act => (
              <SelectItem key={act} value={act} className="pl-6">
                {act}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {/* 활동이 선택된 경우 타입 선택 버튼 표시 */}
      {onTimeTypeChange && value && (
        <div className="space-y-1.5">
          {readOnlyType && isCustomActivity && (
            <p className="text-xs text-gray-500">
              ※ 기존 커스텀 활동은 등록된 타입으로 자동 설정됩니다
            </p>
          )}
          <div className="flex gap-1.5 sm:gap-2">
            <Button
              type="button"
              size="sm"
              disabled={readOnlyType}
              onClick={() => !readOnlyType && onTimeTypeChange({ isFixed: true, isNetStudy: false })}
              className={cn(
                'flex-1 text-xs h-8 px-2 sm:px-3',
                timeType?.isFixed && !timeType?.isNetStudy
                  ? 'bg-secondary-600 hover:bg-secondary-700'
                  : 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200',
                readOnlyType && 'opacity-60 cursor-not-allowed'
              )}
            >
              고정
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={readOnlyType}
              onClick={() => !readOnlyType && onTimeTypeChange({ isFixed: false, isNetStudy: true })}
              className={cn(
                'flex-1 text-xs h-8 px-2 sm:px-3',
                !timeType?.isFixed && timeType?.isNetStudy
                  ? 'bg-purple-600 hover:bg-purple-700 text-white'
                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200',
                readOnlyType && 'opacity-60 cursor-not-allowed'
              )}
            >
              순공
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={readOnlyType}
              onClick={() => !readOnlyType && onTimeTypeChange({ isFixed: false, isNetStudy: false })}
              className={cn(
                'flex-1 text-xs h-8 px-2 sm:px-3',
                !timeType?.isFixed && !timeType?.isNetStudy
                  ? 'bg-primary-600 hover:bg-primary-700 text-white'
                  : 'bg-primary-100 text-primary-700 hover:bg-primary-200',
                readOnlyType && 'opacity-60 cursor-not-allowed'
              )}
            >
              가용
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
