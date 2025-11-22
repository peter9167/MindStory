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
  debounceMs = 2000,
  options
}: PublisherSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value ?? '');
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const directInputClickedRef = React.useRef(false);
  const optionList = React.useMemo(() => {
    if (options && options.length > 0) {
      return Array.from(new Set(options));
    }
    return [...PREDEFINED_PUBLISHERS];
  }, [options]);

  React.useEffect(() => {
    const sanitizedValue = value ?? '';

    if (directInputClickedRef.current && !sanitizedValue) {
      setMode('input');
      setLocalValue('');
      return;
    }

    if (!sanitizedValue) {
      setMode('select');
    } else if (optionList.includes(sanitizedValue)) {
      setMode('select');
    } else {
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

    if (!enableDebounce) {
      onChange(newValue);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onChange(newValue);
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
