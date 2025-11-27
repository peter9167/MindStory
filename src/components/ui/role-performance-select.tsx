'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PREDEFINED_ROLES = ['스스로', '학교선생님', '학원선생님', '부모', '과외선생님', '스터디그룹'] as const;
const DIRECT_INPUT = '직접입력';

interface RolePerformanceSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function RolePerformanceSelect({
  value,
  onChange,
  placeholder = '역할 수행',
  disabled = false,
  className = '',
}: RolePerformanceSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value);
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const pendingValueRef = React.useRef<string>(value ?? ''); // 저장 대기 중인 최신 값

  // 초기 로드 시 모드 결정
  React.useEffect(() => {
    // debounce 중이면 외부 value 동기화 스킵 (사용자 입력 중)
    if (debounceTimerRef.current) return;

    if (!value || PREDEFINED_ROLES.includes(value as typeof PREDEFINED_ROLES[number])) {
      // 빈 값 또는 정의된 역할이면 Select 모드
      setMode('select');
    } else {
      // 커스텀 역할이면 Input 모드
      setMode('input');
    }
    setLocalValue(value);
  }, [value]);

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === DIRECT_INPUT) {
      // "직접입력" 선택 시 Input 모드로 전환
      setMode('input');
      setLocalValue('');
      // onChange 호출하지 않음 - 사용자가 직접 입력할 때 호출됨
    } else {
      // 정의된 역할 선택
      onChange(selectedValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    pendingValueRef.current = newValue; // ref에 최신 값 저장

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // 2초 후 부모에 전달
    debounceTimerRef.current = setTimeout(() => {
      onChange(pendingValueRef.current); // 클로저 대신 ref에서 최신 값 사용
    }, 2000);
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
      <Input
        value={localValue}
        onChange={handleInputChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`text-center text-gray-800 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 ${className}`}
      />
    );
  }

  return (
    <Select value={value} onValueChange={handleSelectChange} disabled={disabled}>
      <SelectTrigger className={cn('w-full text-gray-800 data-[placeholder]:text-gray-500 !px-2 !gap-1', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={DIRECT_INPUT}>{DIRECT_INPUT}</SelectItem>
        {PREDEFINED_ROLES.map((role) => (
          <SelectItem key={role} value={role}>
            {role}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
