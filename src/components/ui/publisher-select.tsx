'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

const PREDEFINED_PUBLISHERS = ['미래엔'] as const;
const DIRECT_INPUT = '직접입력';

interface PublisherSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  enableDebounce?: boolean;
  debounceMs?: number;
  options?: readonly string[] | string[];
}

export function PublisherSelect({
  value,
  onChange,
  placeholder = '출판사를 선택하세요',
  disabled = false,
  className = '',
  enableDebounce = true,
  debounceMs = 1000,
  options
}: PublisherSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value ?? '');
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const directInputClickedRef = React.useRef(false);
  const pendingValueRef = React.useRef<string>(value ?? ''); // 저장 대기 중인 최신 값
  const optionList = React.useMemo(() => {
    if (options && options.length > 0) {
      return Array.from(new Set(options));
    }
    return [...PREDEFINED_PUBLISHERS];
  }, [options]);

  React.useEffect(() => {
    // debounce 중이면 외부 value 동기화 스킵 (사용자 입력 중)
    if (debounceTimerRef.current) return;

    const sanitizedValue = value ?? '';

    if (directInputClickedRef.current && !sanitizedValue) {
      setMode('input');
      setLocalValue('');
      return;
    }

    if (!sanitizedValue || optionList.includes(sanitizedValue)) {
      // 빈 값 또는 optionList에 있으면 Select 모드
      setMode('select');
    } else {
      // optionList에 없으면 Input 모드
      setMode('input');
    }
    setLocalValue(sanitizedValue);
  }, [value, optionList]);

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === DIRECT_INPUT) {
      directInputClickedRef.current = true;
      setMode('input');
      setLocalValue('');
      onChange('');
      return;
    }

    directInputClickedRef.current = false;
    onChange(selectedValue);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value;
    setLocalValue(newValue);
    pendingValueRef.current = newValue; // ref에 최신 값 저장

    if (!enableDebounce) {
      onChange(newValue);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onChange(pendingValueRef.current); // 클로저 대신 ref에서 최신 값 사용
    }, debounceMs);
  };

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
        placeholder={placeholder.replace('선택하세요', '입력하세요')}
        disabled={disabled}
        className={cn(
          'border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0',
          className
        )}
      />
    );
  }

  return (
    <Select
      value={mode === 'select' ? value || undefined : undefined}
      onValueChange={handleSelectChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(
          'w-full border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0',
          className
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-[300px] w-[150px]" align="center">
        <SelectGroup>
          <SelectItem value={DIRECT_INPUT} className="px-3 py-2">
            {DIRECT_INPUT}
          </SelectItem>
          {optionList.map((option) => (
            <SelectItem key={option} value={option} className="px-3 py-2">
              {option}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
