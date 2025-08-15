'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Clock } from 'lucide-react';
import TimeRangeSelectionModal from '@/components/time-management/TimeRangeSelectionModal';
import { cn } from '@/lib/utils';

interface TimeRangeSelectorButtonProps {
  value?: string;
  onChange: (timeRange: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
  size?: 'sm' | 'md' | 'lg';
  title?: string;
  description?: string;
}

export default function TimeRangeSelectorButton({
  value = '',
  onChange,
  placeholder = '시간 선택',
  disabled = false,
  className,
  error = false,
  size = 'md',
  title = '시간 범위 선택',
  description = '시작 시간과 종료 시간을 선택해주세요'
}: TimeRangeSelectorButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const sizeClasses = {
    sm: 'h-8 text-xs',
    md: 'h-9 text-sm',
    lg: 'h-10 text-base'
  };

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5'
  };

  const handleTimeRangeSelect = (selectedTimeRange: string) => {
    onChange(selectedTimeRange);
    setIsModalOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => setIsModalOpen(true)}
        className={cn(
          'w-full justify-start text-left font-normal',
          sizeClasses[size],
          error && 'border-destructive',
          className
        )}
      >
        <Clock className={cn(iconSizes[size], 'mr-2')} />
        <span>{value || placeholder}</span>
      </Button>

      <TimeRangeSelectionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleTimeRangeSelect}
        currentTimeRange={value}
        title={title}
        description={description}
      />
    </>
  );
}