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

const PREDEFINED_TEXTBOOKS = ['교과서'] as const;
const DIRECT_INPUT = '직접입력';
const CATEGORY_TEXTBOOK = '교과서';

interface TextbookSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  enableDebounce?: boolean;
  debounceMs?: number;
  options?: readonly string[] | string[];
  isDirectInputLocked?: boolean;
  onDirectInputSelected?: () => void;
}

export function TextbookSelect({
  value,
  onChange,
  placeholder = '교재명을 선택하세요',
  disabled = false,
  className = '',
  enableDebounce = true,
  debounceMs = 2000,
  options,
  isDirectInputLocked = false,
  onDirectInputSelected
}: TextbookSelectProps) {
  const [mode, setMode] = React.useState<'select' | 'input'>('select');
  const [localValue, setLocalValue] = React.useState(value ?? '');
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const directInputClickedRef = React.useRef(false);
  const optionList = React.useMemo(() => {
    if (options && options.length > 0) {
      return Array.from(new Set(options));
    }
    return [...PREDEFINED_TEXTBOOKS];
  }, [options]);

  const hasPredefinedOptions = Array.isArray(options) && options.length > 0;

  // 외부 value 변경 시 로컬 값 동기화
  React.useEffect(() => {
    setLocalValue(value ?? '');
  }, [value]);

  const [categoryValue, setCategoryValue] = React.useState(() => {
    if (hasPredefinedOptions && value && optionList.includes(value)) {
      return CATEGORY_TEXTBOOK;
    }
    return DIRECT_INPUT;
  });

  React.useEffect(() => {
    if (hasPredefinedOptions && value && optionList.includes(value)) {
      setCategoryValue(CATEGORY_TEXTBOOK);
    }
  }, [hasPredefinedOptions, optionList, value]);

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

  if (hasPredefinedOptions) {
    return (
      <div className="flex flex-col gap-1 w-full">
        {/* 1단계: 교재 유형 선택 (고정) */}
        <Select
          value={categoryValue}
          onValueChange={(selected) => {
            setCategoryValue(selected);
            if (selected === CATEGORY_TEXTBOOK) {
              directInputClickedRef.current = false;
              if (!optionList.includes(value)) {
                onChange('');
              }
            } else {
              // 직접입력 선택 시
              onDirectInputSelected?.();
              setLocalValue('');
              onChange('');
            }
          }}
          disabled={disabled}
        >
          <SelectTrigger
            className={cn(
              'w-full border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0',
              className
            )}
          >
            <SelectValue placeholder="교재 유형 선택" />
          </SelectTrigger>
          <SelectContent className="max-h-[300px] w-[150px]" align="center">
            <SelectGroup>
              <SelectItem
                value={CATEGORY_TEXTBOOK}
                className="px-3 py-2"
                disabled={isDirectInputLocked}
              >
                교과서
              </SelectItem>
              <SelectItem value={DIRECT_INPUT} className="px-3 py-2">
                {DIRECT_INPUT}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {/* 2단계: 교과서면 Select, 직접입력이면 Input */}
        {categoryValue === CATEGORY_TEXTBOOK ? (
          <Select
            value={optionList.includes(value) ? value : undefined}
            onValueChange={(selectedBook) => {
              onChange(selectedBook);
            }}
            disabled={disabled || optionList.length === 0}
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
                {optionList.map((option) => (
                  <SelectItem key={option} value={option} className="px-3 py-2">
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : (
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
        )}
      </div>
    );
  }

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
