'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Clock } from 'lucide-react';
import TimeSelectionModal from '@/components/self-observation/TimeSelectionModal';
import { cn } from '@/lib/utils';

interface TimeSelectorButtonProps {
  value?: string;
  onChange: (time: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function TimeSelectorButton({
  value = '',
  onChange,
  placeholder = '시간 선택',
  disabled = false,
  className,
  error = false,
  size = 'md'
}: TimeSelectorButtonProps) {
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

  const handleTimeSelect = (selectedTime: string) => {
    onChange(selectedTime);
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

      <TimeSelectionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleTimeSelect}
        currentTime={value}
      />
    </>
  );
}