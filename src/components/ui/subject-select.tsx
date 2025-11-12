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

const PREDEFINED_SUBJECTS = ['국어', '수학', '영어', '사회', '과학', '역사'] as const;
const DIRECT_INPUT = '직접입력';

interface SubjectSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  studyPlanSubjects?: string[];
  onSelectFromStudyPlan?: (subject: string) => void;
}

export function SubjectSelect({
  value,
  onChange,
  placeholder = '과목을 선택하세요',
  disabled = false,
  className = '',
  studyPlanSubjects = [],
  onSelectFromStudyPlan,
}: SubjectSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value);
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // 초기 로드 시 모드 결정
  React.useEffect(() => {
    if (!value) {
      // 빈 값이면 Select 모드
      setMode('select');
    } else if (PREDEFINED_SUBJECTS.includes(value as typeof PREDEFINED_SUBJECTS[number])) {
      // 정의된 과목이면 Select 모드
      setMode('select');
    } else if (studyPlanSubjects.includes(value)) {
      // 학습계획 과목이면 Select 모드
      setMode('select');
    } else {
      // 커스텀 과목이면 Input 모드
      setMode('input');
    }
    setLocalValue(value);
  }, [value, studyPlanSubjects]);

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === DIRECT_INPUT) {
      // "직접입력" 선택 시 Input 모드로 전환
      setMode('input');
      setLocalValue('');
      onChange(''); // 부모 상태를 빈 값으로 업데이트
    } else if (studyPlanSubjects.includes(selectedValue)) {
      // 학습계획 과목 선택
      onChange(selectedValue);
      if (onSelectFromStudyPlan) {
        onSelectFromStudyPlan(selectedValue);
      }
    } else {
      // 기본 과목 선택
      onChange(selectedValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // 2초 후 부모에 전달
    debounceTimerRef.current = setTimeout(() => {
      onChange(newValue);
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
        placeholder={placeholder.replace('선택하세요', '입력하세요')}
        disabled={disabled}
        className={cn('text-center text-sm text-gray-800 placeholder:text-gray-500 placeholder:text-sm focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0', className)}
      />
    );
  }

  return (
    <Select value={value} onValueChange={handleSelectChange} disabled={disabled}>
      <SelectTrigger className={cn('justify-center text-center text-sm text-gray-800 data-[placeholder]:text-sm data-[placeholder]:text-gray-500', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={DIRECT_INPUT}>{DIRECT_INPUT}</SelectItem>
        {PREDEFINED_SUBJECTS.map((subject) => (
          <SelectItem key={subject} value={subject}>
            {subject}
          </SelectItem>
        ))}
        {studyPlanSubjects.length > 0 && studyPlanSubjects.map((subject) => (
          <SelectItem key={subject} value={subject}>
            {subject}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
