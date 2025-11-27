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

const DIRECT_INPUT = '직접입력';
const PREDEFINED_TEXTBOOKS = ['교과서'] as const;

interface TextbookSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  enableDebounce?: boolean;
  debounceMs?: number;
  options?: readonly string[] | string[];
}

export function TextbookSelect({
  value,
  onChange,
  placeholder = '교재명을 선택하세요',
  disabled = false,
  className = '',
  enableDebounce = true,
  debounceMs = 2000,
  options
}: TextbookSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value ?? '');
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const directInputClickedRef = React.useRef(false);
  const pendingValueRef = React.useRef<string>(value ?? '');

  const optionList = React.useMemo(() => {
    if (options && options.length > 0) {
      return Array.from(new Set(options));
    }
    return [...PREDEFINED_TEXTBOOKS];
  }, [options]);

  // 외부 value 변경 시 로컬 값 동기화
  React.useEffect(() => {
    // debounce 중이면 외부 value 동기화 스킵 (사용자 입력 중)
    if (debounceTimerRef.current) return;
    setLocalValue(value ?? '');
  }, [value]);

  // value 변경 시 mode 동기화
  React.useEffect(() => {
    // 사용자가 직접 "직접입력"을 선택한 경우는 무시
    if (directInputClickedRef.current) return;

    const sanitizedValue = value ?? '';

    if (!sanitizedValue || optionList.includes(sanitizedValue)) {
      // 빈 값 또는 optionList에 있으면 Select 모드
      setMode('select');
    } else {
      // optionList에 없으면 Input 모드
      setMode('input');
    }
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
    pendingValueRef.current = newValue;

    if (!enableDebounce) {
      onChange(newValue);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onChange(pendingValueRef.current);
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
      value={value || undefined}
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
      <SelectContent className="max-h-[300px] w-[200px]" align="center">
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
