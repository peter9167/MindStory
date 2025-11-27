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
  SelectValue,
} from '@/components/ui/select';

const PREDEFINED_SUBJECTS = [
  '국어',
  '수학',
  '영어',
  '사회',
  '과학',
  '역사',
  '도덕',
  '기술·가정',
  '체육',
  '음악',
  '미술',
  '한문',
  '정보',
  '제2외국어'
] as const;
const DIRECT_INPUT = '직접입력';

interface SubjectSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  enableDebounce?: boolean;  // 기본값: true (CLAUDE.md 표준)
  debounceMs?: number;       // 기본값: 2000
}

export function SubjectSelect({
  value,
  onChange,
  placeholder = '과목을 선택하세요',
  disabled = false,
  className = '',
  enableDebounce = true,  // CLAUDE.md 표준: 기본적으로 debounce 사용
  debounceMs = 2000,      // CLAUDE.md 표준: 2초
}: SubjectSelectProps) {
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

    if (!value || PREDEFINED_SUBJECTS.includes(value as typeof PREDEFINED_SUBJECTS[number])) {
      // 빈 값 또는 정의된 과목이면 Select 모드
      setMode('select');
    } else {
      // 커스텀 과목이면 Input 모드
      setMode('input');
    }
    setLocalValue(value);
  }, [value]);

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === DIRECT_INPUT) {
      // "직접입력" 선택 시 Input 모드로 전환
      directInputClickedRef.current = true;
      setMode('input');
      setLocalValue('');
      onChange(''); // 부모 상태를 빈 값으로 업데이트
    } else {
      // 기본 과목 선택
      directInputClickedRef.current = false;
      onChange(selectedValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    pendingValueRef.current = newValue; // ref에 최신 값 저장

    if (!enableDebounce) {
      // debounce 비활성화 시 즉시 부모에 전달
      onChange(newValue);
      return;
    }

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // debounceMs 후 부모에 전달 (기본: 2초)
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
      <Input
        value={localValue}
        onChange={handleInputChange}
        placeholder={placeholder.replace('선택하세요', '입력하세요')}
        disabled={disabled}
        className={cn('border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0', className)}
      />
    );
  }

  return (
    <Select value={value} onValueChange={handleSelectChange} disabled={disabled}>
      <SelectTrigger className={cn('w-full border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0 overflow-hidden', className)}>
        <SelectValue placeholder={placeholder} className="truncate block max-w-full" />
      </SelectTrigger>
      <SelectContent className="max-h-[300px] w-[150px]" align="center">
        <SelectGroup>
          {/* 직접 입력 */}
          <SelectItem value={DIRECT_INPUT} className="px-3 py-2">
            {DIRECT_INPUT}
          </SelectItem>

          {/* 기본 과목들 */}
          {PREDEFINED_SUBJECTS.map((subject) => (
            <SelectItem key={subject} value={subject} className="px-3 py-2">
              {subject}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
