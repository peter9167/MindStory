'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface DebouncedInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  debounceMs?: number;
}

export function DebouncedInput({
  value,
  onChange,
  debounceMs = 1000,
  className = '',
  ...props
}: DebouncedInputProps) {
  const [localValue, setLocalValue] = React.useState(value);
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const pendingValueRef = React.useRef<string>(value ?? ''); // 저장 대기 중인 최신 값

  // 외부 value가 변경되면 로컬 값 동기화
  React.useEffect(() => {
    // debounce 중이면 외부 value 동기화 스킵 (사용자 입력 중)
    if (debounceTimerRef.current) return;
    setLocalValue(value);
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    pendingValueRef.current = newValue; // ref에 최신 값 저장

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // debounce 후 부모에 전달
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

  return (
    <Input
      {...props}
      value={localValue}
      onChange={handleChange}
      className={cn('border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0', className)}
    />
  );
}

interface DebouncedTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  debounceMs?: number;
}

export function DebouncedTextarea({
  value,
  onChange,
  debounceMs = 1000,
  className = '',
  ...props
}: DebouncedTextareaProps) {
  const [localValue, setLocalValue] = React.useState(value);
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const pendingValueRef = React.useRef<string>(value ?? ''); // 저장 대기 중인 최신 값

  // 외부 value가 변경되면 로컬 값 동기화
  React.useEffect(() => {
    // debounce 중이면 외부 value 동기화 스킵 (사용자 입력 중)
    if (debounceTimerRef.current) return;
    setLocalValue(value);
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    pendingValueRef.current = newValue; // ref에 최신 값 저장

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // debounce 후 부모에 전달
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

  return (
    <Textarea
      {...props}
      value={localValue}
      onChange={handleChange}
      className={`text-center placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 ${className}`}
    />
  );
}
