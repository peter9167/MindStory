'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PREDEFINED_SUBJECTS = ['국어', '수학', '영어', '사회', '과학', '역사'] as const;
const DIRECT_INPUT = '직접입력';

interface SubjectSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function SubjectSelect({
  value,
  onChange,
  placeholder = '과목',
  disabled = false,
  className = '',
}: SubjectSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');

  // 초기 로드 시 모드 결정
  React.useEffect(() => {
    if (!value) {
      // 빈 값이면 Select 모드
      setMode('select');
    } else if (PREDEFINED_SUBJECTS.includes(value as any)) {
      // 정의된 과목이면 Select 모드
      setMode('select');
    } else {
      // 커스텀 과목이면 Input 모드
      setMode('input');
    }
  }, [value]);

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === DIRECT_INPUT) {
      // "직접입력" 선택 시 Input 모드로 전환
      setMode('input');
      onChange(''); // 빈 값으로 초기화
    } else {
      // 정의된 과목 선택
      onChange(selectedValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  if (mode === 'input') {
    return (
      <Input
        value={value}
        onChange={handleInputChange}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
      />
    );
  }

  return (
    <Select value={value} onValueChange={handleSelectChange} disabled={disabled}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={DIRECT_INPUT}>{DIRECT_INPUT}</SelectItem>
        {PREDEFINED_SUBJECTS.map((subject) => (
          <SelectItem key={subject} value={subject}>
            {subject}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
